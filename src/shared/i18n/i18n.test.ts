import { afterEach, describe, expect, it } from 'vitest';
import i18n from 'i18next';
import * as i18nModule from './i18n';
import { changeLanguage, initI18n } from './i18n';
import { useLanguageStore } from './useLanguageStore';
import i18nSource from './i18n.ts?raw';

describe('document direction', () => {
  it('sets <html dir> from the language, so an RTL locale mirrors the layout', async () => {
    await changeLanguage('en');
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
    expect(i18n.dir('ar')).toBe('rtl');
    await changeLanguage('az');
  });
});

// RC0 (2026-11-18): each language is its own lazy chunk, loaded before it is used, so the entry bundle carries no
// locale text.
describe('lazy locale chunks', () => {
  type Loaders = Record<'az' | 'en', () => Promise<{ default: object }>>;
  const loaders = (i18nModule as unknown as { localeLoaders?: Loaders }).localeLoaders;
  const realEn = loaders?.en;
  const enBundle = i18n.getResourceBundle('en', 'translation') as object;

  afterEach(async () => {
    if (loaders && realEn) loaders.en = realEn;
    if (!i18n.hasResourceBundle('en', 'translation')) i18n.addResourceBundle('en', 'translation', enBundle);
    useLanguageStore.setState({ language: 'az' });
    await changeLanguage('az');
  });

  it('row 5: the i18n module imports no locale file statically', () => {
    expect(i18nSource).not.toMatch(/^import .* from '\.\/locales\//m);
    expect(i18nSource).toMatch(/import\('\.\/locales\/en\.json'\)/);
  });

  it('row 2: switching to a language that is not loaded yet loads its chunk first', async () => {
    i18n.removeResourceBundle('en', 'translation');
    await changeLanguage('en');
    expect(i18n.hasResourceBundle('en', 'translation')).toBe(true);
    expect(i18n.language).toBe('en');
    expect(i18n.t('common.actions.cancel')).toBe('Cancel');
  });

  it('row 3: a chunk that fails to load keeps the current language and the stored choice', async () => {
    expect(loaders).toBeDefined();
    i18n.removeResourceBundle('en', 'translation');
    loaders!.en = () => Promise.reject(new Error('chunk load failed'));
    useLanguageStore.getState().setLanguage('en');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(i18n.language).toBe('az');
    expect(useLanguageStore.getState().language).toBe('az');
  });

  it('row 4: a stored language whose chunk fails at start falls back to az', async () => {
    expect(loaders).toBeDefined();
    i18n.removeResourceBundle('en', 'translation');
    loaders!.en = () => Promise.reject(new Error('chunk load failed'));
    await initI18n('en');
    expect(i18n.language).toBe('az');
  });
});
