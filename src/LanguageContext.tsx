import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  initialLanguage,
  saveLanguage,
  translate,
  type Language,
  type TranslationKey,
} from './i18n';

export type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

interface LanguageContextValue {
  language: Language;
  setLanguage(language: Language): void;
  t: Translate;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(initialLanguage);
  const t = useCallback<Translate>((key, values) => translate(language, key, values), [language]);

  useEffect(() => {
    document.documentElement.lang = language;
    saveLanguage(language);
  }, [language]);

  return <LanguageContext value={{ language, setLanguage, t }}>{children}</LanguageContext>;
}

export function useLanguage(): LanguageContextValue {
  const value = useContext(LanguageContext);
  if (!value) throw new Error('useLanguage must be used inside LanguageProvider');
  return value;
}
