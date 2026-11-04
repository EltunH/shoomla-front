import type { TFunction } from 'i18next';
import type { Planting, PlantingLoss, RowRange, SeasonStatusDetail } from './types';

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
