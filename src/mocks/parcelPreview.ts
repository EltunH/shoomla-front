import type {
  MaterialUnit,
  ParcelPreview,
  ParcelPreviewRequest,
  TrellisInterval,
  TrellisPreview,
  TrellisRequest,
} from '@/features/land';
import { SECTION_SUM_TOLERANCE_CM, parcelFigures } from './land';

// What the backend would compute for the wizard dry run (AN-15, AN-127, AN-128), reproduced for the mock only.
// Formulas follow the prototype (P:12919-13035, norms P:7929-7940); lengths in cm, quantities in unit × 1000.

const MILLI = 1000;
const CM_PER_M = 100;
/** Prototype «Avtomatik böl» standard section (P:12963). */
const AUTO_SECTION_CM = 10_500;
/** Auto length past 500 m is flagged as a likely total instead of a per-row count (P:12933). */
const LONG_AUTO_CM = 50_000;
const CM2_PER_HA = 100_000_000;

type GroupInput = ParcelPreviewRequest['rowGroups'][number];
/** A group the parcel keeps: row count and a length (typed or trees × spacing). */
type ValidGroup = { rowCount: number; lengthCm: number; treesPerRow: number | null };

const positive = (value: number | null | undefined) => (value ?? 0) > 0;

export function validGroups(groups: GroupInput[], treeSpacingCm: number | null): ValidGroup[] {
  return groups.flatMap((group) => {
    const count = group.rowCount ?? 0;
    const auto =
      positive(group.treesPerRow) && positive(treeSpacingCm)
        ? (group.treesPerRow ?? 0) * (treeSpacingCm ?? 0)
        : 0;
    const lengthCm = positive(group.lengthCm) ? (group.lengthCm ?? 0) : auto;
    return count > 0 && lengthCm > 0
      ? [{ rowCount: count, lengthCm, treesPerRow: group.treesPerRow ?? null }]
      : [];
  });
}

/** Pieces of a row of this length over the sections: the cut crosses every row, a short row stops early. */
function piecesOf(lengthCm: number, sections: number[] | null) {
  if (!sections?.length) return [lengthCm];
  const pieces: number[] = [];
  let left = lengthCm;
  for (const section of sections) {
    if (left <= 0) break;
    pieces.push(Math.min(section, left));
    left -= section;
  }
  return pieces;
}

function autoSections(longestCm: number) {
  if (longestCm <= 0) return [];
  const count = Math.max(1, Math.round(longestCm / AUTO_SECTION_CM));
  const base = Math.floor(longestCm / CM_PER_M / count) * CM_PER_M;
  return Array.from({ length: count }, (_, index) =>
    index < count - 1 ? base : longestCm - base * (count - 1),
  );
}

// ---- Trellis norms (prototype kvMatDefs, P:7933-7940) ----

/** Sections a row of this length reaches; 1 without sections (P:7932). */
function sectionCount(lengthCm: number, sections: number[] | null) {
  if (!sections?.length) return 1;
  let count = 0;
  let reached = 0;
  for (const section of sections) {
    if (section <= 0) continue;
    if (reached < lengthCm - 1) count += 1;
    reached += section;
  }
  return Math.max(1, count);
}

type Norm = {
  key: string;
  name: string;
  nameEn: string;
  unit: MaterialUnit;
  perRow: (lengthCm: number, wireRows: number, cables: number, sections: number[] | null) => number;
};

const metres = (lengthCm: number) => lengthCm / CM_PER_M;

export const TRELLIS_NORMS: Norm[] = [
  {
    key: 'post',
    name: 'Parsinka (stolba)',
    nameEn: 'Post',
    unit: 'PIECE',
    perRow: (length) => Math.round(metres(length) / 10),
  },
  {
    key: 'anchor',
    name: 'Anker',
    nameEn: 'Anchor',
    unit: 'PIECE',
    perRow: (length, _w, _c, sections) => 2 * sectionCount(length, sections),
  },
  {
    key: 'wire',
    name: 'Məftil',
    nameEn: 'Wire',
    unit: 'METRE',
    perRow: (length, wireRows) => Math.round(metres(length) * wireRows),
  },
  {
    key: 'cable',
    name: 'Tros',
    nameEn: 'Cable',
    unit: 'METRE',
    perRow: (length, _w, cables) => Math.round(metres(length) * cables),
  },
  {
    key: 'hose',
    name: 'Suvarma şlanqı',
    nameEn: 'Irrigation hose',
    unit: 'METRE',
    perRow: (length) => Math.round(metres(length)),
  },
  {
    key: 'gripple',
    name: 'Gripler',
    nameEn: 'Gripple',
    unit: 'PIECE',
    perRow: (length, wireRows, _c, sections) => wireRows * sectionCount(length, sections),
  },
];

/** Whole units × 1000 (the prototype rounds interval totals to whole units). */
const roundUnits = (milli: number) => Math.round(milli / MILLI) * MILLI;
/** Custom lines keep two decimals («0,5 kq», P:13017). */
const roundHundredths = (milli: number) => Math.round(milli / 10) * 10;

function checkIntervals(
  intervals: TrellisInterval[],
  from: number,
  to: number,
  total: (rows: number, interval: TrellisInterval) => number | null,
) {
  const seen = new Set<number>();
  let isValid = true;
  const items = intervals.map((interval) => {
    const a = interval.fromRow;
    const b = interval.toRow;
    const isOk = a !== null && b !== null && a >= from && b <= to && a <= b;
    if (!isOk) {
      if (a !== null || b !== null) isValid = false;
      return { totalMilli: null };
    }
    for (let row = a; row <= b; row += 1) {
      if (seen.has(row)) isValid = false;
      seen.add(row);
    }
    return { totalMilli: total(b - a + 1, interval) };
  });
  return { items, isValid };
}

/** «5» or «1-15» inside 1..max, else null (P:12969). */
export function rowRange(text: string, max: number): [number, number] | null {
  const trimmed = text.trim();
  const range = /^(\d+)\s*[-–—]\s*(\d+)$/.exec(trimmed);
  const single = /^(\d+)$/.exec(trimmed);
  const a = Number(range?.[1] ?? single?.[1]);
  const b = Number(range?.[2] ?? single?.[1]);
  if (!range && !single) return null;
  return a >= 1 && b <= max && a <= b ? [a, b] : null;
}

type TrellisLineRecord = {
  name: string;
  unit: MaterialUnit;
  quantityMilli: number;
  fromRow: number;
  toRow: number;
  note: string | null;
  /** Written from a split or custom range (P:13156-13168), not a whole group. */
  rowsExplicit?: boolean;
};

export function trellisPreview(
  trellis: TrellisRequest,
  groups: ValidGroup[],
  sections: number[] | null,
): TrellisPreview & { records: TrellisLineRecord[] } {
  const wireRows = trellis.wireRows || 2;
  const cables = trellis.cablesPerRow || 1;
  const totalRows = groups.reduce((sum, group) => sum + group.rowCount, 0);
  const records: TrellisLineRecord[] = [];
  // A line of a group the kvartal does not keep, or a second one of the same (group, key) (BE trellis-norm.helper.ts).
  let isValid =
    trellis.lines.every((line) => line.group < groups.length) &&
    new Set(trellis.lines.map((line) => `${String(line.group)}:${line.key}`)).size ===
      trellis.lines.length;
  let from = 1;
  const normTotals = new Map<string, number>();

  const previewGroups = groups.map((group, groupIndex) => {
    const fromRow = from;
    const toRow = from + group.rowCount - 1;
    from = toRow + 1;
    const lines = TRELLIS_NORMS.map((norm) => {
      const state = trellis.lines.find(
        (line) => line.group === groupIndex && line.key === norm.key,
      );
      const normPerRowMilli = norm.perRow(group.lengthCm, wireRows, cables, sections) * MILLI;
      const normQuantityMilli = normPerRowMilli * group.rowCount;
      const isOn = !state?.isOff;
      const split = state?.intervals
        ? checkIntervals(state.intervals, fromRow, toRow, (rows, interval) =>
            roundUnits((interval.perRowMilli ?? normPerRowMilli) * rows),
          )
        : null;
      const edited = state?.quantityMilli ?? null;
      const quantityMilli = split
        ? split.items.reduce((sum, item) => sum + (item.totalMilli ?? 0), 0)
        : (edited ?? normQuantityMilli);
      if (isOn && split && !split.isValid) isValid = false;
      if (isOn) {
        normTotals.set(norm.key, (normTotals.get(norm.key) ?? 0) + quantityMilli);
        const note = state?.note?.trim() || null;
        if (split && state?.intervals) {
          state.intervals.forEach((interval, index) => {
            const total = split.items[index]?.totalMilli ?? null;
            if (total && interval.fromRow !== null && interval.toRow !== null) {
              records.push({
                name: norm.name,
                unit: norm.unit,
                quantityMilli: total,
                fromRow: interval.fromRow,
                toRow: interval.toRow,
                note,
                rowsExplicit: true,
              });
            }
          });
        } else if (roundUnits(quantityMilli) > 0) {
          records.push({
            name: norm.name,
            unit: norm.unit,
            quantityMilli: roundUnits(quantityMilli),
            fromRow,
            toRow,
            note,
          });
        }
      }
      return {
        key: norm.key,
        name: norm.name,
        nameEn: norm.nameEn,
        unit: norm.unit,
        isOn,
        normQuantityMilli,
        normPerRowMilli,
        quantityMilli,
        perRowMilli: split
          ? null
          : edited === null
            ? normPerRowMilli
            : Math.round(edited / Math.max(1, group.rowCount)),
        intervals: split?.items ?? [],
        intervalsValid: split?.isValid ?? true,
      };
    });
    return { rowCount: group.rowCount, lengthCm: group.lengthCm, fromRow, toRow, lines };
  });

  const maxRow = totalRows || 99_999;
  const custom = trellis.custom.map((line) => {
    const range = rowRange(line.rows, maxRow);
    const rowsValid = line.rows.trim() === '' || range !== null;
    const per = line.perRowMilli ?? 0;
    if (line.intervals) {
      const split = checkIntervals(line.intervals, 1, maxRow, (rows, interval) =>
        (interval.perRowMilli ?? 0) > 0
          ? roundHundredths((interval.perRowMilli ?? 0) * rows)
          : null,
      );
      if (!split.isValid) isValid = false;
      const totalMilli = split.items.reduce((sum, item) => sum + (item.totalMilli ?? 0), 0);
      if (line.name.trim()) {
        line.intervals.forEach((interval, index) => {
          const total = split.items[index]?.totalMilli ?? null;
          if (total && interval.fromRow !== null && interval.toRow !== null) {
            records.push({
              name: line.name.trim(),
              unit: line.unit,
              quantityMilli: total,
              fromRow: interval.fromRow,
              toRow: interval.toRow,
              note: null,
              rowsExplicit: true,
            });
          }
        });
      }
      return {
        totalMilli,
        rowCount: null,
        rowsValid: true,
        intervals: split.items,
        intervalsValid: split.isValid,
      };
    }
    if (!rowsValid) isValid = false;
    const rows = range ? range[1] - range[0] + 1 : totalRows;
    const totalMilli = per > 0 ? roundHundredths(per * rows) : 0;
    if (line.name.trim() && totalMilli > 0) {
      records.push({
        name: line.name.trim(),
        unit: line.unit,
        quantityMilli: totalMilli,
        fromRow: range?.[0] ?? 1,
        toRow: range?.[1] ?? totalRows,
        note: null,
        // Typed rows always name them, even «1-30» of 30 (P:13167-13168).
        ...(range ? { rowsExplicit: true } : {}),
      });
    }
    return {
      totalMilli,
      rowCount: per > 0 && rows > 0 && rowsValid ? rows : null,
      rowsValid,
      intervals: [],
      intervalsValid: true,
    };
  });

  const totals = [
    // A norm material is counted in whole units, a typed 20,5 + 40 posts = 61 (P:13048, P:13160).
    ...TRELLIS_NORMS.map((norm) => ({
      name: norm.name,
      nameEn: norm.nameEn,
      unit: norm.unit,
      quantityMilli: roundUnits(normTotals.get(norm.key) ?? 0),
    })),
    ...trellis.custom.map((line, index) => ({
      name: line.name.trim(),
      nameEn: line.name.trim(),
      unit: line.unit,
      quantityMilli: custom[index]?.totalMilli ?? 0,
    })),
  ].filter((total) => total.name !== '' && total.quantityMilli > 0);

  // A plain norm line is one record at the kvartal place, summed over its row groups (P:13152-13160, AN-128).
  const merged: TrellisLineRecord[] = [];
  for (const record of records) {
    const same = record.rowsExplicit
      ? undefined
      : merged.find(
          (item) =>
            !item.rowsExplicit &&
            item.name === record.name &&
            item.unit === record.unit &&
            item.note === record.note,
        );
    if (same) {
      same.quantityMilli += record.quantityMilli;
      same.fromRow = Math.min(same.fromRow, record.fromRow);
      same.toRow = Math.max(same.toRow, record.toRow);
    } else merged.push({ ...record });
  }

  // A plain line that leaves out a row group keeps its range (P:13152-13160).
  for (const record of merged) {
    if (!record.rowsExplicit && (record.fromRow !== 1 || record.toRow !== totalRows)) {
      record.rowsExplicit = true;
    }
  }

  return { groups: previewGroups, custom, totals, isValid, records: merged };
}

export function parcelPreview(
  body: ParcelPreviewRequest,
  place: { position: number | null; positionCount: number },
): ParcelPreview {
  const spacing = body.treeSpacingCm;
  const sections = body.sectionLengthsCm;
  const kept = validGroups(body.rowGroups, spacing);
  const figures = parcelFigures({
    rowSpacingCm: body.rowSpacingCm ?? 0,
    treeSpacingCm: spacing ?? 0,
    rowGroups: kept,
    sectionLengthsCm: sections,
    sectionGapCm: sections ? body.sectionGapCm : 0,
  });
  const longestRowCm = Math.max(0, ...kept.map((group) => group.lengthCm));
  const sumCm = (sections ?? []).reduce((sum, length) => sum + length, 0);
  let next = 0;
  const groups = body.rowGroups.map((group) => {
    const count = group.rowCount ?? 0;
    const fromRow = count > 0 ? next + 1 : null;
    next += count;
    const tpr = group.treesPerRow ?? 0;
    const autoLengthCm = tpr > 0 && positive(spacing) ? tpr * (spacing ?? 0) : null;
    const lengthCm = positive(group.lengthCm) ? (group.lengthCm ?? 0) : (autoLengthCm ?? 0);
    return {
      fromRow,
      toRow: fromRow === null ? null : next,
      treesPerRow: positive(spacing) && lengthCm > 0 ? Math.round(lengthCm / (spacing ?? 1)) : 0,
      autoLengthCm,
      isTooShort:
        positive(group.lengthCm) &&
        tpr > 0 &&
        positive(spacing) &&
        Math.round((group.lengthCm ?? 0) / (spacing ?? 1)) < tpr,
      isLongAuto: !positive(group.lengthCm) && (autoLengthCm ?? 0) > LONG_AUTO_CM,
    };
  });
  const trellis = body.trellis ? trellisPreview(body.trellis, kept, sections) : null;
  return {
    ...place,
    densityPerHa:
      positive(body.rowSpacingCm) && positive(spacing)
        ? Math.round(CM2_PER_HA / ((body.rowSpacingCm ?? 1) * (spacing ?? 1)))
        : null,
    rowCount: figures.rowCount,
    areaM2: figures.areaM2,
    treeCount: figures.treeCount,
    longestRowCm,
    groups,
    sections: {
      sumCm,
      isValid:
        sections === null ||
        (sections.length > 0 &&
          sections.every((length) => length > 0) &&
          Math.abs(sumCm - longestRowCm) < SECTION_SUM_TOLERANCE_CM),
      autoCm: autoSections(longestRowCm),
      split: sections?.length
        ? kept.map((group) => ({
            rowCount: group.rowCount,
            lengthCm: group.lengthCm,
            piecesCm: piecesOf(group.lengthCm, sections),
          }))
        : [],
    },
    trellis: trellis && {
      groups: trellis.groups,
      custom: trellis.custom,
      totals: trellis.totals,
      isValid: trellis.isValid,
    },
  };
}
