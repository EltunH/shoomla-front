import type { Parcel, ParcelRowGroup, RowGroup } from '@/features/land';

// What the backend computes in SQL (parcel_figures, parcel_segments; PLAN-land PL:35), reproduced for the mock only.
// App code never does this: it renders areaM2 / treeCount / rows from the API (LAND_SPEC section 3.6).

type Geometry = Pick<
  Parcel,
  'rowSpacingCm' | 'treeSpacingCm' | 'rowGroups' | 'sectionLengthsCm' | 'sectionGapCm'
>;

/** Section pieces a row of this length reaches: the cut crosses every row, a short row stops early. */
function segmentsOf(lengthCm: number, sectionLengthsCm: number[] | null) {
  if (!sectionLengthsCm) return [lengthCm];
  const pieces: number[] = [];
  let left = lengthCm;
  for (const section of sectionLengthsCm) {
    // `clipSegs` stops at a rest of 0,01 m (P:7231; land row groups gate G-3).
    if (left <= 1) break;
    pieces.push(Math.min(section, left));
    left -= section;
  }
  return pieces;
}

function groupFigures(group: RowGroup, geometry: Geometry) {
  const pieces = segmentsOf(group.lengthCm, geometry.sectionLengthsCm);
  // No tree spacing (density null, AN-127): no tree count, not an endless one (a land read must stay a whole number).
  const sectionTrees = pieces.map((piece) =>
    geometry.treeSpacingCm > 0 ? Math.round(piece / geometry.treeSpacingCm) : 0,
  );
  const treesPerRow = group.treesPerRow ?? sectionTrees.reduce((sum, trees) => sum + trees, 0);
  // The gap between sections is not planted but is land (LAND_SPEC 3.1 step 3).
  const landLengthCm = group.lengthCm + geometry.sectionGapCm * Math.max(0, pieces.length - 1);
  return { pieces, sectionTrees, treesPerRow, landLengthCm };
}

/** Sections each row group spans (`clipSegs` P:7231, AN-153); null without sections. */
export const groupSectionCounts = (geometry: Geometry) =>
  geometry.sectionLengthsCm
    ? geometry.rowGroups.map(
        (group) => segmentsOf(group.lengthCm, geometry.sectionLengthsCm).length,
      )
    : null;

export function parcelFigures(geometry: Geometry) {
  let areaCm2 = 0;
  let treeCount = 0;
  let rowCount = 0;
  let rowLengthCm = 0;
  for (const group of geometry.rowGroups) {
    const figures = groupFigures(group, geometry);
    areaCm2 += group.rowCount * figures.landLengthCm * geometry.rowSpacingCm;
    treeCount += group.rowCount * figures.treesPerRow;
    rowCount += group.rowCount;
    rowLengthCm = Math.max(rowLengthCm, group.lengthCm);
  }
  return {
    areaM2: Math.round(areaCm2 / 10_000),
    treeCount,
    rowCount,
    rowLengthCm,
    groupSectionCounts: groupSectionCounts(geometry),
  };
}

export function parcelRows(geometry: Geometry): ParcelRowGroup[] {
  let fromRow = 1;
  return geometry.rowGroups.map((group) => {
    const figures = groupFigures(group, geometry);
    const item: ParcelRowGroup = {
      fromRow,
      toRow: fromRow + group.rowCount - 1,
      lengthCm: group.lengthCm,
      landLengthCm: figures.landLengthCm,
      treesPerRow: figures.treesPerRow,
      recorded: group.treesPerRow != null,
      sections: geometry.sectionLengthsCm
        ? figures.pieces.map((lengthCm, index) => ({
            index: index + 1,
            lengthCm,
            trees: figures.sectionTrees[index] ?? 0,
          }))
        : [],
    };
    fromRow += group.rowCount;
    return item;
  });
}

/** The sections may miss the longest row by less than 0,5 m (P:12955, AN-15). */
export const SECTION_SUM_TOLERANCE_CM = 50;

/** Backend validation rules for a parcel body (PL:38): returns the violated rule, or null. */
export function parcelRuleViolation(geometry: Geometry): 'R-29' | '3.3.5-sections' | null {
  const tooShort = geometry.rowGroups.some(
    (group) =>
      group.treesPerRow != null && group.lengthCm < group.treesPerRow * geometry.treeSpacingCm,
  );
  if (tooShort) return 'R-29';
  if (geometry.sectionLengthsCm) {
    const longest = Math.max(...geometry.rowGroups.map((group) => group.lengthCm));
    const sum = geometry.sectionLengthsCm.reduce((total, length) => total + length, 0);
    if (Math.abs(sum - longest) >= SECTION_SUM_TOLERANCE_CM) return '3.3.5-sections';
  }
  return null;
}
