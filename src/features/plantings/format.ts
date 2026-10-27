import type { Planting, RowRange } from './types';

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
