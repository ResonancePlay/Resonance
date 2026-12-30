import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  type AppLocale,
  detectInitialLocale,
  LOCALES,
  type LocaleMeta,
  TRANSLATIONS,
  type TranslationStrings,
} from './translations';

const STORAGE_KEY = 'ewilkarim_lang_v1';

interface LanguageContextValue {
  locale: AppLocale;
  meta: LocaleMeta;
  t: TranslationStrings;
  setLocale: (locale: AppLocale) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: 'en',
  meta: LOCALES.en,
  t: TRANSLATIONS.en,
  setLocale: () => {},
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<AppLocale>(() => detectInitialLocale());

  const meta = LOCALES[locale];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // ignore storage errors
    }
    const root = document.documentElement;
    root.lang = locale;
    root.dir = meta.dir;
    root.classList.toggle('lang-ar', locale === 'ar');
  }, [locale, meta.dir]);

  const setLocale = useCallback((next: AppLocale) => {
    setLocaleState(next);
  }, []);

  return (
    <LanguageContext.Provider value={{ locale, meta, t: TRANSLATIONS[locale], setLocale }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
