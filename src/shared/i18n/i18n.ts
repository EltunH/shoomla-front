import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import az from './locales/az.json';
import en from './locales/en.json';

export const LANGUAGES = ['az', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = 'az';

export const resources = {
  az: { translation: az },
  en: { translation: en },
} as const;

export function initI18n(language: Language) {
  if (i18n.isInitialized) return i18n;
  void i18n.use(initReactI18next).init({
    resources,
    lng: language,
    fallbackLng: DEFAULT_LANGUAGE,
    interpolation: { escapeValue: false },
    // <Trans> parses its interpolated string as markup: escape the values there and unescape the parsed text nodes,
    // so an API string (a party name) renders as text, never as elements (audit run-2). Plain t() output stays as is;
    // React escapes it.
    react: {
      transDefaultProps: {
        tOptions: { interpolation: { escapeValue: true } },
        shouldUnescape: true,
      },
    },
    returnNull: false,
    initAsync: false,
  });
  setDocumentLanguage(language);
  return i18n;
}

export function changeLanguage(language: Language) {
  setDocumentLanguage(language);
  return i18n.changeLanguage(language);
}

// dir follows the language (ar → rtl), so adding an RTL locale needs no layout change.
function setDocumentLanguage(language: Language) {
  document.documentElement.lang = language;
  document.documentElement.dir = i18n.dir(language);
}
