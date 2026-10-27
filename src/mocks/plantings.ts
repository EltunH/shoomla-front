import type { Parcel } from '@/features/land';
import type { Planting, PlantingLoss, RowRange, Season, Variety } from '@/features/plantings';
import { STAMP } from './fixtures';
import { parcelRows } from './land';

// What the backend computes in SQL (planting_tree_count, live = recorded - losses; PP:45, PP:70) and its R-15 /
// R-17 checks, reproduced for the mock only. App code never does this: it renders the API figures.

/** Stored planting: the derived counts are added on read. */
export type PlantingRecord = Omit<Planting, 'treeCount' | 'lostCount' | 'liveCount'>;

const variety = (id: string, farmId: string, productId: string, name: string): Variety => ({
  id,
  farmId,
  productId,
  name,
  active: true,
});

// PLANTINGS_SPEC 7.1 (prototype sort lists P:7844).
export const VARIETIES: Variety[] = [
  variety('var-f1-golden', 'f1', 'prd-f1-alma', 'Golden'),
  variety('var-f1-fuji', 'f1', 'prd-f1-alma', 'Fuji'),
  variety('var-f1-gala', 'f1', 'prd-f1-alma', 'Gala'),
  variety('var-f1-rozblov', 'f1', 'prd-f1-alma', 'Rozblov'),
  variety('var-f1-cresthaven', 'f1', 'prd-f1-saftali', 'Cresthaven'),
  variety('var-f1-redhaven', 'f1', 'prd-f1-saftali', 'Redhaven'),
  variety('var-f1-elegant-lady', 'f1', 'prd-f1-saftali', 'Elegant Lady'),
  variety('var-f2-medrese', 'f2', 'prd-f2-uzum', 'Mədrəsə'),
  variety('var-f2-bayansire', 'f2', 'prd-f2-uzum', 'Bayanşirə'),
];

/** Product lifespan defaults (PP:55): Alma 25, Şaftalı 18, Üzüm 30. */
export const LIFESPAN_DEFAULTS: Record<string, number> = {
  'prd-f1-alma': 25,
  'prd-f1-saftali': 18,
  'prd-f2-uzum': 30,
};

const ranges = (...pairs: [number, number][]): RowRange[] =>
  pairs.map(([fromRow, toRow]) => ({ fromRow, toRow }));

function seed(
  id: string,
  parcelId: string,
  varietyId: string,
  rowRanges: RowRange[],
  plantDate: string,
  lifespanYears: number | null = null,
): PlantingRecord {
  const productId = VARIETIES.find((item) => item.id === varietyId)?.productId ?? '';
  return {
    id,
    parcelId,
    varietyId,
    sectionIndex: null,
    rowRanges,
    plantDate,
    treeAge: 1,
    lifespanYears,
    lifespanDefault: LIFESPAN_DEFAULTS[productId] ?? null,
    mode: 'RETROSPECTIVE',
    createdAt: STAMP,
    updatedAt: STAMP,
  };
}

// PLANTINGS_SPEC 7.2 (prototype seed e1..e11, P:7874-7896).
export function seedPlantings(): PlantingRecord[] {
  return [
    seed(
      'e1',
      'f1k1',
      'var-f1-golden',
      ranges([1, 9], [11, 19], [21, 29], [31, 39], [41, 59], [76, 84]),
      '2018-03-15',
    ),
    seed('e2', 'f1k1', 'var-f1-fuji', ranges([60, 75]), '2019-03-15'),
    seed(
      'e3',
      'f1k1',
      'var-f1-rozblov',
      ranges([10, 10], [20, 20], [30, 30], [40, 40]),
      '2018-03-15',
    ),
    seed('e4', 'f1k2', 'var-f1-golden', ranges([1, 44]), '2020-04-15'),
    seed('e5', 'f1k2', 'var-f1-gala', ranges([45, 60]), '2021-03-15', 22),
    seed('e6', 'f1k3', 'var-f1-golden', ranges([1, 29]), '2019-03-15'),
    seed('e7', 'f1k3', 'var-f1-fuji', ranges([30, 44]), '2021-03-15'),
    seed('e8', 'f2k1', 'var-f2-medrese', ranges([1, 130]), '2017-03-15'),
    seed('e9', 'f2k2', 'var-f2-bayansire', ranges([1, 96]), '2019-04-15'),
    seed('e10', 'f1k4', 'var-f1-cresthaven', ranges([1, 24]), '2020-03-15'),
    seed('e11', 'f1k4', 'var-f1-redhaven', ranges([25, 40]), '2021-03-15'),
  ];
}

// PLANTINGS_SPEC 7.3 (backend test example "150 @ 60-62", PP:46).
export function seedLosses(): PlantingLoss[] {
  return [
    {
      id: 'ls-e2-1',
      plantingId: 'e2',
      qty: 150,
      reason: 'Quruma',
      lossDate: '2026-07-22',
      fromRow: 60,
      toRow: 62,
      createdAt: '2026-07-22T09:00:00.000Z',
    },
  ];
}

// PLANTINGS_SPEC 7.4: one open season per (orchard, product) from 1 January (PP:52).
export const SEASONS: Season[] = [
  ['sz-f1-alma', 'f1', 'prd-f1-alma'],
  ['sz-f1-saftali', 'f1', 'prd-f1-saftali'],
  ['sz-f2-uzum', 'f2', 'prd-f2-uzum'],
].map(([id = '', farmId = '', productId = '']) => ({
  id,
  farmId,
  productId,
  startOn: '2026-01-01',
  endOn: null,
  status: 'OPEN',
  updatedAt: STAMP,
}));

/** Trees in one row for this planting: recorded count, else the section's or the whole row's geometric trees. */
function treesInRow(parcel: Parcel, row: number, sectionIndex: number | null) {
  const group = parcelRows(parcel).find((item) => row >= item.fromRow && row <= item.toRow);
  if (!group) return 0;
  if (sectionIndex === null) return group.treesPerRow;
  return group.sections.find((section) => section.index === sectionIndex)?.trees ?? 0;
}

/** planting_tree_count (PP:45). */
export function grossTrees(
  record: Pick<PlantingRecord, 'rowRanges' | 'sectionIndex'>,
  parcel: Parcel,
) {
  let total = 0;
  for (const range of record.rowRanges) {
    for (let row = range.fromRow; row <= range.toRow; row += 1) {
      total += range.treesPerRow ?? treesInRow(parcel, row, record.sectionIndex);
    }
  }
  return total;
}

export function withCounts(
  record: PlantingRecord,
  parcel: Parcel,
  losses: PlantingLoss[],
): Planting {
  const treeCount = grossTrees(record, parcel);
  const lostCount = losses
    .filter((loss) => loss.plantingId === record.id)
    .reduce((sum, loss) => sum + loss.qty, 0);
  return { ...record, treeCount, lostCount, liveCount: treeCount - lostCount };
}

const rowsOf = (rowRanges: RowRange[]) =>
  rowRanges.flatMap((range) =>
    Array.from({ length: range.toRow - range.fromRow + 1 }, (_, index) => range.fromRow + index),
  );

/** Whole-row records and records on the same section compete for the same trees (R-15). */
const sameScope = (a: number | null, b: number | null) => a === null || b === null || a === b;

export type RuleViolation =
  | { status: 409; kind: 'SAME' | 'NEED_COUNT'; rows: number[] }
  | { status: 422; rule?: string; field?: string; message: string };

/** Backend checks for a planting body (S5:88-92, PP:39-43, R-15, R-17); returns the first violation or null. */
export function plantingViolation(
  body: Pick<PlantingRecord, 'varietyId' | 'sectionIndex' | 'rowRanges' | 'plantDate'>,
  parcel: Parcel,
  others: PlantingRecord[],
  today: string,
): RuleViolation | null {
  if (parcel.status !== 'ACTIVE') {
    return { status: 422, rule: '3.10.5-fk', message: 'Parcel is archived' };
  }
  if (body.plantDate > today) {
    return { status: 422, rule: 'R-17', message: 'Plant date is in the future' };
  }
  const sectionCount = parcel.sectionLengthsCm?.length ?? 0;
  if (body.sectionIndex !== null && (body.sectionIndex < 1 || body.sectionIndex > sectionCount)) {
    return { status: 422, field: 'sectionIndex', message: 'sectionIndex out of range' };
  }
  const rows = rowsOf(body.rowRanges);
  if (rows.some((row) => row < 1 || row > parcel.rowCount) || new Set(rows).size !== rows.length) {
    return {
      status: 422,
      field: 'rowRanges',
      message: 'Row ranges out of bounds or overlapping',
    };
  }
  const counted = new Set(
    rowsOf(body.rowRanges.filter((range) => range.treesPerRow != null && range.treesPerRow > 0)),
  );
  const same: number[] = [];
  const needCount: number[] = [];
  for (const other of others) {
    if (other.parcelId !== parcel.id || !sameScope(other.sectionIndex, body.sectionIndex)) continue;
    const taken = new Set(rowsOf(other.rowRanges));
    for (const row of rows) {
      if (!taken.has(row)) continue;
      if (other.varietyId === body.varietyId) same.push(row);
      else if (!counted.has(row)) needCount.push(row);
    }
  }
  if (same.length)
    return { status: 409, kind: 'SAME', rows: [...new Set(same)].sort((a, b) => a - b) };
  if (needCount.length) {
    return { status: 409, kind: 'NEED_COUNT', rows: [...new Set(needCount)].sort((a, b) => a - b) };
  }
  return null;
}
