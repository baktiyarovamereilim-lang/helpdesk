import React, { createContext, useContext, useState, useEffect } from 'react';
import { ru } from './ru.js';
import { kk } from './kk.js';

export type Language = 'ru' | 'kk';

interface I18nContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: typeof ru;
}

const translations: Record<Language, typeof ru> = {
  ru,
  kk,
};

const I18nContext = createContext<I18nContextType>({
  language: 'ru',
  setLanguage: () => {},
  t: ru,
});

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    return (localStorage.getItem('alias_desk_lang') as Language) || 'ru';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('alias_desk_lang', lang);
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <I18nContext.Provider value={{ language, setLanguage, t: translations[language] }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => useContext(I18nContext);
