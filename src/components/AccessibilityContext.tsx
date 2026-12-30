import React, { createContext, useContext, useEffect, useState } from 'react';

export type TextScale = 'normal' | 'large' | 'xlarge';

interface AccessibilityContextValue {
  textScale: TextScale;
  setTextScale: (scale: TextScale) => void;
  highContrast: boolean;
  setHighContrast: (enabled: boolean) => void;
}

const STORAGE_TEXT_KEY = 'ecoconnect_a11y_text_scale';
const STORAGE_CONTRAST_KEY = 'ecoconnect_a11y_high_contrast';

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const [textScale, setTextScaleState] = useState<TextScale>(() => {
    if (typeof window === 'undefined') return 'normal';
    const saved = window.localStorage.getItem(STORAGE_TEXT_KEY);
    return saved === 'large' || saved === 'xlarge' ? saved : 'normal';
  });

  const [highContrast, setHighContrastState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(STORAGE_CONTRAST_KEY) === 'true';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('a11y-text-large', 'a11y-text-xlarge');
    if (textScale === 'large') root.classList.add('a11y-text-large');
    if (textScale === 'xlarge') root.classList.add('a11y-text-xlarge');
    try {
      window.localStorage.setItem(STORAGE_TEXT_KEY, textScale);
    } catch {
      // ignore storage errors
    }
  }, [textScale]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('a11y-high-contrast', highContrast);
    try {
      window.localStorage.setItem(STORAGE_CONTRAST_KEY, String(highContrast));
    } catch {
      // ignore storage errors
    }
  }, [highContrast]);

  return (
    <AccessibilityContext.Provider
      value={{
        textScale,
        setTextScale: setTextScaleState,
        highContrast,
        setHighContrast: setHighContrastState,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility(): AccessibilityContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used inside AccessibilityProvider');
  }
  return ctx;
}
