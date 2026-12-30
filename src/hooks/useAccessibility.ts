import { useCallback, useEffect, useState } from 'react';

export interface AccessibilitySettings {
  highContrast: boolean;
  largeText: boolean;
  speechEnabled: boolean;
  reduceMotion: boolean;
  speechRate: number;
}

const STORAGE_KEY = 'ewilkarim_a11y_v1';

const DEFAULT_SETTINGS: AccessibilitySettings = {
  highContrast: false,
  largeText: false,
  speechEnabled: false,
  reduceMotion: false,
  speechRate: 1.0,
};

function clampRate(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 1.0;
  return Math.round(Math.max(0.5, Math.min(2.0, num)) * 100) / 100;
}

function loadSettings(): AccessibilitySettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AccessibilitySettings>;
    return {
      highContrast: Boolean(parsed.highContrast),
      largeText: Boolean(parsed.largeText),
      speechEnabled: Boolean(parsed.speechEnabled),
      reduceMotion: Boolean(parsed.reduceMotion),
      speechRate: clampRate(parsed.speechRate),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function useAccessibility() {
  const [settings, setSettings] = useState<AccessibilitySettings>(() => loadSettings());
  const [announcement, setAnnouncement] = useState<string>('');

  // Persist and apply root classes so CSS variables & contrast update globally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
    const root = document.documentElement;
    root.classList.toggle('high-contrast', settings.highContrast);
    root.classList.toggle('large-text', settings.largeText);
    root.classList.toggle('reduce-motion', settings.reduceMotion);
  }, [settings]);

  const updateSetting = useCallback(
    <K extends keyof AccessibilitySettings>(key: K, value: AccessibilitySettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const announceOnly = useCallback((text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return;
    setAnnouncement('');
    window.setTimeout(() => setAnnouncement(cleaned), 20);
  }, []);

  const speak = useCallback(
    (text: string, force = false) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      // Always update ARIA live region for TalkBack / VoiceOver / NVDA
      announceOnly(cleaned);

      if ((!settings.speechEnabled && !force) || typeof window === 'undefined') return;
      if (!('speechSynthesis' in window)) return;
      try {
        const synth = window.speechSynthesis;
        synth.cancel();
        if (synth.paused) synth.resume();
        const lang = document.documentElement.lang || 'en-US';
        const rate = clampRate(settings.speechRate);
        window.setTimeout(() => {
          try {
            const utterance = new SpeechSynthesisUtterance(cleaned);
            utterance.rate = rate;
            utterance.pitch = 1.0;
            const voices = synth.getVoices() || [];
            const prefix = lang.toLowerCase().split('-')[0];
            const match =
              voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
              voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
            if (match) {
              utterance.voice = match;
              utterance.lang = match.lang;
            } else {
              utterance.lang = lang;
            }
            synth.speak(utterance);
          } catch {
            // ignore
          }
        }, 40);
      } catch {
        // ignore speech synthesis failures
      }
    },
    [announceOnly, settings.speechEnabled, settings.speechRate]
  );

  return {
    settings,
    announcement,
    updateSetting,
    announceOnly,
    speak,
  };
}
