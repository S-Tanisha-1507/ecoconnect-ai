import { LANGUAGES } from './constants';
import type { SupportedLanguage } from '../types';

export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isSpeechInputSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
  );
}

export function stopSpeaking(): void {
  if (isTtsSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(
  text: string,
  lang: SupportedLanguage,
  options?: {
    onEnd?: () => void;
    onError?: () => void;
    onFallbackVoice?: (message: string) => void;
  },
): boolean {
  if (!isTtsSupported() || !text.trim()) return false;
  window.speechSynthesis.cancel();

  const meta = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = meta.speechLang;
  utterance.rate = 0.96;

  const voices = window.speechSynthesis.getVoices();
  const prefix = meta.code.toLowerCase();
  const matched =
    voices.find((v) => v.lang.toLowerCase() === meta.speechLang.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix));

  if (matched) {
    utterance.voice = matched;
  } else if (meta.code !== 'en' && voices.length > 0 && options?.onFallbackVoice) {
    options.onFallbackVoice(
      `No ${meta.label} voice is installed on this device; audio playback will use your browser default voice.`,
    );
  }

  utterance.onend = () => options?.onEnd?.();
  utterance.onerror = () => options?.onError?.();
  window.speechSynthesis.speak(utterance);
  return true;
}

export function createSpeechRecognition(
  lang: SupportedLanguage,
): SpeechRecognitionLike | null {
  if (!isSpeechInputSupported()) return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const meta = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  const rec = new Ctor();
  rec.lang = meta.speechLang;
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  return rec;
}
