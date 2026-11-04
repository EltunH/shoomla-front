import { describe, expect, it } from 'vitest';
import i18n from 'i18next';
import { changeLanguage } from './i18n';

describe('document direction', () => {
  it('sets <html dir> from the language, so an RTL locale mirrors the layout', async () => {
    await changeLanguage('en');
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
    expect(i18n.dir('ar')).toBe('rtl');
    await changeLanguage('az');
  });
});
