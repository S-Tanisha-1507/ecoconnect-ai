import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { isTtsSupported, speakText, stopSpeaking } from '../lib/speech';
import type { SupportedLanguage } from '../types';

interface VoiceReadButtonProps {
  text: string;
  lang: SupportedLanguage;
  readLabel: string;
  stopLabel: string;
  className?: string;
}

export function VoiceReadButton({
  text,
  lang,
  readLabel,
  stopLabel,
  className = '',
}: VoiceReadButtonProps) {
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setSupported(isTtsSupported());
    return () => {
      if (speaking) stopSpeaking();
    };
  }, [speaking]);

  if (!supported) return null;

  const handleClick = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const ok = speakText(text, lang, {
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
    if (ok) setSpeaking(true);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={speaking}
      aria-label={speaking ? stopLabel : readLabel}
      className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
        speaking
          ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#991B1B]'
          : 'bg-white border-[#DCE4DE] text-[#14532D] hover:bg-[#E6F4EE]'
      } ${className}`}
    >
      {speaking ? <VolumeX className="w-4 h-4 shrink-0" /> : <Volume2 className="w-4 h-4 shrink-0" />}
      <span>{speaking ? stopLabel : readLabel}</span>
    </button>
  );
}
