import type { ParseKeys } from 'i18next';
import type { FinanceTab } from './types';

/** Prototype tab order (P:16743): four main tabs, the rest behind «Daha çox». */
export const MAIN_TABS: readonly FinanceTab[] = ['gelir', 'xerc', 'odenisler', 'maya'];
export const MORE_TABS: readonly FinanceTab[] = ['sermaye', 'ziyan'];
export const TABS: readonly FinanceTab[] = [...MAIN_TABS, ...MORE_TABS];

export const isTab = (value: string | null): value is FinanceTab =>
  value !== null && (TABS as readonly string[]).includes(value);

/**
 * Header subtitle per tab (`titleMap`, P:8539-8543). The prototype sets the Maya and Ziyan subtitles after the header
 * is built, so they render empty (P:8556-8557).
 */
export const SUBTITLES: Partial<Record<FinanceTab, ParseKeys>> = {
  gelir: 'finance.subtitles.gelir',
  xerc: 'finance.subtitles.xerc',
  odenisler: 'finance.subtitles.odenisler',
  sermaye: 'finance.subtitles.sermaye',
};

/** Create button per tab (`actionMap.maliyye`, P:8562); none on Maya, a derived report (P:16579). */
export const CREATE_LABELS: Partial<Record<FinanceTab, ParseKeys>> = {
  gelir: 'finance.create.gelir',
  xerc: 'finance.create.xerc',
  sermaye: 'finance.create.sermaye',
  odenisler: 'finance.create.odenisler',
  ziyan: 'finance.create.ziyan',
};
