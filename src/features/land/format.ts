import type { TFunction } from 'i18next';
import { varietyChipName } from '@/features/registry';
import { formatNumber } from '@/shared/lib/format';
import type { Parcel } from './types';

/**
 * The live sorts of a kvartal (AN-41, P:10595): a system sort by its label in the app language (BR-22
 * `liveVarietySystemKeys`, FF-b-4), a user sort as written; «—» with none.
 */
export const liveSortsText = (parcel: Parcel, t: TFunction) =>
  parcel.liveVarieties?.length
    ? parcel.liveVarieties
        .map((name, index) =>
          varietyChipName({ name, systemKey: parcel.liveVarietySystemKeys?.[index] }, t),
        )
        .join(', ')
    : '—';

/**
 * Parcel area in hectares as the prototype's ledger row and phone card print it: raw `toFixed(1)`, a dot and no
 * thousands space («4.7», «1234.5»; P:10874, P:807, P:843). KPI and summaries use `formatHectares` (comma).
 */
export const areaHaRaw = (areaM2: number) => (areaM2 / 10_000).toFixed(1);

/**
 * Tree count of the land KPI card as the prototype `thou` prints it (P:8847, P:10861): thousands split by a plain,
 * breaking space, so the value wraps inside a narrow card (820-905 px) instead of running out of it.
 */
export const treesBreakable = (count: number) => formatNumber(count).replace(/\s/g, ' ');

/** Row runs of a sort finder hit as the prototype `rngS` prints them (P:10838-10839): «50, 60–75». */
export const rowRuns = (rows: { fromRow: number; toRow: number }[]) =>
  rows
    .map(({ fromRow, toRow }) => (fromRow === toRow ? String(fromRow) : `${fromRow}–${toRow}`))
    .join(', ');

/** A text the backend sends in both languages: the English one in the English UI, when it came. */
export const inLanguage = <T extends string | null>(
  language: string,
  az: T,
  en: string | null | undefined,
): T | string => (language === 'en' && en ? en : az);
