import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

export const LANGUAGES = ['az', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = 'az';

type Bundle = Record<string, unknown>;

// Each language is its own lazy chunk (RC0, 2026-11-18): the texts were half of the entry bundle. A language is
// loaded before it is shown; `changeLanguage` and the start wait for it. An object, so a test can swap a loader.
export const localeLoaders: Record<Language, () => Promise<{ default: Bundle }>> = {
  az: () => import('./locales/az.json'),
  en: () => import('./locales/en.json'),
};

async function loadLanguage(language: Language) {
  if (i18n.hasResourceBundle(language, 'translation')) return;
  const { default: bundle } = await localeLoaders[language]();
  i18n.addResourceBundle(language, 'translation', bundle);
}

/** Starts i18next in `language`; a language whose chunk fails to load falls back to az. `preloaded` bundles (tests)
 * are used as they are, with no chunk load. */
export async function initI18n(language: Language, preloaded: Partial<Record<Language, Bundle>> = {}) {
  if (!i18n.isInitialized) {
    void i18n.use(initReactI18next).init({
      resources: Object.fromEntries(
        Object.entries(preloaded).map(([lng, bundle]) => [lng, { translation: bundle }]),
      ),
      partialBundledLanguages: true,
      lng: language,
      fallbackLng: DEFAULT_LANGUAGE,
      interpolation: { escapeValue: false },
      // <Trans> parses its interpolated string as markup: escape the values there and unescape the parsed text nodes,
      // so an API string (a party name) renders as text, never as elements (audit run-2). Plain t() output stays as
      // is; React escapes it.
      react: {
        transDefaultProps: {
          tOptions: { interpolation: { escapeValue: true } },
          shouldUnescape: true,
        },
      },
      returnNull: false,
      initAsync: false,
    });
  }
  await changeLanguage(language).catch(() => changeLanguage(DEFAULT_LANGUAGE));
  return i18n;
}

/** Loads the language's chunk, then switches; rejects (language unchanged) when the chunk fails to load. */
export async function changeLanguage(language: Language) {
  await loadLanguage(language);
  setDocumentLanguage(language);
  await i18n.changeLanguage(language);
}

// dir follows the language (ar → rtl), so adding an RTL locale needs no layout change.
function setDocumentLanguage(language: Language) {
  document.documentElement.lang = language;
  document.documentElement.dir = i18n.dir(language);
}
