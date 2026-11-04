import type { Parcel } from '@/features/land';
import { formatOrdinalAz } from '@/shared/lib/format';

// History notes the backend would write with each kvartal change (AN-133), the prototype's wording
// (P:13104-13124, P:13176-13180), for the mock only. Numbers as the prototype prints them (JS numbers, point).

type Shape = Pick<
  Parcel,
  | 'rowGroups'
  | 'sectionLengthsCm'
  | 'sectionGapCm'
  | 'rowSpacingCm'
  | 'treeSpacingCm'
  | 'startPoint'
  | 'materialNote'
>;

const metres = (cm: number) => String(cm / 100);
const rowsOf = (parcel: Shape) => parcel.rowGroups.reduce((sum, group) => sum + group.rowCount, 0);
const signature = (parcel: Shape) =>
  parcel.rowGroups
    .map((group) => `${String(group.rowCount)}×${metres(group.lengthCm)}`)
    .join(' + ');

/** «20 cərgə · 0,66 ha · seksiyasız» / «… · 2 seksiya · ara 8 m» (P:13113). */
export function createdNote(parcel: Shape & Pick<Parcel, 'areaM2'>) {
  const sections = parcel.sectionLengthsCm?.length ?? 0;
  const area = `${(parcel.areaM2 / 10_000).toFixed(2).replace('.', ',')} ha`;
  const split =
    sections > 0
      ? `${String(sections)} seksiya${parcel.sectionGapCm > 0 ? ` · ara ${metres(parcel.sectionGapCm)} m` : ''}`
      : 'seksiyasız';
  return `${String(rowsOf(parcel))} cərgə · ${area} · ${split}`;
}

/** The change list of an edit, «kiçik düzəliş» when nothing listed changed (P:13117-13128). */
export function editNote(before: Shape, after: Shape) {
  const changes: string[] = [];
  const rowsBefore = rowsOf(before);
  const rowsAfter = rowsOf(after);
  if (rowsBefore !== rowsAfter) changes.push(`cərgə ${String(rowsBefore)} → ${String(rowsAfter)}`);
  if (signature(before) !== signature(after)) {
    changes.push(`qruplar ${signature(before)} → ${signature(after)}`);
  }
  const sectionsBefore = before.sectionLengthsCm?.length ?? 0;
  const sectionsAfter = after.sectionLengthsCm?.length ?? 0;
  if (sectionsBefore !== sectionsAfter) {
    changes.push(`seksiya ${String(sectionsBefore)} → ${String(sectionsAfter)}`);
  }
  if (before.sectionGapCm !== after.sectionGapCm) {
    changes.push(
      `seksiya arası boşluq ${metres(before.sectionGapCm)} → ${metres(after.sectionGapCm)} m`,
    );
  }
  if (before.rowSpacingCm !== after.rowSpacingCm) {
    changes.push(`cərgə arası ${metres(before.rowSpacingCm)} → ${metres(after.rowSpacingCm)}`);
  }
  if (before.treeSpacingCm !== after.treeSpacingCm) {
    changes.push(`ağac arası ${metres(before.treeSpacingCm)} → ${metres(after.treeSpacingCm)}`);
  }
  if (before.startPoint !== after.startPoint) {
    changes.push(`başlanğıc nöqtəsi «${before.startPoint}» → «${after.startPoint}»`);
  }
  if ((before.materialNote ?? '') !== (after.materialNote ?? '')) changes.push('qeyd yeniləndi');
  return changes.length ? changes.join(' · ') : 'kiçik düzəliş';
}

/** «nömrələmə: «2-ci kvartal» → «3-cü kvartal» (araya salma)» on each sibling moved by an insert (P:13178). */
export function renumberNote(from: number, to: number) {
  return `nömrələmə: «${formatOrdinalAz(from)} kvartal» → «${formatOrdinalAz(to)} kvartal» (araya salma)`;
}
