import type { TFunction } from 'i18next';
import { formatWeight } from '@/shared/lib/format';
import type {
  ParcelPlantingSummary,
  Planting,
  PlantingLoss,
  RowRange,
  SeasonStatusDetail,
} from './types';

/** Today in the browser's time zone as YYYY-MM-DD: default and `max` of the date inputs (the backend re-checks). */
export function todayIso(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

/** The day after an ISO date: the next season opens on end + 1 (PM:239). */
export function nextDayIso(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

/** «61» or «60–62»: the rows a loss was recorded on. */
export function lossRows(loss: Pick<PlantingLoss, 'fromRow' | 'toRow'>): string {
  if (loss.fromRow === null) return '';
  return loss.toRow === null || loss.toRow === loss.fromRow
    ? String(loss.fromRow)
    : `${String(loss.fromRow)}–${String(loss.toRow)}`;
}

/** Row numbers as the prototype writes them (`rangeStr`, P:8902-8907): sorted, runs joined, «1–3, 7». */
export function formatRowList(rows: number[]): string {
  const sorted = [...new Set(rows)].toSorted((a, b) => a - b);
  const runs: RowRange[] = [];
  for (const row of sorted) {
    const last = runs.at(-1);
    if (last && last.toRow === row - 1) last.toRow = row;
    else runs.push({ fromRow: row, toRow: row });
  }
  return formatRowRanges(runs);
}

/** «1–9, 11–19, 60»: display of the stored ranges as the prototype compresses them (P:8764-8769). */
export function formatRowRanges(rowRanges: RowRange[]): string {
  return rowRanges
    .map((range) =>
      range.fromRow === range.toRow
        ? String(range.fromRow)
        : `${String(range.fromRow)}–${String(range.toRow)}`,
    )
    .join(', ');
}

/**
 * «Kvartallar» search (P:16669, P:16682): the parcel name, product and variety text («əkmə yoxdur» on an empty parcel)
 * joined by spaces, lower-cased like the prototype (`toLowerCase`, so «FUJI» finds «Fuji»), the input trimmed.
 */
export function matchesParcelSearch(search: string, texts: string[]): boolean {
  return texts.join(' ').toLowerCase().includes(search.trim().toLowerCase());
}

/** Distinct variety ids of the plantings, in first-seen order (grouping only, no arithmetic). */
export function distinctVarietyIds(plantings: Pick<Planting, 'varietyId'>[]): string[] {
  return [...new Set(plantings.map((planting) => planting.varietyId))];
}

/** «açıq · 3/4 sort bitdi» / «bağlamağa hazır» (P:14469). */
// TFunction, not the hook type: the latter is too deep for tsc with the full key set.
export const seasonStatusText = (status: SeasonStatusDetail, t: TFunction) =>
  status.readyToClose
    ? t('plantings.season.statusReady')
    : t('plantings.season.statusProgress', {
        done: status.doneCount,
        total: status.varietyCount,
      });

/** This season's harvest of a parcel (P:16675): «4,1 t», young «+120 kq cavan», nothing harvested «—». */
export const parcelHarvestText = (summary: ParcelPlantingSummary | undefined, t: TFunction) =>
  summary && summary.harvestGram > 0
    ? summary.maturity === 'YOUNG'
      ? t('plantings.panel.harvestYoung', { value: formatWeight(summary.harvestGram) })
      : formatWeight(summary.harvestGram)
    : '—';
