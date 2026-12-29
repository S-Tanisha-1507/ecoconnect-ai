import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  History,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Send,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LANGUAGES } from '../lib/constants';
import { useTranslations } from '../lib/i18n';
import {
  createSpeechRecognition,
  isSpeechInputSupported,
  isTtsSupported,
  speakText,
  stopSpeaking,
  type SpeechRecognitionLike,
} from '../lib/speech';
import type { ChatMessage, SupportedLanguage } from '../types';
import { useAuth } from './AuthContext';

interface ChatSession {
  id: string;
  title: string;
  language: SupportedLanguage;
  updatedAt: string;
  messages: ChatMessage[];
}

function createWelcomeMessage(lang: SupportedLanguage): ChatMessage {
  const meta = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  return {
    id: `welcome-${lang}-${Date.now()}`,
    role: 'assistant',
    text: meta.welcomePrompt,
    language: lang,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

function createEmptySession(lang: SupportedLanguage): ChatSession {
  return {
    id: `sess-${Date.now()}`,
    title: 'New conversation',
    language: lang,
    updatedAt: new Date().toISOString(),
    messages: [createWelcomeMessage(lang)],
  };
}

function loadSessions(storageKey: string, fallbackLang: SupportedLanguage): ChatSession[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [createEmptySession(fallbackLang)];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createEmptySession(fallbackLang)];
    }
    return parsed.slice(0, 12);
  } catch {
    return [createEmptySession(fallbackLang)];
  }
}

export function AssistantView() {
  const { user, language, setLanguage } = useAuth();
  const t = useTranslations(language);
  const storageKey = `ecoconnect_assistant_${user?.uid || 'guest'}`;
  const activeLangMeta = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  const [sessions, setSessions] = useState<ChatSession[]>(() => loadSessions(storageKey, language));
  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    const loaded = loadSessions(storageKey, language);
    return loaded[0].id;
  });
  const [showHistory, setShowHistory] = useState(false);

  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const messages = activeSession.messages;

  const speechInputSupported = isSpeechInputSupported();
  const ttsSupported = isTtsSupported();

  // Reload sessions if signed-in user changes
  useEffect(() => {
    const loaded = loadSessions(storageKey, language);
    setSessions(loaded);
    setActiveSessionId(loaded[0].id);
  }, [storageKey]);

  // Persist sessions to localStorage (only when at least one message exists)
  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(sessions.slice(0, 12)));
    } catch {
      // ignore storage quota errors gracefully
    }
  }, [sessions, storageKey]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  const speakMessage = (msg: ChatMessage) => {
    if (!ttsSupported) {
      setError('Text-to-speech is not supported in this browser.');
      return;
    }
    setVoiceNote(null);
    const ok = speakText(msg.text, msg.language, {
      onEnd: () => setSpeakingId(null),
      onError: () => setSpeakingId(null),
      onFallbackVoice: (note) => setVoiceNote(note),
    });
    if (ok) setSpeakingId(msg.id);
  };

  const toggleSpeak = (msg: ChatMessage) => {
    if (speakingId === msg.id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    speakMessage(msg);
  };

  const updateActiveSession = (updater: (sess: ChatSession) => ChatSession) => {
    setSessions((prev) =>
      prev.map((sess) => (sess.id === activeSession.id ? updater(sess) : sess)),
    );
  };

  const handleLanguageChange = async (next: SupportedLanguage) => {
    if (ttsSupported) window.speechSynthesis.cancel();
    setSpeakingId(null);
    setVoiceNote(null);
    await setLanguage(next);

    const hasUserTurn = messages.some((m) => m.role === 'user');
    if (!hasUserTurn) {
      updateActiveSession((sess) => ({
        ...sess,
        language: next,
        updatedAt: new Date().toISOString(),
        messages: [createWelcomeMessage(next)],
      }));
    } else {
      updateActiveSession((sess) => ({ ...sess, language: next }));
    }
  };

  const startNewChat = () => {
    if (ttsSupported) window.speechSynthesis.cancel();
    setSpeakingId(null);
    setError(null);
    setVoiceNote(null);
    const fresh = createEmptySession(language);
    setSessions((prev) => [fresh, ...prev].slice(0, 12));
    setActiveSessionId(fresh.id);
    setShowHistory(false);
  };

  const deleteSession = (id: string) => {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptySession(language);
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (id === activeSessionId) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
  };

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || isSending) return;

    setError(null);
    setVoiceNote(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      language,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const isFirstUserTurn = !messages.some((m) => m.role === 'user');
    const historyForApi = messages
      .filter((m) => !m.id.startsWith('welcome-'))
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));

    updateActiveSession((sess) => ({
      ...sess,
      title: isFirstUserTurn ? trimmed.slice(0, 44) : sess.title,
      language,
      updatedAt: new Date().toISOString(),
      messages: [...sess.messages, userMsg],
    }));
    setInput('');
    setIsSending(true);

    try {
      const response = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language,
          history: historyForApi,
        }),
      });
      const contentType = response.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await response.json() : null;
      if (!response.ok) {
        throw new Error(data?.error || 'Could not reach the assistant. Please try again.');
      }
      const replyMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: String(data?.reply || '').trim(),
        language,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      updateActiveSession((sess) => ({
        ...sess,
        updatedAt: new Date().toISOString(),
        messages: [...sess.messages, replyMsg],
      }));
      if (autoSpeak && ttsSupported && replyMsg.text) {
        speakMessage(replyMsg);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    } finally {
      setIsSending(false);
    }
  };

  const toggleVoiceInput = () => {
    if (!speechInputSupported) {
      setError('Voice input is not supported in this browser. Please type your question instead.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const rec = createSpeechRecognition(language);
    if (!rec) return;

    try {
      setError(null);
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => {
        setIsListening(false);
        setError('Could not capture audio. Check microphone permissions and try again.');
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setError('Could not start voice recognition.');
    }
  };

  const copyText = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 1500);
    } catch {
      // clipboard unavailable
    }
  };

  const savedSessionCount = sessions.filter((s) => s.messages.some((m) => m.role === 'user')).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#132219]">
            {t.assistantTitle}
          </h1>
          <p className="text-sm text-[#4A5D52] mt-1">{t.assistantSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EDF2EE] rounded-lg" role="group" aria-label={t.languageLabel}>
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                aria-pressed={language === lang.code}
                onClick={() => void handleLanguageChange(lang.code)}
                className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  language === lang.code
                    ? 'bg-white text-[#14532D] shadow-sm'
                    : 'text-[#4A5D52] hover:text-[#132219]'
                }`}
              >
                {lang.nativeLabel}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-expanded={showHistory}
            onClick={() => setShowHistory((v) => !v)}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer whitespace-nowrap ${
              showHistory
                ? 'bg-[#E6F4EE] text-[#14532D] border-[#B6DFCD]'
                : 'bg-white text-[#4A5D52] hover:text-[#132219] border-[#DCE4DE]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            {t.history} ({savedSessionCount})
          </button>

          <button
            type="button"
            onClick={startNewChat}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.newChat}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] px-4 py-3 rounded-lg text-sm flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {voiceNote && (
        <div className="bg-[#FEF3C7]/70 border border-[#FCD34D] text-[#78350F] px-4 py-2.5 rounded-lg text-xs">
          {voiceNote}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Collapsible Conversation History Panel */}
        {showHistory && (
          <aside className="lg:col-span-4 bg-white border border-[#DCE4DE] rounded-xl flex flex-col max-h-[580px]">
            <div className="px-4 py-3 border-b border-[#DCE4DE] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#132219]">Conversation History</h2>
              <span className="text-xs text-[#4A5D52]">Saved on this device</span>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[#DCE4DE]">
              {sessions.map((sess) => {
                const langLabel = LANGUAGES.find((l) => l.code === sess.language)?.label || 'English';
                const active = sess.id === activeSession.id;
                return (
                  <div
                    key={sess.id}
                    className={`flex items-center justify-between gap-2 px-4 py-3 ${
                      active ? 'bg-[#E6F4EE]/70' : 'hover:bg-[#F6F8F6]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSessionId(sess.id);
                        setShowHistory(false);
                      }}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <p className="text-sm font-semibold text-[#132219] truncate">{sess.title}</p>
                      <p className="text-xs text-[#4A5D52]">
                        {langLabel} · {sess.messages.filter((m) => m.role === 'user').length} questions
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSession(sess.id)}
                      className="p-1.5 text-[#7B8E82] hover:text-[#991B1B] cursor-pointer shrink-0"
                      aria-label={`Delete conversation ${sess.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* Chat Container */}
        <div
          className={`${
            showHistory ? 'lg:col-span-8' : 'lg:col-span-12'
          } bg-white border border-[#DCE4DE] rounded-xl flex flex-col h-[580px] max-h-[72vh]`}
        >
          {/* Quick Prompts + Auto-Speak */}
          <div className="px-5 py-3 border-b border-[#DCE4DE] bg-[#F6F8F6]/70 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {activeLangMeta.quickQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendMessage(q)}
                  disabled={isSending}
                  className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#14532D] bg-white border border-[#DCE4DE] hover:bg-[#E6F4EE] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
            {ttsSupported && (
              <label className="inline-flex items-center gap-2 min-h-[40px] text-xs text-[#4A5D52] cursor-pointer whitespace-nowrap shrink-0">
                <input
                  type="checkbox"
                  checked={autoSpeak}
                  onChange={(e) => setAutoSpeak(e.target.checked)}
                  className="w-4 h-4 accent-[#14532D]"
                />
                {t.autoReadReplies}
              </label>
            )}
          </div>

          {/* Message List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4" role="log" aria-live="polite">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#14532D] text-white'
                      : 'bg-[#F6F8F6] border border-[#DCE4DE] text-[#132219]'
                  }`}
                >
                  {msg.text}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#4A5D52]">
                  <span>{msg.timestamp}</span>
                  {msg.role === 'assistant' && ttsSupported && (
                    <button
                      type="button"
                      aria-pressed={speakingId === msg.id}
                      onClick={() => toggleSpeak(msg)}
                      className="inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-lg hover:bg-[#E6F4EE] hover:text-[#14532D] cursor-pointer"
                    >
                      {speakingId === msg.id ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5" />
                          {t.stopAudio}
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" />
                          {t.listen}
                        </>
                      )}
                    </button>
                  )}
                  {msg.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => void copyText(msg)}
                      className="inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-lg hover:bg-[#E6F4EE] hover:text-[#14532D] cursor-pointer"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#065F46]" />
                          {t.copied}
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          {t.copy}
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex items-center gap-2 text-sm text-[#4A5D52]" role="status" aria-live="polite">
                <Loader2 className="w-4 h-4 animate-spin text-[#14532D]" />
                <span>{t.preparingAnswer}</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Active Listening Indicator */}
          {isListening && (
            <div className="px-4 py-2 bg-[#FEE2E2]/80 border-t border-[#FCA5A5] text-xs text-[#991B1B] flex items-center justify-between gap-2" role="status" aria-live="polite">
              <span>{t.listeningIn} {activeLangMeta.nativeLabel}...</span>
              <button
                type="button"
                onClick={toggleVoiceInput}
                className="min-h-[40px] px-2 font-semibold underline cursor-pointer"
              >
                {t.stopListening}
              </button>
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-3 sm:p-4 border-t border-[#DCE4DE] bg-white flex items-center gap-2.5"
          >
            <button
              type="button"
              aria-pressed={isListening}
              onClick={toggleVoiceInput}
              title={
                speechInputSupported
                  ? `${t.voiceInput} (${activeLangMeta.label})`
                  : 'Voice input unavailable in this browser'
              }
              className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg border transition-colors cursor-pointer shrink-0 ${
                isListening
                  ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#991B1B]'
                  : 'bg-[#F6F8F6] border-[#DCE4DE] text-[#132219] hover:bg-[#EDF2EE]'
              }`}
              aria-label={isListening ? t.stopListening : t.voiceInput}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <label htmlFor="assistant-input" className="sr-only">
              {t.askPlaceholder}
            </label>
            <input
              id="assistant-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1500}
              placeholder={t.askPlaceholder}
              className="flex-1 min-w-0 min-h-[44px] px-4 py-2.5 text-sm bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg text-[#132219] placeholder:text-[#7B8E82]"
            />

            <button
              type="submit"
              disabled={!input.trim() || isSending}
              aria-label={t.send}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{t.send}</span>
            </button>
          </form>
        </div>
      </div>

      <p className="text-xs text-[#4A5D52]">{t.assistantNote}</p>
    </div>
  );
}
