import { Moon, Sun } from 'lucide-react';
import { useTranslations } from '../lib/i18n';
import type { SupportedLanguage } from '../types';
import { useTheme } from './ThemeContext';

interface ThemeToggleButtonProps {
  language?: SupportedLanguage;
  showLabel?: boolean;
  fullWidth?: boolean;
  className?: string;
}

export function ThemeToggleButton({
  language = 'en',
  showLabel = false,
  fullWidth = false,
  className = '',
}: ThemeToggleButtonProps) {
  const { isDark, toggleTheme } = useTheme();
  const t = useTranslations(language);

  const actionLabel = isDark ? t.switchToLight : t.switchToDark;
  const modeLabel = isDark ? t.darkMode : t.lightMode;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={actionLabel}
      aria-pressed={isDark}
      title={actionLabel}
      className={`min-h-[40px] ${fullWidth ? 'w-full justify-center' : ''} inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#132219] bg-white border border-[#DCE4DE] hover:bg-[#EDF2EE] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${className}`}
    >
      {isDark ? (
        <Moon className="w-4 h-4 text-[#14532D] shrink-0" aria-hidden="true" />
      ) : (
        <Sun className="w-4 h-4 text-[#14532D] shrink-0" aria-hidden="true" />
      )}
      {showLabel ? (
        <span>{modeLabel}</span>
      ) : (
        <span className="sr-only">{actionLabel}</span>
      )}
    </button>
  );
}
