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
        // The choice is kept only once its texts loaded; a failed chunk leaves both the UI and the store as they were.
        setLanguage: (language) => {
          void changeLanguage(language).then(
            () => set({ language }),
            () => undefined,
          );
        },
      }),
      { name: 'shoomla.language', version: 1 },
    ),
    { name: 'language', enabled: import.meta.env.DEV },
  ),
);
