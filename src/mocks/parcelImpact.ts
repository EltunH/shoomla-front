import type { ImpactBlock, Parcel, ParcelImpact, RowSpan } from '@/features/land';
import { db } from './db';

// The R-19 impact gate of a parcel edit, after the backend (BE src/modules/plantings/utils/parcel-impact.helper.ts,
// parcel-impact.service.ts; owner §12 B7, Q525 a): another fruit while plantings stand, a section planting whose
// section is gone or no longer reached, and a clip on a planting a loss is tied to are blocks; fewer rows are clips,
// applied once confirmed (`applyImpact: true`); a planting left with no rows goes.

function mergeSpans(spans: readonly RowSpan[]): RowSpan[] {
  const merged: RowSpan[] = [];
  for (const span of [...spans].sort((a, b) => a.fromRow - b.fromRow)) {
    const last = merged.at(-1);
    if (last && span.fromRow <= last.toRow + 1) last.toRow = Math.max(last.toRow, span.toRow);
    else merged.push({ fromRow: span.fromRow, toRow: span.toRow });
  }
  return merged;
}

function intersectSpans(spans: readonly RowSpan[], within: readonly RowSpan[]): RowSpan[] {
  return spans.flatMap((span) =>
    within
      .map((range) => ({
        fromRow: Math.max(span.fromRow, range.fromRow),
        toRow: Math.min(span.toRow, range.toRow),
      }))
      .filter((piece) => piece.fromRow <= piece.toRow),
  );
}

function subtractSpans(spans: readonly RowSpan[], removed: readonly RowSpan[]): RowSpan[] {
  const cut = mergeSpans(removed);
  return mergeSpans(spans).flatMap((span) => {
    const left: RowSpan[] = [];
    let from = span.fromRow;
    for (const range of cut) {
      if (range.toRow < from || range.fromRow > span.toRow) continue;
      if (range.fromRow > from) left.push({ fromRow: from, toRow: range.fromRow - 1 });
      from = range.toRow + 1;
    }
    if (from <= span.toRow) left.push({ fromRow: from, toRow: span.toRow });
    return left;
  });
}

/** How many sections a row of this length reaches (BE `parcel_segments`). */
function segmentCount(lengthCm: number, sections: readonly number[] | null) {
  if (sections === null) return 1;
  let remaining = lengthCm;
  let count = 0;
  for (const section of sections) {
    if (remaining <= 0) break;
    count += 1;
    remaining -= Math.min(remaining, section);
  }
  return count;
}

/** The plantings a live loss is tied to: their own losses, or a place they fill. */
const anchoredIds = () =>
  new Set(db.losses.flatMap((loss) => [loss.plantingId, loss.filledByPlantingId ?? '']));

/** The edit's `{blocks, clips}` on the parcel's plantings; null when it reaches none. */
export function parcelImpact(current: Parcel, next: Parcel, productChanged: boolean) {
  const plantings = db.plantings.filter((planting) => planting.parcelId === current.id);
  if (plantings.length === 0) return null;
  if (productChanged) {
    const blocks: ImpactBlock[] = [{ kind: 'PRODUCT', plantingCount: plantings.length }];
    return { blocks, clips: [] } satisfies ParcelImpact;
  }
  let toRow = 0;
  const groups = next.rowGroups.map((group) => {
    toRow += group.rowCount;
    return {
      fromRow: toRow - group.rowCount + 1,
      toRow,
      segments: segmentCount(group.lengthCm, next.sectionLengthsCm),
    };
  });
  const sectionCount = next.sectionLengthsCm?.length ?? 0;
  const inside: RowSpan[] = toRow > 0 ? [{ fromRow: 1, toRow }] : [];
  const anchored = anchoredIds();
  const impact: ParcelImpact = { blocks: [], clips: [] };
  for (const planting of plantings) {
    if (planting.sectionIndex !== null) {
      const index = planting.sectionIndex;
      const rows = mergeSpans(planting.rowRanges);
      const unreached =
        index > sectionCount
          ? intersectSpans(rows, inside)
          : intersectSpans(rows, mergeSpans(groups.filter((group) => group.segments < index)));
      if (unreached.length > 0) {
        impact.blocks.push({ kind: 'SECTION', plantingId: planting.id, rows: unreached });
      }
    }
    const cut = subtractSpans(planting.rowRanges, inside);
    if (cut.length === 0) continue;
    if (anchored.has(planting.id)) {
      impact.blocks.push({ kind: 'ANCHORED', plantingId: planting.id, rows: cut });
      continue;
    }
    impact.clips.push({
      plantingId: planting.id,
      cut,
      keep: planting.rowRanges.flatMap((range) =>
        intersectSpans([range], inside).map((piece) =>
          range.treesPerRow == null ? piece : { ...piece, treesPerRow: range.treesPerRow },
        ),
      ),
    });
  }
  return impact.blocks.length > 0 || impact.clips.length > 0 ? impact : null;
}

/** Applies confirmed clips: each planting keeps its `keep` rows; one with none left is deleted. */
export function applyClips(clips: ParcelImpact['clips']) {
  const byId = new Map(clips.map((clip) => [clip.plantingId, clip]));
  const now = new Date().toISOString();
  db.plantings = db.plantings
    .filter((planting) => byId.get(planting.id)?.keep.length !== 0)
    .map((planting) => {
      const clip = byId.get(planting.id);
      return clip ? { ...planting, rowRanges: clip.keep, updatedAt: now } : planting;
    });
}
