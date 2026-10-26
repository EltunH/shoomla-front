import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { changeLanguage, DEFAULT_LANGUAGE, type Language } from './i18n';

type LanguageState = {
  language: Language;
  setLanguage: (language: Language) => void;
};

export const useLanguageStore = create<LanguageState>()(
  devtools(
    persist(
      (set) => ({
        language: DEFAULT_LANGUAGE,
        setLanguage: (language) => {
          void changeLanguage(language);
          set({ language });
        },
      }),
      { name: 'shoomla.language', version: 1 },
    ),
    { name: 'language', enabled: import.meta.env.DEV },
  ),
);
