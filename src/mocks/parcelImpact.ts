import type { Parcel } from '@/features/land';
import { db } from './db';
import { VARIETIES } from './plantings';

// The 423 LOCKED impact gate of a parcel edit (LAND_SPEC L-23, AN-18; prototype P:13126-13145, P:13196-13213),
// reproduced for the mock only. Names (inferred): the backend has the 423 but no `details` schema or resolution DTO.

export type ImpactAction = {
  plantingId: string;
  action: 'CLIP' | 'DELETE' | 'SECTION';
  sectionIndex: number | null;
};

const rowsOf = (parcel: Pick<Parcel, 'rowGroups'>) =>
  parcel.rowGroups.reduce((sum, group) => sum + group.rowCount, 0);

/** Plantings the edit cuts: rows past the new count, or a section target when the section count changes. */
export function parcelImpact(current: Parcel, next: Parcel) {
  const rowCount = rowsOf(next);
  const sectionCount = next.sectionLengthsCm?.length ?? 0;
  const sectionsChanged = sectionCount !== (current.sectionLengthsCm?.length ?? 0);
  const items = db.plantings
    .filter((planting) => planting.parcelId === current.id)
    .flatMap((planting) => {
      const base = {
        plantingId: planting.id,
        varietyName: VARIETIES.find((item) => item.id === planting.varietyId)?.name ?? '—',
        rowRanges: planting.rowRanges.map(({ fromRow, toRow }) => ({ fromRow, toRow })),
        sectionIndex: planting.sectionIndex,
      };
      const found = [];
      if (planting.rowRanges.some((range) => range.toRow > rowCount)) {
        const isGone = planting.rowRanges.every((range) => range.fromRow > rowCount);
        found.push({ ...base, kind: isGone ? ('DELETE' as const) : ('CLIP' as const) });
      }
      if (sectionsChanged && planting.sectionIndex !== null)
        found.push({ ...base, kind: 'SECTION' as const });
      return found;
    });
  return items.length ? { rowCount, sectionLengthsCm: next.sectionLengthsCm ?? [], items } : null;
}

/** Applies the user's answers; false when an impacted planting has none. */
export function applyImpact(
  impact: NonNullable<ReturnType<typeof parcelImpact>>,
  answers: ImpactAction[],
) {
  if (
    impact.items.some((item) => !answers.some((answer) => answer.plantingId === item.plantingId))
  ) {
    return false;
  }
  const deleted = new Set([
    ...impact.items.filter((item) => item.kind === 'DELETE').map((item) => item.plantingId),
    ...answers.filter((answer) => answer.action === 'DELETE').map((answer) => answer.plantingId),
  ]);
  db.plantings = db.plantings
    .filter((planting) => !deleted.has(planting.id))
    .map((planting) => {
      const items = impact.items.filter((item) => item.plantingId === planting.id);
      if (items.length === 0) return planting;
      const section = answers.find(
        (answer) => answer.plantingId === planting.id && answer.action === 'SECTION',
      );
      return {
        ...planting,
        rowRanges: planting.rowRanges
          .filter((range) => range.fromRow <= impact.rowCount)
          .map((range) => ({ ...range, toRow: Math.min(range.toRow, impact.rowCount) })),
        sectionIndex: section ? section.sectionIndex : planting.sectionIndex,
        updatedAt: new Date().toISOString(),
      };
    });
  return true;
}
