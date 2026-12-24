import type { WorkEntryRecord as WorkEntry } from './fieldWork';
import type { Parcel } from '@/features/land';
import type {
  LifeStage,
  ParcelPlantingSummary,
  PlantingKpis,
  Planting,
  PlantingLoss,
  PlantingSeason,
  RowRange,
  Season,
  Variety,
} from '@/features/plantings';
import { PRODUCTS, seedProductName, STAMP } from './fixtures';
import { parcelRows } from './land';

// What the backend computes in SQL (planting_tree_count, live = recorded - losses; PP:45, PP:70) and its R-15 /
// R-17 checks, reproduced for the mock only. App code never does this: it renders the API figures.

/**
 * Stored planting: the derived counts, the orchard and the product (the parcel's) are added on read; a range keeps its
 * `treesPerRow` only when counted (the read answers null).
 */
export type PlantingRecord = Omit<
  Planting,
  | 'farmId'
  | 'productId'
  | 'varietySystemKey'
  | 'replantOfLossId'
  | 'rowRanges'
  | 'treeCount'
  | 'lostCount'
  | 'movedCount'
  | 'lossOnlyCount'
  | 'liveCount'
  | 'currentAge'
  | 'lifeStage'
  | 'lifePercent'
  | 'areaM2'
  | 'rowsCount'
> & { rowRanges: RowRange[]; replantOfLossId?: string | null };

/**
 * Stored loss: openapi `PlantingLossResponseDTO` + the kvartal the trees went to, which the land row detail still reads
 * (`movedToParcelId`, BW8e); the plantings reads answer the DTO only (`lossDto`).
 */
export type LossRecord = PlantingLoss & { movedToParcelId: string | null };

/** The loss as the plantings endpoints answer it (BW8f1). */
export const lossDto = ({ movedToParcelId: _parcel, ...loss }: LossRecord): PlantingLoss => loss;

// Prototype sort colours (`sortColors`, P:7843), else its hash palette (`sortColorOf`, P:7952).
const SORT_COLORS: Record<string, string> = {
  Golden: '#16a34a',
  Fuji: '#f59e0b',
  Gala: '#0ea5e9',
  Rozblov: '#ef4444',
  Mədrəsə: '#7c3aed',
  Bayanşirə: '#db2777',
  Cresthaven: '#f97316',
  Redhaven: '#e11d48',
};
const PALETTE = [
  '#0d9488',
  '#c026d3',
  '#65a30d',
  '#dc2626',
  '#2563eb',
  '#d97706',
  '#4f46e5',
  '#0891b2',
];
function colorOf(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return SORT_COLORS[name] ?? PALETTE[hash % PALETTE.length] ?? null;
}

/**
 * A variety as the backend stores it (openapi `VarietyResponseDTO`, BW8b3): the reader fields plus the registry ones.
 * `name` is the chip name the other mock records join on and store («Golden», decision D-1: plantings, land, field work,
 * finance keep it until their own BW8 slices); the registry endpoint answers a base sort's backend key and English name
 * (`varietyApiName`). Ripening and storage are this orchard's own values (one row per farm, no base copy: resolved
 * Q229 a, Q234 b).
 */
export type VarietyRecord = Variety & {
  systemKey: string | null;
  createdAt: string;
  updatedAt: string;
  ripening: 'SUMMER' | 'LATE_SUMMER' | 'AUTUMN' | null;
  storageMonthsMin: number | null;
  storageMonthsMax: number | null;
};

/**
 * The backend's base sorts (BE registry-seed.constant.ts:81-92; keys and the English names: the draft's section 5,
 * verified for GOLDEN_DELICIOUS «Golden Delicious» (openapi example) only) in the prototype's order (P:7095-7110), with
 * the chip name the mock records store (`sortsByProduct`, P:7953) and the prototype's ripening / storage (P:7095-7110:
 * Payız = AUTUMN, Yay sonu = LATE_SUMMER, Yay = SUMMER; «6-8» = 6 and 8). An orchard holds the ones the backend seeded.
 */
export const BASE_VARIETIES: {
  key: string;
  chip: string;
  apiName: string;
  ripening: VarietyRecord['ripening'];
  storage: [number, number] | null;
}[] = [
  {
    key: 'GOLDEN_DELICIOUS',
    chip: 'Golden',
    apiName: 'Golden Delicious',
    ripening: 'AUTUMN',
    storage: [6, 8],
  },
  { key: 'FUJI', chip: 'Fuji', apiName: 'Fuji', ripening: 'AUTUMN', storage: [7, 9] },
  { key: 'GALA', chip: 'Gala', apiName: 'Gala', ripening: 'LATE_SUMMER', storage: [4, 6] },
  { key: 'MADRASA', chip: 'Mədrəsə', apiName: 'Madrasa', ripening: 'AUTUMN', storage: null },
  {
    key: 'BAYANSHIRA',
    chip: 'Bayanşirə',
    apiName: 'Bayanshira',
    ripening: 'AUTUMN',
    storage: null,
  },
  { key: 'ROZBLOV', chip: 'Rozblov', apiName: 'Rozblov', ripening: 'AUTUMN', storage: null },
  {
    key: 'CRESTHAVEN',
    chip: 'Cresthaven',
    apiName: 'Cresthaven',
    ripening: 'LATE_SUMMER',
    storage: null,
  },
  { key: 'REDHAVEN', chip: 'Redhaven', apiName: 'Redhaven', ripening: 'SUMMER', storage: null },
  {
    key: 'ELEGANT_LADY',
    chip: 'Elegant Lady',
    apiName: 'Elegant Lady',
    ripening: 'LATE_SUMMER',
    storage: null,
  },
  {
    key: 'CONFERENCE',
    chip: 'Konfrans',
    apiName: 'Conference',
    ripening: 'AUTUMN',
    storage: [4, 6],
  },
  {
    key: 'WILLIAMS',
    chip: 'Williams',
    apiName: 'Williams',
    ripening: 'LATE_SUMMER',
    storage: [1, 2],
  },
  { key: 'GULOYSHA', chip: 'Gülöyşə', apiName: 'Guloysha', ripening: 'AUTUMN', storage: [2, 4] },
];

const baseOf = (systemKey: string | null) => BASE_VARIETIES.find((base) => base.key === systemKey);

/** (mock) The name `GET /v1/varieties` answers: a base sort's English name, a user sort's own. */
export const varietyApiName = (variety: VarietyRecord) =>
  baseOf(variety.systemKey)?.apiName ?? variety.name;

const record = (
  id: string,
  farmId: string,
  productId: string,
  name: string,
  systemKey: string | null,
): VarietyRecord => {
  const seed = baseOf(systemKey);
  return {
    id,
    farmId,
    productId,
    name,
    active: true,
    color: colorOf(name),
    systemKey,
    createdAt: STAMP,
    updatedAt: STAMP,
    ripening: seed?.ripening ?? null,
    storageMonthsMin: seed?.storage?.[0] ?? null,
    storageMonthsMax: seed?.storage?.[1] ?? null,
  };
};
const base = (id: string, farmId: string, productId: string, key: string) =>
  record(id, farmId, productId, baseOf(key)?.chip ?? key, key);

// PLANTINGS_SPEC 7.1 (prototype sort lists P:7844); every seed sort is a base sort (P:7095-7110).
const seedVarieties = (): VarietyRecord[] => [
  base('var-f1-golden', 'f1', 'prd-f1-alma', 'GOLDEN_DELICIOUS'),
  base('var-f1-fuji', 'f1', 'prd-f1-alma', 'FUJI'),
  base('var-f1-gala', 'f1', 'prd-f1-alma', 'GALA'),
  base('var-f1-rozblov', 'f1', 'prd-f1-alma', 'ROZBLOV'),
  base('var-f1-cresthaven', 'f1', 'prd-f1-saftali', 'CRESTHAVEN'),
  base('var-f1-redhaven', 'f1', 'prd-f1-saftali', 'REDHAVEN'),
  base('var-f1-elegant-lady', 'f1', 'prd-f1-saftali', 'ELEGANT_LADY'),
  base('var-f1-guloyse', 'f1', 'prd-f1-nar', 'GULOYSHA'),
  base('var-f1-konfrans', 'f1', 'prd-f1-armud', 'CONFERENCE'),
  base('var-f2-medrese', 'f2', 'prd-f2-uzum', 'MADRASA'),
  // Switched off in the registry: new pickers leave it out, its planting on f2k2 keeps it (A3-PD gate G-6).
  { ...base('var-f2-bayansire', 'f2', 'prd-f2-uzum', 'BAYANSHIRA'), active: false },
  base('var-f2-golden', 'f2', 'prd-f2-alma', 'GOLDEN_DELICIOUS'),
  // sezon@ «Sezon Bağı» (S3 B12b): f4k1 carries a live sort and a sort whose trees are all lost (seed S-5).
  base('var-f4-golden', 'f4', 'prd-f4-alma', 'GOLDEN_DELICIOUS'),
  base('var-f4-fuji', 'f4', 'prd-f4-alma', 'FUJI'),
];

export const VARIETIES: VarietyRecord[] = seedVarieties();

/**
 * A seed sort's name, which the seed plantings store (AN-280, R-25). Read from the seed, not VARIETIES: the mock reset
 * reseeds the plantings before it resets the sorts, after a test may have renamed one.
 */
const seedVarietyName = (id: string) =>
  seedVarieties().find((item) => item.id === id)?.name ?? null;

/** The sort's name a record stores when it is written (AN-280, R-25): a later rename or delete leaves it. */
export const varietyNameOf = (id: string) => VARIETIES.find((item) => item.id === id)?.name ?? null;

/** Back to the seed (mock reset): drops the varieties a test or a session added, undoes registry edits. */
export function resetVarieties() {
  VARIETIES.splice(0, VARIETIES.length, ...seedVarieties());
}

/** A user variety (the registry «Yeni sort», the planting drawer «Digər sort…», AN-33): palette colour (P:7952). */
export const userVariety = (farmId: string, productId: string, name: string): VarietyRecord => {
  const now = new Date().toISOString();
  return {
    ...record(`var-${crypto.randomUUID()}`, farmId, productId, name, null),
    createdAt: now,
    updatedAt: now,
  };
};

/** Product lifespan defaults (PP:55): Alma 25, Şaftalı 18, Üzüm 30; Nar 20 (prototype «boşsa standart: 20 il — Nar»). */
export const LIFESPAN_DEFAULTS: Record<string, number> = Object.fromEntries(
  PRODUCTS.flatMap((product) =>
    product.lifespanYears === null ? [] : [[product.id, product.lifespanYears]],
  ),
);

const ranges = (...pairs: [number, number][]): RowRange[] =>
  pairs.map(([fromRow, toRow]) => ({ fromRow, toRow }));

function seed(
  id: string,
  parcelId: string,
  varietyId: string,
  rowRanges: RowRange[],
  plantDate: string,
  lifespanYears: number | null = null,
  sectionIndex: number | null = null,
): PlantingRecord {
  const productId = VARIETIES.find((item) => item.id === varietyId)?.productId ?? '';
  return {
    id,
    parcelId,
    varietyId,
    varietyName: seedVarietyName(varietyId) ?? '',
    sectionIndex,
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
    // f2k3: a young parcel with one variety twice, each on its own section (panel states, CLAUDE.md DoD 5).
    seed('e12', 'f2k3', 'var-f2-golden', ranges([1, 30]), '2025-03-15', 20, 1),
    seed('e13', 'f2k3', 'var-f2-golden', ranges([1, 15]), '2025-04-10', null, 2),
    // f4k1 (S3 B12b): Golden on rows 1-12; Fuji on rows 13-16, every tree lost (ls-s2-1); rows 17-20 unplanted.
    seed('e-s1', 'f4k1', 'var-f4-golden', ranges([1, 12]), '2020-03-15'),
    seed(
      'e-s2',
      'f4k1',
      'var-f4-fuji',
      [{ fromRow: 13, toRow: 16, treesPerRow: 30 }],
      '2021-03-15',
    ),
    // f4k3 (S3 B16a): section 1 of rows 1-6 only; section 2 and rows 7-20 stay empty.
    seed('e-s3', 'f4k3', 'var-f4-golden', ranges([1, 6]), '2022-03-15', null, 1),
  ];
}

// PLANTINGS_SPEC 7.3 (backend test example "150 @ 60-62", PP:46).
export function seedLosses(): LossRecord[] {
  return [
    {
      id: 'ls-e2-1',
      plantingId: 'e2',
      qty: 150,
      reason: 'Quruma',
      lossReasonId: 'lr-f1-dried_out',
      lossDate: '2026-07-22',
      fromRow: 60,
      toRow: 62,
      filledByPlantingId: null,
      filledOn: null,
      movedToParcelId: null,
      movedToPlantingId: null,
      createdAt: '2026-07-22T09:00:00.000Z',
      updatedAt: '2026-07-22T09:00:00.000Z',
    },
    // Rows already taken again by another planting: replant answers 409 (FULL_ROWS_LOSSES).
    {
      id: 'ls-e3-1',
      plantingId: 'e3',
      qty: 20,
      reason: 'Şaxta / dolu',
      lossReasonId: 'lr-f1-frost_hail',
      lossDate: '2026-04-02',
      fromRow: 10,
      toRow: 10,
      filledByPlantingId: null,
      filledOn: null,
      movedToParcelId: null,
      movedToPlantingId: null,
      createdAt: '2026-04-02T09:00:00.000Z',
      updatedAt: '2026-04-02T09:00:00.000Z',
    },
    // Every tree of e-s2 (4 rows × 30): its sort leaves the land list text, its colour stays on the band (B12b B-14).
    {
      id: 'ls-s2-1',
      plantingId: 'e-s2',
      qty: 120,
      reason: 'Quruma',
      lossReasonId: 'lr-f4-dried_out',
      lossDate: '2026-06-10',
      fromRow: 13,
      toRow: 16,
      filledByPlantingId: null,
      filledOn: null,
      movedToParcelId: null,
      movedToPlantingId: null,
      createdAt: '2026-06-10T09:00:00.000Z',
      updatedAt: '2026-06-10T09:00:00.000Z',
    },
  ];
}

/**
 * Stand-in for the backend's SQL free-space check (`planting_row_losses`, PP:74): losses whose rows have no free space
 * left. The replant dialog reads it on open (`replant-check`, AN-31); the save answers 409 for them.
 */
export const FULL_ROWS_LOSSES = new Set(['ls-e3-1']);
/**
 * Losses whose rows another planting partly took: free places below the loss (replant «(boş yer)», P:6656). Mock seed,
 * not computed from the rows (gate R G-12).
 */
export const PARTLY_FREE_LOSSES: Record<string, number> = { 'ls-e2-1': 140 };

/** A stored season: the backend's `harvestDone[]` is added on read from the marks store (`seasonDto`, BW8f4). */
export type SeasonRecord = Omit<Season, 'harvestDone'>;

// PLANTINGS_SPEC 7.4: one open season per (orchard, product) from 1 January (PP:52), plus one closed apple season of
// 2025 so the archive and reopen have something to show.
export function seedSeasons(): SeasonRecord[] {
  const season = (
    id: string,
    farmId: string,
    productId: string,
    startOn: string,
    endOn: string | null = null,
  ): SeasonRecord => ({
    id,
    createdAt: STAMP,
    farmId,
    productId,
    productName: seedProductName(productId) ?? '',
    startOn,
    endOn,
    status: endOn ? 'CLOSED' : 'OPEN',
    closedBy: null,
    closedAt: null,
    closeReason: null,
    denominatorSuspect: false,
    updatedAt: STAMP,
  });
  return [
    // Closed with warnings, so the archive row has who, when, the reason and the suspect chip (AN-42).
    {
      ...season('sz-f1-alma-2025', 'f1', 'prd-f1-alma', '2025-01-01', '2025-12-31'),
      closedBy: 'Elçin Şəfa',
      closedAt: '2026-01-03T15:32:00.000Z',
      closeReason: 'Gala yığılmadı, xərci növbəti sezona keçir',
      denominatorSuspect: true,
    },
    season('sz-f1-alma', 'f1', 'prd-f1-alma', '2026-01-01'),
    season('sz-f1-saftali', 'f1', 'prd-f1-saftali', '2026-01-01'),
    season('sz-f2-uzum', 'f2', 'prd-f2-uzum', '2026-01-01'),
    season('sz-f2-alma', 'f2', 'prd-f2-alma', '2026-01-01'),
  ];
}

type MayaFigures = { harvestGram: number; youngHarvestGram: number; costQepik: number };
/** The seed of the plantings golden figures; `GET /v1/finance/maya` reads its young harvest and carry in (BW8j5). */
type SeasonMaya = {
  varieties: (MayaFigures & {
    varietyId: string;
    costPerKgE4: number | null;
    deferredQepik: number;
    carriedInQepik: number;
  })[];
  totals: MayaFigures;
};
const figures = (harvestKg: number, costQepik: number, youngHarvestKg = 0) => ({
  harvestGram: harvestKg * 1000,
  youngHarvestGram: youngHarvestKg * 1000,
  costQepik,
});

// Orchard × variety maya of the backend golden data (PLAN-mvp2 W4b «Golden data»): apple Golden 5 000 kq / 80 033 q
// (1 601), Fuji 1 000 kq / 37 105 q (3 711); peach Redhaven 4 000 kq / 33 074 q (827). Young-parcel harvest is a mock
// addition so the «+N cavan» text renders.
export const SEASON_MAYA: Record<string, SeasonMaya> = {
  'sz-f1-alma': {
    varieties: [
      {
        varietyId: 'var-f1-golden',
        ...figures(5000, 80_033, 120),
        costPerKgE4: 1601,
        deferredQepik: 41_500,
        carriedInQepik: 0,
      },
      {
        varietyId: 'var-f1-fuji',
        ...figures(1000, 37_105),
        costPerKgE4: 3711,
        deferredQepik: 0,
        carriedInQepik: 12_000,
      },
    ],
    totals: figures(6000, 117_138, 120),
  },
  'sz-f1-saftali': {
    varieties: [
      {
        varietyId: 'var-f1-redhaven',
        ...figures(4000, 33_074),
        costPerKgE4: 827,
        deferredQepik: 0,
        carriedInQepik: 0,
      },
    ],
    totals: figures(4000, 33_074),
  },
};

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

/** One drawer range as typed: whole numbers or null. */
export type PreviewRange = {
  fromRow: number | null;
  toRow: number | null;
  treesPerRow: number | null;
};

/**
 * The drawer's live figures (P:13318-13328, P:13338-13340, P:13419-13421): one side typed = that row; a reversed, 0
 * or out-of-parcel range counts nothing; a row in two ranges counts once; the last «ağac/cərgə» of a row wins.
 */
export function previewFigures(
  parcel: Parcel,
  sectionIndex: number | null,
  ranges: PreviewRange[],
) {
  const perRow = new Map<number, number | null>();
  for (const range of ranges) {
    if (range.fromRow === null && range.toRow === null) continue;
    const from = range.fromRow ?? range.toRow ?? 0;
    const to = range.toRow ?? range.fromRow ?? 0;
    if (from < 1 || to < 1 || from > parcel.rowCount || to > parcel.rowCount || from > to) continue;
    const own = range.treesPerRow !== null && range.treesPerRow > 0 ? range.treesPerRow : null;
    for (let row = from; row <= to; row += 1) {
      if (own !== null || !perRow.has(row)) perRow.set(row, own);
    }
  }
  let treeCount = 0;
  let areaCm2 = 0;
  for (const [row, own] of perRow) {
    const length = lengthInRow(parcel, row, sectionIndex);
    if (sectionIndex !== null && length === 0) continue; // a short row misses the section (clip, slice D4)
    treeCount += own ?? treesInRow(parcel, row, sectionIndex);
    areaCm2 += length * parcel.rowSpacingCm;
  }
  return { selectedRows: perRow.size, treeCount, areaM2: Math.round(areaCm2 / 10_000) };
}

/** A drawer range with its own sort / date / age, null = the base one (slice D3, P:13316-13318). */
export type PreviewRangeFull = PreviewRange & {
  varietyId: string | null;
  varietyName: string | null;
  plantDate: string | null;
  treeAge: number | null;
};

export type PreviewBase = {
  farmId: string;
  productId: string;
  varietyId: string | null;
  varietyName: string | null;
  plantDate: string;
  treeAge: number | null;
};

/** A sort as a key: the variety id, or a typed name (a name equal to a listed variety of the product is that one). */
function sortKeyOf(base: PreviewBase, varietyId: string | null, varietyName: string | null) {
  if (varietyId) return varietyId;
  const name = (varietyName ?? '').trim();
  if (!name) return '';
  const listed = VARIETIES.find(
    (item) =>
      item.farmId === base.farmId &&
      item.productId === base.productId &&
      item.name.toLocaleLowerCase('az') === name.toLocaleLowerCase('az'),
  );
  return listed ? listed.id : `name:${name}`;
}

/** Colour of a sort key; no sort at all reads as the prototype's «yeni» (P:13430). */
function colorOfKey(key: string) {
  if (!key) return colorOf('yeni');
  if (key.startsWith('name:')) return colorOf(key.slice(5));
  return VARIETIES.find((item) => item.id === key)?.color ?? null;
}

type StripCell = { state: 'FREE' | 'TAKEN' | 'SELECTED' | 'CONFLICT'; color: string | null };

/**
 * Per-range automatic trees, «needs a count», and the row strip (P:13288-13364, P:13404-13408, P:13428-13436). A
 * range with only one side is that row; reversed, 0 or past the last row selects nothing; the same row claimed by
 * ranges with another sort / date / age or another count is a conflict (mix). Other plantings of the parcel decide
 * same / needCount (R-15): whole row = every sort of the row, a section = that section's sorts.
 */
export function previewRows(
  parcel: Parcel,
  sectionIndex: number | null,
  base: PreviewBase,
  ranges: PreviewRangeFull[],
  others: PlantingRecord[],
  /** Losses of the parcel's plantings, for the live trees of a needCnt / overCap row (P:13369-13376). */
  losses: LossRecord[] = [],
  /** Every planting, to find a loss's planting (the edited one too, as the prototype does). */
  plantings: PlantingRecord[] = others,
) {
  const rowCount = parcel.rowCount;
  const baseKey = sortKeyOf(base, base.varietyId, base.varietyName);
  const claim = new Map<number, string>();
  const mix = new Set<number>();
  const rowSort = new Map<number, string>();
  const rowCounted = new Map<number, number>();
  let rangeBad = false;
  for (const range of ranges) {
    if (range.fromRow === null && range.toRow === null) continue;
    const from = range.fromRow ?? range.toRow ?? 0;
    const to = range.toRow ?? range.fromRow ?? 0;
    if (from < 1 || to < 1 || from > rowCount || to > rowCount || from > to) {
      rangeBad = true;
      continue;
    }
    const own = range.varietyId !== null || range.varietyName !== null;
    const sort = own ? sortKeyOf(base, range.varietyId, range.varietyName) : baseKey;
    const counted = range.treesPerRow !== null && range.treesPerRow > 0 ? range.treesPerRow : null;
    const key = `${sort}|${range.plantDate ?? base.plantDate}|${range.treeAge ?? base.treeAge}|${counted ?? 'avto'}`;
    for (let row = from; row <= to; row += 1) {
      const before = claim.get(row);
      if (before !== undefined && before !== key) mix.add(row);
      claim.set(row, key);
      rowSort.set(row, sort);
      if (counted !== null) rowCounted.set(row, counted);
    }
  }
  // Rows of the other plantings: whole-row sorts and section sorts, in seed order (P:13342-13346).
  const whole = new Map<number, string[]>();
  const sections = new Map<number, Map<number, string[]>>();
  const addTo = (map: Map<number, string[]>, key: number, sort: string) => {
    const list = map.get(key) ?? [];
    if (!list.includes(sort)) map.set(key, [...list, sort]);
  };
  for (const other of others) {
    if (other.parcelId !== parcel.id) continue;
    for (const row of rowsOf(other.rowRanges)) {
      if (other.sectionIndex === null) addTo(whole, row, other.varietyId);
      else {
        const cells = sections.get(row) ?? new Map<number, string[]>();
        addTo(cells, other.sectionIndex, other.varietyId);
        sections.set(row, cells);
      }
    }
  }
  const reaches = (row: number) =>
    sectionIndex === null || lengthInRow(parcel, row, sectionIndex) > 0;
  const conflict = new Set<number>(mix);
  const needCount = new Set<number>();
  const same = new Set<number>();
  const added = new Set<number>();
  const carve = new Set<number>();
  for (const row of claim.keys()) {
    if (!reaches(row)) continue;
    const sort = rowSort.get(row) || baseKey;
    const cells = sections.get(row);
    const there =
      sectionIndex === null
        ? [...(whole.get(row) ?? []), ...[...(cells?.values() ?? [])].flat()]
        : (cells?.get(sectionIndex) ?? []);
    if (!there.length) {
      if (sectionIndex !== null && whole.get(row)?.length) carve.add(row);
      continue;
    }
    if (there.includes(sort)) {
      same.add(row);
      conflict.add(row);
    } else if (rowCounted.has(row)) added.add(row);
    else {
      needCount.add(row);
      conflict.add(row);
    }
  }
  const rangesOut = ranges.map((range) => {
    const none = { autoTreesMin: null, autoTreesMax: null, needsCount: false };
    if (range.fromRow === null && range.toRow === null) return none;
    const from = Math.max(1, range.fromRow ?? range.toRow ?? 0);
    const to = Math.min(rowCount, range.toRow ?? range.fromRow ?? 0);
    if (!(from >= 1 && to >= from)) return none;
    let min = Infinity;
    let max = 0;
    let needs = false;
    for (let row = from; row <= to; row += 1) {
      const trees = reaches(row) ? treesInRow(parcel, row, sectionIndex) : 0;
      min = Math.min(min, trees);
      max = Math.max(max, trees);
      if (needCount.has(row)) needs = true;
    }
    return { autoTreesMin: min, autoTreesMax: max, needsCount: needs };
  });
  const cellOf = (row: number): StripCell => {
    if (claim.has(row)) {
      return conflict.has(row)
        ? { state: 'CONFLICT', color: null }
        : { state: 'SELECTED', color: colorOfKey(rowSort.get(row) || baseKey) };
    }
    const first =
      whole.get(row)?.[0] ??
      [...(sections.get(row)?.entries() ?? [])].toSorted(([a], [b]) => a - b)[0]?.[1][0];
    return first ? { state: 'TAKEN', color: colorOfKey(first) } : { state: 'FREE', color: null };
  };
  const strip: (StripCell & { fromRow: number; toRow: number })[] = [];
  for (let row = 1; row <= rowCount; row += 1) {
    const cell = cellOf(row);
    const last = strip.at(-1);
    if (last && last.state === cell.state && last.color === cell.color) last.toRow = row;
    else strip.push({ ...cell, fromRow: row, toRow: row });
  }
  const checks = previewChecks({
    parcel,
    sectionIndex,
    others: others.filter((other) => other.parcelId === parcel.id),
    losses,
    plantings,
    rows: { needCount, same, added, carve, mix, rowCounted },
    clip: [...claim.keys()].filter((row) => !reaches(row)),
    rangeBad,
  });
  return { ranges: rangesOut, strip, checks };
}

const sortedRows = (rows: Iterable<number>) => [...rows].toSorted((a, b) => a - b);
const nameOf = (varietyId: string) => VARIETIES.find((item) => item.id === varietyId)?.name ?? '';

/** Consecutive rows with equal figures as one line (`_rowsGrp`, P:13389-13392). */
function groupRows<T>(rows: number[], figures: (row: number) => T) {
  const out: { fromRow: number; toRow: number; value: T; key: string }[] = [];
  for (const row of rows) {
    const value = figures(row);
    const key = JSON.stringify(value);
    const last = out.at(-1);
    if (last?.key === key && last.toRow === row - 1) last.toRow = row;
    else out.push({ fromRow: row, toRow: row, value, key });
  }
  return out.map(({ fromRow, toRow, value }) => ({ ...value, fromRow, toRow }));
}

/**
 * The pre-save banners (P:13341-13417): live trees of a taken row are its planted trees less the losses spread over
 * the loss rows (one row takes all; a range takes up to each row's trees in order, the rest on the last row); the
 * capacity is the section's trees, or the row length ÷ tree spacing (at least 1).
 */
function previewChecks(input: {
  parcel: Parcel;
  sectionIndex: number | null;
  others: PlantingRecord[];
  losses: LossRecord[];
  plantings: PlantingRecord[];
  rows: {
    needCount: Set<number>;
    same: Set<number>;
    added: Set<number>;
    carve: Set<number>;
    mix: Set<number>;
    rowCounted: Map<number, number>;
  };
  clip: number[];
  rangeBad: boolean;
}) {
  const { parcel, sectionIndex, others, rows } = input;
  const lostOn = new Map<number, { total: number; bySort: Map<string, number> }>();
  for (const loss of input.losses) {
    const planting = input.plantings.find((item) => item.id === loss.plantingId);
    if (!planting || planting.parcelId !== parcel.id || loss.fromRow === null) continue;
    const from = loss.fromRow;
    const to = loss.toRow ?? from;
    const book = (row: number, qty: number) => {
      const cell = lostOn.get(row) ?? { total: 0, bySort: new Map<string, number>() };
      cell.total += qty;
      cell.bySort.set(planting.varietyId, (cell.bySort.get(planting.varietyId) ?? 0) + qty);
      lostOn.set(row, cell);
    };
    let rest = loss.qty;
    for (let row = from; row <= to && rest > 0; row += 1) {
      const take = from === to ? rest : Math.min(rest, plantedIn(planting, parcel, row));
      if (take <= 0) continue;
      book(row, take);
      rest -= take;
    }
    if (rest > 0) book(to, rest);
  }
  const onRow = (row: number) =>
    others.filter(
      (other) =>
        (sectionIndex === null || other.sectionIndex === sectionIndex) &&
        other.rowRanges.some((range) => row >= range.fromRow && row <= range.toRow),
    );
  const existing = (row: number) => {
    const here = onRow(row);
    const sorts = [...new Set(here.map((other) => other.varietyId))];
    const planted = here.reduce((sum, other) => sum + plantedIn(other, parcel, row), 0);
    const cell = lostOn.get(row);
    const lostRaw =
      sectionIndex === null
        ? (cell?.total ?? 0)
        : sorts.reduce((sum, sort) => sum + (cell?.bySort.get(sort) ?? 0), 0);
    const lost = Math.min(lostRaw, planted);
    return { sorts, planted, lost, live: Math.max(0, planted - lost) };
  };
  const capacity = (row: number) =>
    sectionIndex !== null
      ? lengthInRow(parcel, row, sectionIndex) > 0
        ? treesInRow(parcel, row, sectionIndex)
        : 0
      : Math.max(1, Math.round(lengthInRow(parcel, row, null) / parcel.treeSpacingCm));
  const needCount = groupRows(sortedRows(rows.needCount), (row) => {
    const here = existing(row);
    const cap = capacity(row);
    return {
      sorts: here.sorts.map(nameOf),
      live: here.live,
      planted: here.planted,
      lost: here.lost,
      capacity: cap,
      free: Math.max(0, cap - here.live),
    };
  });
  const overRows = sortedRows(rows.added).filter(
    (row) => existing(row).live + (rows.rowCounted.get(row) ?? 0) > capacity(row),
  );
  const overCap = groupRows(overRows, (row) => {
    const live = existing(row).live;
    const add = rows.rowCounted.get(row) ?? 0;
    return { live, added: add, sum: live + add, capacity: capacity(row) };
  });
  const same = sortedRows(rows.same);
  return {
    needCount,
    same,
    sameZeroLive: same.some((row) => {
      const here = existing(row);
      return here.lost > 0 && here.live <= 0;
    }),
    rangeBad: input.rangeBad,
    mix: sortedRows(rows.mix),
    add: sortedRows(rows.added),
    overCap,
    carve: sortedRows(rows.carve),
    clip: sortedRows(input.clip),
  };
}

/** A saved range with its overrides (AN-137); a missing key = the base value. */
export type RangeInput = RowRange & { varietyId?: string; plantDate?: string; treeAge?: number };

/**
 * One planting per variety, date and age (P:13470-13477, AN-137), in first-seen order: rows of a group are a set
 * (overlap counted once), joined into ranges of consecutive rows with the same count. `mix` = rows two groups claim,
 * or one group claims with two counts (P:13329-13331).
 */
export function groupRanges(
  base: { varietyId: string; plantDate: string; treeAge: number },
  ranges: RangeInput[],
) {
  type Group = {
    varietyId: string;
    plantDate: string;
    treeAge: number;
    rows: Map<number, number | null>;
  };
  const groups = new Map<string, Group>();
  const claim = new Map<number, string>();
  const mix = new Set<number>();
  for (const range of ranges) {
    const varietyId = range.varietyId ?? base.varietyId;
    const plantDate = range.plantDate ?? base.plantDate;
    const treeAge = range.treeAge ?? base.treeAge;
    const key = `${varietyId}|${plantDate}|${treeAge}`;
    const group = groups.get(key) ?? { varietyId, plantDate, treeAge, rows: new Map() };
    groups.set(key, group);
    const counted = range.treesPerRow ?? null;
    for (let row = range.fromRow; row <= range.toRow; row += 1) {
      const value = `${key}|${counted ?? 'avto'}`;
      const before = claim.get(row);
      if (before !== undefined && before !== value) mix.add(row);
      claim.set(row, value);
      group.rows.set(row, counted);
    }
  }
  const out = [...groups.values()].map(({ rows, ...group }) => {
    const rowRanges: RowRange[] = [];
    for (const row of [...rows.keys()].toSorted((a, b) => a - b)) {
      const counted = rows.get(row) ?? null;
      const last = rowRanges.at(-1);
      if (last && last.toRow === row - 1 && (last.treesPerRow ?? null) === counted) {
        last.toRow = row;
      } else {
        rowRanges.push({
          fromRow: row,
          toRow: row,
          ...(counted === null ? {} : { treesPerRow: counted }),
        });
      }
    }
    return { ...group, rowRanges };
  });
  return { groups: out, mix: [...mix].toSorted((a, b) => a - b) };
}

/** Land length of one row for this planting (its section's piece, or the whole row), cm. */
function lengthInRow(parcel: Parcel, row: number, sectionIndex: number | null) {
  const group = parcelRows(parcel).find((item) => row >= item.fromRow && row <= item.toRow);
  if (!group) return 0;
  if (sectionIndex === null) return group.lengthCm;
  return group.sections.find((section) => section.index === sectionIndex)?.lengthCm ?? 0;
}

const plantedIn = (
  record: Pick<PlantingRecord, 'rowRanges' | 'sectionIndex'>,
  parcel: Parcel,
  row: number,
) =>
  record.rowRanges.find((range) => row >= range.fromRow && row <= range.toRow)?.treesPerRow ??
  treesInRow(parcel, row, record.sectionIndex);

/** The farm's year (the browser's year stands in for Asia/Baku, as for `today`). */
const thisYear = () => new Date().getFullYear();

// Productive life stage of a tree age (P:8848-8851).
function lifeStageOf(age: number): LifeStage {
  if (age < 4) return 'YOUNG';
  if (age <= 6) return 'RISING';
  if (age <= 18) return 'PEAK';
  return 'DECLINING';
}

export function withCounts(record: PlantingRecord, parcel: Parcel, losses: LossRecord[]): Planting {
  const treeCount = grossTrees(record, parcel);
  const own = losses.filter((loss) => loss.plantingId === record.id);
  const sum = (items: LossRecord[]) => items.reduce((total, loss) => total + loss.qty, 0);
  // The backend adds every live loss, the moves too (planting.repo.ts:525-528); the split is the AN-293 extra.
  const lostCount = sum(own);
  const movedCount = sum(own.filter((loss) => loss.movedToPlantingId !== null));
  const rows = rowsOf(record.rowRanges);
  const currentAge = thisYear() - Number(record.plantDate.slice(0, 4));
  // `lifespanYears` or the product's standard; null without one (FINAL BR-39 `lifePercent`; FF-c-4).
  const lifespan = record.lifespanYears ?? record.lifespanDefault ?? null;
  // Row length × row spacing, cm²; 10 000 cm² = 1 m².
  const areaCm2 = rows.reduce(
    (total, row) => total + lengthInRow(parcel, row, record.sectionIndex) * parcel.rowSpacingCm,
    0,
  );
  return {
    ...record,
    farmId: parcel.farmId,
    productId: parcel.productId,
    // BR-22: the written sort's system key (FF-b-4).
    varietySystemKey: VARIETIES.find((item) => item.id === record.varietyId)?.systemKey ?? null,
    replantOfLossId: record.replantOfLossId ?? null,
    rowRanges: record.rowRanges.map((range) => ({
      fromRow: range.fromRow,
      toRow: range.toRow,
      treesPerRow: range.treesPerRow ?? null,
    })),
    treeCount,
    lostCount,
    movedCount,
    lossOnlyCount: lostCount - movedCount,
    liveCount: treeCount - lostCount,
    currentAge,
    lifeStage: lifeStageOf(currentAge),
    lifePercent: lifespan ? Math.min(100, Math.round((currentAge / lifespan) * 100)) : null,
    areaM2: Math.round(areaCm2 / 10_000),
    rowsCount: rows.length,
  };
}

/**
 * NOT IN BACKEND YET (AN-13, AN-274): the land reads' tree figures of a parcel. Live trees = every planting's trees
 * minus its losses and moves (`ekmeTreesOf`, P:7979-7981); the parcel is below its capacity when live <
 * round(capacity × 0.98) (P:10680), the rule that shows «tutum ≈N» next to the live figure (owner Q394 b).
 */
export function treeFiguresOf(parcel: Parcel, records: PlantingRecord[], losses: LossRecord[]) {
  const liveTreeCount = records
    .filter((record) => record.parcelId === parcel.id)
    .reduce((sum, record) => sum + withCounts(record, parcel, losses).liveCount, 0);
  return { liveTreeCount, isBelowCapacity: liveTreeCount < Math.round(parcel.treeCount * 0.98) };
}

/** The sort name a planting was written with (Q463 b: plantings keep their names; AN-41, gate BG1b G-48). */
const writtenSortOf = (record: PlantingRecord) => record.varietyName;

/**
 * The land list's «Meyvə · Sort» cell and variety band (AN-41, AN-40, AN-19; P:10595, P:10869-10871): sort names of
 * the plantings that still have live trees, as written, in record order (creation order; owner Q101 open, default a), each name once;
 * and the band, where each planting in record order paints its rows in its sort colour (later ones over earlier ones, dead plantings too), rows without a
 * planting have no colour, and equal neighbours merge into one run.
 */
export function parcelVarietyOverlay(
  parcel: Parcel,
  records: PlantingRecord[],
  losses: LossRecord[],
): Pick<Parcel, 'liveVarieties' | 'liveVarietySystemKeys' | 'varietyBand'> {
  const rowColors: (string | null)[] = Array.from({ length: parcel.rowCount }, () => null);
  const names: string[] = [];
  // BR-22: the system key of each written name (FF-b-4).
  const keys: (string | null)[] = [];
  for (const record of records.filter((item) => item.parcelId === parcel.id)) {
    const sort = VARIETIES.find((item) => item.id === record.varietyId);
    for (const row of rowsOf(record.rowRanges)) {
      if (row >= 1 && row <= parcel.rowCount) rowColors[row - 1] = sort?.color ?? null;
    }
    const live = withCounts(record, parcel, losses).liveCount > 0;
    const name = writtenSortOf(record);
    if (name && live && !names.includes(name)) {
      names.push(name);
      keys.push(sort?.systemKey ?? null);
    }
  }
  const band: NonNullable<Parcel['varietyBand']> = [];
  rowColors.forEach((color, index) => {
    const last = band.at(-1);
    if (last && last.color === color) last.toRow = index + 1;
    else band.push({ fromRow: index + 1, toRow: index + 1, color });
  });
  return { liveVarieties: names, liveVarietySystemKeys: keys, varietyBand: band };
}

/**
 * Live trees of a planting on rows a..b (P:13588-13592): planted trees of those rows minus each earlier loss, spread
 * over its own rows in order (a one-row loss takes it all; a range takes up to each row's trees).
 */
export function liveOnRows(
  record: PlantingRecord,
  parcel: Parcel,
  losses: LossRecord[],
  fromRow: number,
  toRow: number,
) {
  let live = 0;
  for (let row = fromRow; row <= toRow; row += 1) live += plantedIn(record, parcel, row);
  for (const loss of losses) {
    if (loss.plantingId !== record.id || loss.fromRow === null) continue;
    const last = loss.toRow ?? loss.fromRow;
    let rest = loss.qty;
    for (let row = loss.fromRow; row <= last && rest > 0; row += 1) {
      const take = loss.fromRow === last ? rest : Math.min(rest, plantedIn(record, parcel, row));
      if (row >= fromRow && row <= toRow) live -= take;
      rest -= take;
    }
    if (rest > 0 && last >= fromRow && last <= toRow) live -= rest;
  }
  return Math.max(0, live);
}

/**
 * The land sort finder (AN-19, P:10833-10843): `varieties` are the live sorts of the parcels in first-seen order, one
 * per name, with the sort colour (AN-40); `hits`, for a picked sort NAME, one item per parcel whose rows hold it, with
 * the rows merged into runs. A row counts only while the sort has live trees on it (owner Q112 open, default a; the
 * prototype counts every row ever planted with it). Archived parcels are in, as in the prototype.
 */
export function varietyFinder(
  parcels: Parcel[],
  records: PlantingRecord[],
  losses: LossRecord[],
  variety: string | null,
) {
  const nameOf = writtenSortOf;
  const varieties: { name: string; color: string | null }[] = [];
  for (const parcel of parcels) {
    for (const name of parcelVarietyOverlay(parcel, records, losses).liveVarieties ?? []) {
      if (varieties.some((item) => item.name === name)) continue;
      // The colour of the sort a planting of that written name points at (a renamed sort keeps its colour).
      const record = records.find((item) => item.parcelId === parcel.id && nameOf(item) === name);
      const sort = VARIETIES.find((item) => item.id === record?.varietyId);
      varieties.push({ name, color: sort?.color ?? null });
    }
  }
  const hits = parcels.flatMap((parcel) => {
    if (variety === null) return [];
    const own = records.filter(
      (record) =>
        record.parcelId === parcel.id &&
        nameOf(record) === variety &&
        withCounts(record, parcel, losses).liveCount > 0,
    );
    const rows: RowRange[] = [];
    let rowCount = 0;
    for (let row = 1; row <= parcel.rowCount; row += 1) {
      const isLive = own.some(
        (record) =>
          rowsOf(record.rowRanges).includes(row) &&
          liveOnRows(record, parcel, losses, row, row) > 0,
      );
      if (!isLive) continue;
      rowCount += 1;
      const last = rows.at(-1);
      if (last?.toRow === row - 1) last.toRow = row;
      else rows.push({ fromRow: row, toRow: row });
    }
    if (rowCount === 0) return [];
    return [
      {
        parcelId: parcel.id,
        farmId: parcel.farmId,
        productId: parcel.productId,
        position: parcel.position,
        status: parcel.status,
        rows,
        rowCount,
      },
    ];
  });
  return { varieties, hits };
}

/**
 * The rows card «Cərgələr → sort» (AN-19, P:10636-10670, P:10717-10720, P:10743): per row the live sorts in record
 * order, live trees, capacity, the trees lost or moved off it (a refilled loss still counts) and its state; the rows no
 * planting touches (dead ones included); the sections no planting touches (one whole-row planting anywhere covers all).
 */
export function parcelRowList(parcel: Parcel, records: PlantingRecord[], losses: LossRecord[]) {
  const own = records.filter((record) => record.parcelId === parcel.id);
  const groups = parcelRows(parcel);
  const rows = Array.from({ length: parcel.rowCount }, (_, index) => {
    const row = index + 1;
    const group = groups.find((item) => row >= item.fromRow && row <= item.toRow);
    const touching = own.filter((record) => rowsOf(record.rowRanges).includes(row));
    const varieties: { name: string; color: string | null }[] = [];
    const previous: string[] = [];
    let liveTrees = 0;
    let lossTotal = 0;
    for (const record of touching) {
      const sort = VARIETIES.find((item) => item.id === record.varietyId);
      // The planting's written sort name (Q463 b; gate BG1b G-48), the colour of the sort it points at.
      const name = writtenSortOf(record);
      const live = liveOnRows(record, parcel, losses, row, row);
      liveTrees += live;
      lossTotal += plantedIn(record, parcel, row) - live;
      if (sort && name && !previous.includes(name)) previous.push(name);
      if (sort && name && live > 0 && !varieties.some((item) => item.name === name))
        varieties.push({ name, color: sort.color });
    }
    const state =
      touching.length === 0 ? 'EMPTY' : liveTrees === 0 && lossTotal > 0 ? 'CLEARED' : 'PLANTED';
    return {
      row,
      lengthCm: group?.lengthCm ?? 0,
      state,
      varieties,
      previous: state === 'CLEARED' ? previous : [],
      liveTrees,
      capacity: group?.treesPerRow ?? 0,
      lossTotal,
    };
  });
  const sectionCount = Math.max(0, ...groups.map((group) => group.sections.length));
  const wholeRow = own.some((record) => record.sectionIndex === null);
  const emptySections = wholeRow
    ? []
    : Array.from({ length: sectionCount }, (_, index) => index + 1).filter(
        (section) => !own.some((record) => record.sectionIndex === section),
      );
  return {
    emptyRowCount: rows.filter((item) => item.state === 'EMPTY').length,
    emptySections,
    rows,
  };
}

/**
 * The row card «Cərgə N» (AN-188, P:10748-10791). Sections: a section planting gives exact live trees; a whole-row
 * planting gives each section its geometric trees, the row's loss of it taken off section 1 first (≈). Total: the
 * row's live trees, ≈ while a whole-row planting has no typed count there. Split per sort in section order.
 */
export function parcelRowDetail(
  parcel: Parcel,
  records: PlantingRecord[],
  losses: LossRecord[],
  row: number,
) {
  const group = parcelRows(parcel).find((item) => row >= item.fromRow && row <= item.toRow);
  const touching = records.filter(
    (record) => record.parcelId === parcel.id && rowsOf(record.rowRanges).includes(row),
  );
  const sortOf = (record: PlantingRecord) =>
    VARIETIES.find((item) => item.id === record.varietyId) ?? null;
  const live = new Map(
    touching.map((record) => [record.id, liveOnRows(record, parcel, losses, row, row)]),
  );
  const lossLeft = new Map(
    touching.map((record) => [
      record.id,
      plantedIn(record, parcel, row) - (live.get(record.id) ?? 0),
    ]),
  );
  const merge = (cells: { record: PlantingRecord; trees: number }[]) => {
    const out: { name: string; color: string | null; trees: number }[] = [];
    for (const { record, trees } of cells) {
      const sort = sortOf(record);
      if (!sort || trees <= 0) continue;
      // The planting's written sort name (Q463 b; gate BG1b G-48), the colour of the sort it points at.
      const name = writtenSortOf(record);
      const same = out.find((item) => item.name === name);
      if (same) same.trees += trees;
      else out.push({ name, color: sort.color, trees });
    }
    return out;
  };
  const sections = parcel.sectionLengthsCm
    ? (group?.sections ?? []).map((section) => {
        const cells = touching.map((record) => {
          if (record.sectionIndex === section.index)
            return { record, trees: live.get(record.id) ?? 0, approximate: false };
          if (record.sectionIndex !== null) return { record, trees: 0, approximate: false };
          const take = Math.min(lossLeft.get(record.id) ?? 0, section.trees);
          lossLeft.set(record.id, (lossLeft.get(record.id) ?? 0) - take);
          return { record, trees: section.trees - take, approximate: true };
        });
        const varieties = merge(cells);
        return {
          index: section.index,
          lengthCm: section.lengthCm,
          trees: varieties.reduce((sum, item) => sum + item.trees, 0),
          approximate: cells.some((cell) => cell.approximate && cell.trees > 0),
          capacity: section.trees,
          varieties,
        };
      })
    : null;
  const ordered = touching.toSorted((a, b) => (a.sectionIndex ?? 0) - (b.sectionIndex ?? 0));
  return {
    row,
    lengthCm: group?.lengthCm ?? 0,
    trees: [...live.values()].reduce((sum, trees) => sum + trees, 0),
    approximate: touching.some(
      (record) =>
        record.sectionIndex === null &&
        (live.get(record.id) ?? 0) > 0 &&
        record.rowRanges.find((range) => row >= range.fromRow && row <= range.toRow)?.treesPerRow ==
          null,
    ),
    planted: touching.length > 0,
    capacity: group?.treesPerRow ?? 0,
    sections,
    split: merge(ordered.map((record) => ({ record, trees: live.get(record.id) ?? 0 }))),
    // P:10753-10756: losses of the kvartal's plantings whose rows a..b hold the row, in record order; no recorder
    // name is stored by the mock (the timeline's `who` is null too).
    losses: losses.flatMap((loss) => {
      const record = records.find(
        (item) => item.id === loss.plantingId && item.parcelId === parcel.id,
      );
      if (!record || loss.fromRow === null) return [];
      if (row < loss.fromRow || row > (loss.toRow ?? loss.fromRow)) return [];
      const sent: Partial<LossRecord> = { ...loss };
      delete sent.lossReasonId;
      delete sent.movedToPlantingId;
      delete sent.updatedAt;
      return [{ ...sent, varietyName: writtenSortOf(record), who: null }];
    }),
  };
}

/** Rows of the moved trees (P:13628-13631): one row takes all; a range fills rows up to their trees, in order. */
export function moveRanges(parcel: Parcel, fromRow: number, toRow: number, qty: number) {
  const perRow: [number, number][] = [];
  if (fromRow === toRow) perRow.push([fromRow, qty]);
  else {
    let rest = qty;
    for (let row = fromRow; row <= toRow && rest > 0; row += 1) {
      const take = Math.min(rest, Math.max(1, treesInRow(parcel, row, null)));
      perRow.push([row, take]);
      rest -= take;
    }
    const last = perRow.at(-1);
    if (rest > 0 && last) last[1] += rest;
  }
  const merged: RowRange[] = [];
  for (const [row, trees] of perRow) {
    const previous = merged.at(-1);
    if (previous?.treesPerRow === trees && previous.toRow === row - 1) previous.toRow = row;
    else merged.push({ fromRow: row, toRow: row, treesPerRow: trees });
  }
  return merged;
}

// ---- Panel and season figures (AN-13, AN-30, AN-43, AN-44, AN-134): what the backend reads from its harvest and
// cost records, seeded for the mock. ----

/**
 * Open-season harvest per parcel and variety, kg (Golden 3 000 + 2 000 mature + 120 young = SEASON_MAYA): the completed
 * harvest work of `mocks/fieldWork.ts` that the finance maya read sums (we-2, we-22, we-28, we-29; gate BG3 G-26).
 */
const PARCEL_HARVEST_KG: Record<string, Record<string, number>> = {
  f1k1: { 'var-f1-golden': 3_000, 'var-f1-fuji': 1_000 },
  f1k2: { 'var-f1-golden': 120 },
  f1k3: { 'var-f1-golden': 2_000 },
  f1k4: { 'var-f1-redhaven': 4_000 },
  // Young-only harvest on Şamaxı: KPI «— · mayaya girən · +50 kq cavan» (gate A3-PLL G-11).
  f2k3: { 'var-f2-golden': 50 },
};

/** Cost capitalised on young parcels this season, qepik («qoyuluş 41 ₼», P:14462). */
const YOUNG_COST_QEPIK: Record<string, number> = { f1k2: 4_100, f2k3: 2_600 };

/** Sahib overrides of the first productive year (`userKvMature`, P:14465): f1k2 is held young by hand. */
export const seedMaturityOverrides = () => new Map<string, number>([['f1k2', 2027]]);

const plantYearOf = (records: PlantingRecord[], parcelId: string) => {
  const years = records
    .filter((item) => item.parcelId === parcelId)
    .map((item) => Number(item.plantDate.slice(0, 4)));
  return years.length ? Math.min(...years) : null;
};

/** Parcel maturity (P:7198-7201): first productive year = earliest plant year + 2, unless the Sahib set one. */
export function maturityOf(
  parcelId: string,
  records: PlantingRecord[],
  overrides: Map<string, number>,
  seasonYear: number,
) {
  const plantYear = plantYearOf(records, parcelId);
  const override = overrides.get(parcelId) ?? null;
  const matureFrom = override ?? (plantYear === null ? null : plantYear + 2);
  return {
    plantYear,
    matureFrom,
    matureSource: override === null ? ('AUTO' as const) : ('MANUAL' as const),
    maturity:
      matureFrom !== null && seasonYear < matureFrom ? ('YOUNG' as const) : ('MATURE' as const),
  };
}

export function parcelSummary(
  parcel: Parcel,
  plantings: Planting[],
  records: PlantingRecord[],
  overrides: Map<string, number>,
  seasonYear: number,
): ParcelPlantingSummary {
  const own = plantings.filter((item) => item.parcelId === parcel.id);
  const harvest = PARCEL_HARVEST_KG[parcel.id] ?? {};
  const maturity = maturityOf(parcel.id, records, overrides, seasonYear);
  return {
    parcelId: parcel.id,
    liveTrees: own.reduce((total, item) => total + item.liveCount, 0),
    varietyCount: new Set(own.map((item) => item.varietyId)).size,
    maturity: own.length ? maturity.maturity : null,
    matureFrom: own.length ? maturity.matureFrom : null,
    harvestGram: Object.values(harvest).reduce((total, kg) => total + kg * 1000, 0),
    varietyHarvest: Object.entries(harvest).map(([varietyId, kg]) => ({
      varietyId,
      harvestGram: kg * 1000,
    })),
  };
}

/**
 * KPI rollup over the farms' parcels (P:16687-16692): parcels with a planting only, variety names counted once across
 * farms (P:16689 `c.label`), harvest split by the parcel's maturity.
 */
export function plantingKpis(
  farms: { parcel: Parcel; summary: ParcelPlantingSummary; varietyNames: string[] }[][],
): PlantingKpis {
  const planted = farms.flat().filter((item) => item.summary.maturity !== null);
  const sumOf = (pick: (item: (typeof planted)[number]) => number) =>
    planted.reduce((total, item) => total + pick(item), 0);
  return {
    plantedAreaM2: sumOf((item) => item.parcel.areaM2),
    plantedParcelCount: planted.length,
    liveTrees: sumOf((item) => item.summary.liveTrees),
    varietyCount: new Set(planted.flatMap((item) => item.varietyNames)).size,
    harvestMatureGram: sumOf((item) =>
      item.summary.maturity === 'MATURE' ? item.summary.harvestGram : 0,
    ),
    harvestYoungGram: sumOf((item) =>
      item.summary.maturity === 'YOUNG' ? item.summary.harvestGram : 0,
    ),
  };
}

type SeasonMark = { doneOn: string | null; from: string | null; to: string | null };
type HarvestWindow = { from: string | null; to: string | null };
/** The sort modal writes (AN-141): «yığım bitdi» per season and variety, the yearly window per farm and variety. */
export type SeasonMarks = {
  done: Map<string, string | null>;
  windows: Map<string, HarvestWindow>;
};
const doneKey = (seasonId: string, varietyId: string) => `${seasonId}|${varietyId}`;
export const windowKey = (farmId: string, varietyId: string) => `${farmId}|${varietyId}`;

/** «yığım bitdi» marks and windows (P:14435-14444); window dates are MM-DD of the season year. */
const SEASON_MARKS: Record<string, Record<string, SeasonMark>> = {
  'sz-f1-alma': {
    'var-f1-golden': { doneOn: '2026-09-25', from: '09-10', to: '09-25' },
    'var-f1-fuji': { doneOn: null, from: '09-25', to: '10-08' },
    'var-f1-gala': { doneOn: null, from: null, to: null },
    'var-f1-rozblov': { doneOn: null, from: '08-20', to: '12-15' },
  },
  'sz-f1-saftali': {
    'var-f1-cresthaven': { doneOn: '2026-08-12', from: '07-20', to: '08-10' },
    'var-f1-redhaven': { doneOn: '2026-08-20', from: '07-25', to: '08-20' },
  },
};

/** Seed of the marks store from `SEASON_MARKS`; a season id names its farm (`sz-f1-alma` → f1). */
export function seedSeasonMarks(): SeasonMarks {
  const done = new Map<string, string | null>();
  const windows = new Map<string, HarvestWindow>();
  for (const [seasonId, rows] of Object.entries(SEASON_MARKS)) {
    const farmId = seasonId.split('-')[1] ?? '';
    for (const [varietyId, mark] of Object.entries(rows)) {
      done.set(doneKey(seasonId, varietyId), mark.doneOn);
      if (mark.from !== null || mark.to !== null) {
        windows.set(windowKey(farmId, varietyId), { from: mark.from, to: mark.to });
      }
    }
  }
  return { done, windows };
}

/** The «yığım bitdi» date of a variety in a season, or null (the Maya R-07g carry-out reads it, P:12173). */
export const harvestDoneOn = (marks: SeasonMarks, seasonId: string, varietyId: string) =>
  marks.done.get(doneKey(seasonId, varietyId)) ?? null;

/** openapi `SeasonResponseDTO.harvestDone`: the marked varieties of a season, from the same store the Maya reads. */
export const harvestDoneOf = (marks: SeasonMarks, seasonId: string) =>
  [...marks.done].flatMap(([key, doneOn]) => {
    const [season, varietyId] = key.split('|');
    return season === seasonId && varietyId && doneOn ? [{ varietyId, doneOn }] : [];
  });

/** A stored season as `GET /v1/seasons` answers it: the DTO plus the BR extras (product name, closed by / at / why). */
export const seasonDto = (season: SeasonRecord, marks: SeasonMarks): Season => ({
  ...season,
  harvestDone: harvestDoneOf(marks, season.id),
});

/**
 * `GET /v1/seasons/{id}/parcels` (Z-09 b): the live parcels of the season's product in their order, the first planting
 * year, the bearing year in force (the owner's or the first planting year + 2), whether the owner set it, whether the
 * season finds the parcel young, and the parcel's token.
 */
export function seasonParcels(
  season: SeasonRecord,
  parcels: Parcel[],
  records: PlantingRecord[],
  overrides: Map<string, number>,
) {
  const year = Number(season.startOn.slice(0, 4));
  return parcels
    .filter(
      (parcel) =>
        parcel.farmId === season.farmId &&
        parcel.productId === season.productId &&
        parcel.status === 'ACTIVE',
    )
    .toSorted((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity))
    .map((parcel, index) => {
      const maturity = maturityOf(parcel.id, records, overrides, year);
      return {
        parcelId: parcel.id,
        position: parcel.position ?? index + 1,
        plantYear: maturity.plantYear,
        bearingYear: maturity.matureFrom,
        ownerSet: maturity.matureSource === 'MANUAL',
        young: maturity.maturity === 'YOUNG',
        updatedAt: parcel.updatedAt,
      };
    });
}

export function setHarvestDone(
  marks: SeasonMarks,
  seasonId: string,
  varietyId: string,
  on: string | null,
) {
  marks.done.set(doneKey(seasonId, varietyId), on);
}

export function seasonStatus(
  season: SeasonRecord,
  parcels: Parcel[],
  records: PlantingRecord[],
  varieties: Variety[],
  overrides: Map<string, number>,
  today: string,
  store: SeasonMarks,
  entries: WorkEntry[],
) {
  const own = parcels.filter(
    (parcel) =>
      parcel.farmId === season.farmId &&
      parcel.productId === season.productId &&
      parcel.status === 'ACTIVE',
  );
  // Planted varieties and any variety with season figures (harvested, then removed): the prototype lists both and
  // counts both in «not done» (P:14423, P:14449).
  const planted = new Set([
    ...records
      .filter((item) => own.some((parcel) => parcel.id === item.parcelId))
      .map((item) => item.varietyId),
    ...(SEASON_MAYA[season.id]?.varieties ?? []).map((row) => row.varietyId),
  ]);
  const inSeason = (day: string) =>
    day >= season.startOn && (season.endOn === null || day <= season.endOn);
  // Completed or partial harvests of the season on the product's parcels, per variety (P:14429-14431).
  const harvests = entries.filter(
    (entry) =>
      (entry.status === 'COMPLETED' || entry.status === 'PARTIAL') &&
      own.some((parcel) => parcel.id === entry.parcelId) &&
      inSeason(entry.businessDate),
  );
  const year = season.startOn.slice(0, 4);
  const rows = varieties
    .filter((item) => planted.has(item.id))
    .sort((a, b) => a.name.localeCompare(b.name, 'az'))
    .map((item) => {
      const key = doneKey(season.id, item.id);
      const doneOn = store.done.has(key) ? (store.done.get(key) ?? null) : null;
      const window = store.windows.get(windowKey(season.farmId, item.id));
      const windowFrom = window?.from ?? null;
      const windowTo = window?.to ?? null;
      // One side only is no window (P:7294): nothing ends and nothing is outside it.
      const isWindow = windowFrom !== null && windowTo !== null;
      return {
        varietyId: item.id,
        doneOn,
        windowFrom,
        windowTo,
        // A window over new year («01.12–31.01») never ends (P:14437 `W.from<=W.to`).
        windowEnded:
          isWindow && doneOn === null && windowFrom <= windowTo && `${year}-${windowTo}` < today,
        outOfWindowCount: isWindow
          ? harvests.filter((entry) => {
              const quantity = entry.harvest.find((row) => row.varietyId === item.id);
              if (!quantity || quantity.quantityGram <= 0) return false;
              const monthDay = entry.businessDate.slice(5);
              // P:7295: outside = before the start or after the end; over new year, both.
              return windowFrom <= windowTo
                ? monthDay < windowFrom || monthDay > windowTo
                : monthDay < windowFrom && monthDay > windowTo;
            }).length
          : 0,
      };
    });
  const doneCount = rows.filter((row) => row.doneOn !== null).length;
  const parcelRows = own.map((parcel) => {
    const maturity = maturityOf(parcel.id, records, overrides, Number(year));
    const isYoung = maturity.maturity === 'YOUNG';
    const harvestKg = Object.values(PARCEL_HARVEST_KG[parcel.id] ?? {}).reduce(
      (total, kg) => total + kg,
      0,
    );
    return {
      parcelId: parcel.id,
      plantYear: maturity.plantYear,
      maturity: maturity.maturity,
      matureFrom: maturity.matureFrom,
      matureSource: maturity.matureSource,
      youngCostQepik: isYoung ? (YOUNG_COST_QEPIK[parcel.id] ?? 0) : 0,
      youngHarvestGram: isYoung ? harvestKg * 1000 : 0,
    };
  });
  const young = parcelRows.filter((row) => row.maturity === 'YOUNG');
  return {
    readyToClose: rows.length > 0 && doneCount === rows.length,
    doneCount,
    varietyCount: rows.length,
    varieties: rows,
    parcels: parcelRows,
    youngCount: young.length,
    youngCostQepik: young.reduce((total, row) => total + row.youngCostQepik, 0),
  };
}

type SeasonSeed = {
  year: number;
  done: boolean;
  t: number;
  income: number | null;
  margin: number | null;
};

/** Season history per planting (the prototype's seed seasons, P:7874-7896); margin from that season's maya. */
const PLANTING_SEASONS: Record<string, SeasonSeed[]> = {
  e1: [
    { year: 2024, done: true, t: 6, income: 700_000, margin: 410_000 },
    { year: 2025, done: true, t: 5.4, income: 640_000, margin: null },
    { year: 2026, done: false, t: 3.5, income: null, margin: null },
  ],
  e2: [{ year: 2025, done: true, t: 1.2, income: 150_000, margin: 61_000 }],
  // Şamaxı Bağı Bayanşirə: three seasons and no work entries, so its delete shows the seasons note (P:6935-6937; the
  // owner data has the same case, gate A3-PR D G-3). Mock figures; 2024 a loss, so the red «Mənfəət» is reachable
  // (owner Q385 a, FX5d-4: the owner data has no number margin).
  e9: [
    { year: 2024, done: true, t: 2.4, income: 250_000, margin: -150_000 },
    { year: 2025, done: true, t: 2.2, income: 230_000, margin: null },
    { year: 2026, done: false, t: 0, income: null, margin: null },
  ],
};

export const seasonCountOf = (plantingId: string) => PLANTING_SEASONS[plantingId]?.length ?? 0;

export function plantingSeasons(planting: Planting): PlantingSeason[] {
  return (PLANTING_SEASONS[planting.id] ?? []).map((item) => ({
    year: item.year,
    status: item.done ? 'DONE' : 'ONGOING',
    harvestGram: Math.round(item.t * 1_000_000),
    // Tons per hectare × 10; area m² / 10 000 = ha.
    yieldPerHaE1: planting.areaM2 ? Math.round((item.t / (planting.areaM2 / 10_000)) * 10) : null,
    incomeQepik: item.income,
    marginQepik: item.margin,
    marginState: !item.done ? 'PENDING' : item.margin === null ? 'NO_COST' : 'VALUE',
  }));
}

const rowsOf = (rowRanges: RowRange[]) =>
  rowRanges.flatMap((range) =>
    Array.from({ length: range.toRow - range.fromRow + 1 }, (_, index) => range.fromRow + index),
  );

/** Whole-row records and records on the same section compete for the same trees (R-15). */
const sameScope = (a: number | null, b: number | null) => a === null || b === null || a === b;

export type RowSpan = { fromRow: number; toRow: number };

/** Rows as the backend's ascending spans of consecutive rows (`row-span.helper.ts`). */
export function toSpans(rows: Iterable<number>): RowSpan[] {
  const spans: RowSpan[] = [];
  for (const row of [...new Set(rows)].toSorted((a, b) => a - b)) {
    const last = spans.at(-1);
    if (last && last.toRow === row - 1) last.toRow = row;
    else spans.push({ fromRow: row, toRow: row });
  }
  return spans;
}

export type RuleViolation =
  | {
      status: 409;
      same: RowSpan[];
      needCount: RowSpan[];
      carve: RowSpan[];
      carveRefused?: RowSpan[];
    }
  | { status: 422; rule?: string; details?: Record<string, unknown>; message: string };

/**
 * R-15 carve-out of one section over whole-row records (backend `classifyOverlap` + `planCarve`,
 * `planting.service.ts:844-864`): the candidate's uncounted rows on a whole-row record that its section does not hold
 * yet, and the rows of them the split is refused on (two whole-row records there, a recorded count on the record, another
 * section planted there, or a loss of the record on those rows or naming none). null without a carve.
 */
function carveRefusal(
  body: Pick<PlantingRecord, 'varietyId' | 'sectionIndex' | 'rowRanges'>,
  sectionIndex: number,
  onParcel: PlantingRecord[],
  losses: LossRecord[],
): Extract<RuleViolation, { status: 409 }> | null {
  const rows = new Set(rowsOf(body.rowRanges));
  const uncounted = new Set(rowsOf(body.rowRanges.filter((range) => range.treesPerRow == null)));
  const occupying = onParcel.filter((other) => other.sectionIndex === sectionIndex);
  const taken = new Set(rowsOf(occupying.flatMap((other) => other.rowRanges)));
  const wholes = onParcel.filter((other) => other.sectionIndex === null);
  const carve = [...uncounted].filter(
    (row) => !taken.has(row) && wholes.some((whole) => rowsOf(whole.rowRanges).includes(row)),
  );
  if (!carve.length) return null;
  const sectioned = new Set(
    rowsOf(
      onParcel.filter((other) => other.sectionIndex !== null).flatMap((other) => other.rowRanges),
    ),
  );
  const refused = carve.filter((row) => {
    const here = wholes.filter((whole) => rowsOf(whole.rowRanges).includes(row));
    return (
      here.length > 1 ||
      sectioned.has(row) ||
      here.some(
        (whole) =>
          whole.rowRanges.some(
            (range) => range.treesPerRow != null && row >= range.fromRow && row <= range.toRow,
          ) ||
          losses.some(
            (loss) =>
              loss.plantingId === whole.id &&
              (loss.fromRow === null ||
                loss.toRow === null ||
                (row >= loss.fromRow && row <= loss.toRow)),
          ),
      )
    );
  });
  if (!refused.length) return null;
  const sameRows = new Set(
    rowsOf(
      occupying.filter((other) => other.varietyId === body.varietyId).flatMap((o) => o.rowRanges),
    ),
  );
  const otherRows = new Set(
    rowsOf(
      occupying.filter((other) => other.varietyId !== body.varietyId).flatMap((o) => o.rowRanges),
    ),
  );
  return {
    status: 409,
    same: toSpans([...rows].filter((row) => sameRows.has(row))),
    needCount: toSpans([...uncounted].filter((row) => otherRows.has(row) && !sameRows.has(row))),
    carve: toSpans(carve),
    carveRefused: toSpans(refused),
  };
}

/** Backend checks for a planting body (S5:88-92, PP:39-43, R-15, R-17); returns the first violation or null. */
export function plantingViolation(
  body: Pick<PlantingRecord, 'varietyId' | 'sectionIndex' | 'rowRanges' | 'plantDate'>,
  parcel: Parcel,
  others: PlantingRecord[],
  today: string,
  losses: LossRecord[] = [],
): RuleViolation | null {
  if (parcel.status !== 'ACTIVE') {
    return { status: 422, rule: '3.10.5-fk', message: 'Parcel is archived' };
  }
  if (body.plantDate > today) {
    return { status: 422, rule: 'R-17', message: 'Plant date is in the future' };
  }
  // Backend `assertPlacement` / `storedRanges` (`planting.service.ts:1070-1124`): rule and figures, no field.
  const sectionCount = parcel.sectionLengthsCm?.length ?? 0;
  if (body.sectionIndex !== null && (body.sectionIndex < 1 || body.sectionIndex > sectionCount)) {
    return {
      status: 422,
      rule: '3.5.5-section',
      details: { sectionCount },
      message: `The parcel has ${String(sectionCount)} sections`,
    };
  }
  const rows = rowsOf(body.rowRanges);
  if (rows.some((row) => row < 1 || row > parcel.rowCount)) {
    return {
      status: 422,
      rule: '3.5.5-rows',
      details: { rowCount: parcel.rowCount },
      message: `The parcel has ${String(parcel.rowCount)} rows`,
    };
  }
  if (new Set(rows).size !== rows.length) {
    return { status: 422, rule: '3.5.5-rows', message: 'Row ranges overlap' };
  }
  const onParcel = others.filter((other) => other.parcelId === parcel.id);
  if (body.sectionIndex !== null) {
    const refusal = carveRefusal(body, body.sectionIndex, onParcel, losses);
    if (refusal) return refusal;
  }
  const counted = new Set(
    rowsOf(body.rowRanges.filter((range) => range.treesPerRow != null && range.treesPerRow > 0)),
  );
  const same: number[] = [];
  const needCount: number[] = [];
  for (const other of onParcel) {
    if (!sameScope(other.sectionIndex, body.sectionIndex)) continue;
    const taken = new Set(rowsOf(other.rowRanges));
    for (const row of rows) {
      if (!taken.has(row)) continue;
      if (other.varietyId === body.varietyId) same.push(row);
      else if (!counted.has(row)) needCount.push(row);
    }
  }
  // The backend answers every kind at once (`details {same, needCount, carve}`, rows the same sort holds left out of
  // `needCount`).
  if (same.length || needCount.length) {
    const sameSet = new Set(same);
    return {
      status: 409,
      same: toSpans(same),
      needCount: toSpans(needCount.filter((row) => !sameSet.has(row))),
      carve: [],
    };
  }
  return null;
}
