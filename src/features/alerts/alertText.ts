import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { parcelLabelOf } from '@/features/land';
import type { Alert } from './schemas';

// The words of a row (map `Alerts Logic.md` §3.1): display only. Every figure, date difference and amount is the
// backend's; a missing one is «—» (AN-326 .. AN-329).

export const DASH = '—';

export type AlertWords = { title: string; sub: string };

/** The kinds whose own text names the farm (P:14660, P:14674, P:14711): no farm prefix under «Bütün bağlar». */
export const NAMES_FARM: ReadonlySet<string> = new Set([
  'salary_pending',
  'salary_start_missing',
  'sales_exceed_harvest',
  'stock_below_min',
]);

type Context = {
  t: TFunction;
  farmName: string;
  /** «Alma bağı · 3-cü kvartal» in the row farm's own term (owner Q128, Q147 b). */
  parcel: string;
};

export function wordsOf(row: Alert, { t: _t }: Context): AlertWords {
  switch (row.code) {
    default:
      return { title: DASH, sub: '' };
  }
}

/** The row's words with its farm's term and name. */
export function useAlertWords(row: Alert, farmName: string): AlertWords {
  const { t } = useTranslation();
  const label = parcelLabelOf(t, useTerm(row.farmId).level2);
  const parcel =
    row.parcelId === null
      ? DASH
      : t('alerts.parcel', {
          product: row.productName ?? DASH,
          label: row.parcelPosition == null ? DASH : label({ position: row.parcelPosition }),
        });
  return wordsOf(row, { t, farmName, parcel });
}
