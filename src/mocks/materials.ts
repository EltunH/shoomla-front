import type { DoseRow, DoseUnit, StockBatch } from '@/features/field-work';
import type {
  MaterialCategory,
  PayMethod,
  Purchase,
  PurchaseKind,
  StockSummary,
} from '@/features/materials';
import { SEEDED_FARM_IDS, settingOf, STAMP } from './fixtures';
import { MACHINES } from './machinery';

// Material catalogue, purchases, stock batches, disposals and the backend's stock and dose computations
// (PLAN-materials M-h, M-k; PLAN-field-work F-i, F-k; MATERIALS_SPEC section 7), reproduced for the mock only. App
// code renders the API figures.

export type MaterialSeed = {
  id: string;
  farmId: string;
  name: string;
  unit: string;
  /** Store category (AN-79): not a backend catalogue field yet. */
  category: MaterialCategory;
  /** Catalogue minimum stock (R-31), material unit × 1000. */
  minStockMilli?: number;
  dose: { unit: DoseUnit; normMilli: number } | null;
  isSeedling?: boolean;
  /** The product a seedling grows into (prototype `m.crop`, P:13423): the planting drawer's NEW stock (AN-32). */
  productId?: string;
  /** Waiting days before harvest (catalogue `phi_days`, PMt:33); registry form placeholder, not label data. */
  phiDays?: number;
  /** Re-entry after a spray: hand work days, machine work days, wash hours (AN-74, Q36; form placeholders P:16184-16186). */
  reEntryHandDays?: number;
  reEntryMachineDays?: number;
  washHours?: number;
  /** A preparation's active ingredient (openapi `activeIngredient`); the registry form has no field for it. */
  activeIngredient?: string;
  /**
   * A base row (AN-136, S3 RC6, BW8b5): the backend's key (BE registry-seed.constant.ts:161-169); the API answers its
   * English name (`materialApiName`), the record keeps the az name the other mocks join on (D-1). None = a user row.
   */
  systemKey?: string;
  /** Per orchard row (AN-136); absent = on. */
  active?: boolean;
  /** Absent = the seed stamp: the tab lists user rows by creation (AN-202). */
  createdAt?: string;
  updatedAt?: string;
};

// Topaz waiting times as the prototype's registry form placeholders (P:16183-16186), not label data.
const TOPAZ_WAITS = { phiDays: 14, reEntryHandDays: 7, reEntryMachineDays: 3, washHours: 6 };

// The 7 system materials the backend seeds per new farm (PMt:34; BE registry-seed.constant.ts:161-169), az names from
// the prototype seed (P:7919-7930); the registry «Səviyyə» is the app's label map (BW8b5, BR-56). [The English names are
// this mock's own except WIRE «Wire» (openapi example); the seed file was not re-opened.]
const SYSTEM_MATERIALS: [id: string, key: string, name: string, apiName: string, unit: string][] = [
  ['post', 'TRELLIS_POST', 'Parsinka (stolba)', 'Trellis post', 'ədəd'],
  ['anchor', 'ANCHOR', 'Anker', 'Anchor', 'ədəd'],
  ['wire', 'WIRE', 'Məftil', 'Wire', 'metr'],
  ['cable', 'CABLE', 'Tros', 'Cable', 'metr'],
  ['hose', 'IRRIGATION_HOSE', 'Suvarma şlanqı', 'Irrigation hose', 'metr'],
  ['gripple', 'GRIPPLE', 'Gripler', 'Gripple', 'ədəd'],
  ['mainline', 'MAIN_LINE_PIPE', 'Ana xətt turba (160-lıq)', 'Main line pipe (160 mm)', 'metr'],
];
const API_NAMES = new Map(SYSTEM_MATERIALS.map(([, key, , apiName]) => [key, apiName]));

/** (mock) The name the catalogue API answers: a base row's English name, a user row's own. */
export const materialApiName = (material: Pick<MaterialSeed, 'systemKey' | 'name'>) =>
  (material.systemKey ? API_NAMES.get(material.systemKey) : undefined) ?? material.name;

export const MATERIALS: MaterialSeed[] = seedMaterials();

/** The catalogue is a registry list too (S3 RC6): reset after every test like the other mock tables. */
export function resetMaterials() {
  MATERIALS.splice(0, MATERIALS.length, ...seedMaterials());
}

function seedMaterials(): MaterialSeed[] {
  return [
    {
      id: 'mat-f1-topaz',
      farmId: 'f1',
      name: 'Topaz 100 EC',
      unit: 'L',
      category: 'AGROCHEMICAL',
      dose: { unit: 'ML_PER_100L', normMilli: 40_000 },
      ...TOPAZ_WAITS,
    },
    {
      id: 'mat-f1-bordo',
      farmId: 'f1',
      name: 'Bordo qarışığı',
      unit: 'kq',
      category: 'AGROCHEMICAL',
      dose: { unit: 'KG_PER_HA', normMilli: 3_000 },
    },
    {
      id: 'mat-f1-urea',
      farmId: 'f1',
      name: 'Karbamid',
      unit: 'kq',
      category: 'AGROCHEMICAL',
      dose: null,
    },
    {
      id: 'mat-f1-seedling',
      farmId: 'f1',
      name: 'Alma tingi (M9)',
      unit: 'ədəd',
      category: 'SEEDLING',
      dose: null,
      isSeedling: true,
      productId: 'prd-f1-alma',
    },
    // Seed S-2 / S-3 (S3 RC6): an inventory row with a minimum and no records (free delete), and a switched-off prep row
    // with PHI 0 and no records (the purchase picker and the stock import leave it out).
    {
      id: 'mat-f1-glove',
      farmId: 'f1',
      name: 'Əlcək',
      unit: 'ədəd',
      category: 'INVENTORY',
      minStockMilli: 10_000,
      dose: null,
    },
    {
      id: 'mat-f1-copper',
      farmId: 'f1',
      name: 'Mis kuporosu',
      unit: 'kq',
      category: 'AGROCHEMICAL',
      dose: null,
      phiDays: 0,
      active: false,
    },
    {
      id: 'mat-f2-topaz',
      farmId: 'f2',
      name: 'Topaz 100 EC',
      unit: 'L',
      category: 'AGROCHEMICAL',
      // (mock) a minimum above the stock, so one row is `belowMinimum`.
      minStockMilli: 2_000,
      dose: { unit: 'ML_PER_100L', normMilli: 40_000 },
      ...TOPAZ_WAITS,
    },
    // Seed S-1 (S3 F1c): one material of Sezon Bağı, so the season orchards' stock reads have a row.
    {
      id: 'mat-f4-urea',
      farmId: 'f4',
      name: 'Karbamid',
      unit: 'kq',
      category: 'AGROCHEMICAL',
      dose: null,
    },
    ...SEEDED_FARM_IDS.flatMap((farmId) =>
      SYSTEM_MATERIALS.map(([id, key, name, , unit]): MaterialSeed => ({
        id: `mat-${farmId}-${id}`,
        farmId,
        name,
        unit,
        category: 'INVENTORY',
        dose: null,
        systemKey: key,
      })),
    ),
  ];
}

export const materialOf = (id: string) => MATERIALS.find((item) => item.id === id);

const EMPLOYEE_PAIRS: Record<string, [assignedById: string, paidById: string]> = {
  f1: ['emp-f1-1', 'emp-f1-2'],
  f2: ['emp-f2-1', 'emp-f2-2'],
};

type PurchaseSeed = {
  docNo: string;
  materialId: string;
  businessDate: string;
  quantityMilli: number;
  unitPrice: number | null;
  kind: PurchaseKind;
  /** RETRO = «Köhnə qeyd»: no pay method, no persons. */
  pay: PayMethod | 'RETRO';
  partyId?: string;
  dueDate?: string;
  /** Stock left after field work, disposals and stocktakes (the seed's live figure). */
  inStockMilli: number;
  unusableMilli?: number;
  voidReason?: string;
};

// One purchase per batch, in batch order (`bt-1..bt-6` are the field-work seed and keep their figures). MA-001..006
// follow MATERIALS_SPEC section 7; MA-007..009 (mock) back the older batches. Bordo bt-2 lost 2 kq in a stocktake
// («nəm çəkib korlanıb»), Parsinka bt-7 and Məftil bt-8 carry the disposals below. The VOID purchase is last: its
// batch `bt-9` was reversed with it and is not in the stock.
const PURCHASES: PurchaseSeed[] = [
  {
    docNo: 'MA-007',
    materialId: 'mat-f1-seedling',
    businessDate: '2026-03-01',
    quantityMilli: 200_000,
    unitPrice: 300,
    kind: 'CAPEX',
    pay: 'CASH',
    inStockMilli: 200_000,
  },
  {
    docNo: 'MA-008',
    materialId: 'mat-f1-bordo',
    businessDate: '2026-08-20',
    quantityMilli: 27_000,
    unitPrice: 350,
    kind: 'EXPENSE',
    pay: 'CASH',
    inStockMilli: 25_000,
  },
  {
    docNo: 'MA-001',
    materialId: 'mat-f1-topaz',
    businessDate: '2026-09-02',
    quantityMilli: 2_500,
    unitPrice: 4_800,
    kind: 'EXPENSE',
    pay: 'CASH',
    inStockMilli: 2_500,
  },
  {
    docNo: 'MA-003',
    materialId: 'mat-f1-urea',
    businessDate: '2026-09-10',
    quantityMilli: 50_000,
    unitPrice: null,
    kind: 'EXPENSE',
    pay: 'RETRO',
    inStockMilli: 50_000,
  },
  {
    docNo: 'MA-002',
    materialId: 'mat-f1-topaz',
    businessDate: '2026-10-05',
    quantityMilli: 5_000,
    unitPrice: 5_200,
    kind: 'EXPENSE',
    pay: 'CREDIT',
    partyId: 'pty-s-01',
    dueDate: '2026-11-15',
    inStockMilli: 5_000,
  },
  {
    docNo: 'MA-009',
    materialId: 'mat-f2-topaz',
    businessDate: '2026-09-15',
    quantityMilli: 1_000,
    unitPrice: 5_000,
    kind: 'EXPENSE',
    pay: 'CASH',
    inStockMilli: 1_000,
  },
  {
    docNo: 'MA-004',
    materialId: 'mat-f1-post',
    businessDate: '2026-04-10',
    quantityMilli: 1_500_000,
    unitPrice: null,
    kind: 'CAPEX',
    pay: 'RETRO',
    inStockMilli: 1_465_000,
    unusableMilli: 35_000,
  },
  {
    docNo: 'MA-005',
    materialId: 'mat-f2-wire',
    businessDate: '2026-04-18',
    quantityMilli: 3_200_000,
    unitPrice: 85,
    kind: 'CAPEX',
    pay: 'RETRO',
    inStockMilli: 3_120_000,
    unusableMilli: 80_000,
  },
  {
    docNo: 'MA-006',
    materialId: 'mat-f1-urea',
    businessDate: '2026-10-12',
    quantityMilli: 20_000,
    unitPrice: 120,
    kind: 'EXPENSE',
    pay: 'CASH',
    inStockMilli: 0,
    voidReason: 'səhv miqdar yazılıb',
  },
];

/** Line value in qepik: `(quantityMilli × price + 500) / 1000`, half up, as the SQL does (PMt:36). */
export const lineValue = (quantityMilli: number, price: number) =>
  Math.floor((quantityMilli * price + 500) / 1000);

// The category is not stored on the batch: the batches read adds it from the material (AN-79). The store keeps its own
// shape (D-h1); `GET /v1/materials/batches` maps it to `BatchResponseDTO` (BW8h1).
export type BatchRow = Omit<StockBatch, 'category' | 'unpriced'> & {
  farmId: string;
  unpriced: boolean;
  /** The price as received; `effectivePrice` is the one in force, a late price included. */
  unitPrice: number | null;
  effectivePrice: number | null;
  /** The source document (`MA-`, `TR-`), else the record's own text (a stocktake id, the store or field place). */
  docNo: string;
  /** `IMPORT` is the backend's OPENING; `TRANSFER` (BR-57) and `FIELD` (BR-41) are the mock's pending sources. */
  source: 'PURCHASE' | 'STOCKTAKE' | 'TRANSFER' | 'FIELD' | 'IMPORT';
  unusableMilli: number;
  /** AN-88: the work entry that spent this unpriced batch in a locked period. */
  lockedBy?: { docNo: string; date: string } | null;
  /** (mock) The closed seasons whose work rows used this unpriced batch: a late price asks `lateReason` (R-07f). */
  closedSeasonIds?: string[];
  /** (mock) An imported opening batch's quantity as written, its re-import key (prototype `qty0`, P:9482), and note. */
  importedMilli?: number;
  note?: string;
};

/** (mock) A stored disposal line; `GET /v1/stock-disposals` maps it to `DisposalResponseDTO` (BW8h1). */
export type DisposalRecord = {
  id: string;
  farmId: string;
  materialId: string;
  materialName: string;
  unit: string;
  quantityMilli: number;
  reason: string;
  businessDate: string;
  /** FIFO value at batch price or the typed one; null for unpriced stock. */
  value: number | null;
  createdAt: string;
  origin: 'MOVE' | 'WRITE_OFF';
  parcelName: string | null;
  unitPrice: number | null;
};

/** (mock) A material's stock figures, as the SQL view would compute them (PMt:42). */
export type StockFigures = {
  materialId: string;
  materialName: string;
  unit: string;
  category: MaterialCategory;
  inStockMilli: number;
  hasBatches: boolean;
  unusableMilli: number;
  valueInStock: number;
  unpricedBatchCount: number;
  belowMinimum: boolean;
};

/** A seed purchase as the API returns it; `batchId` is the batch it created. */
/**
 * (mock) A stored purchase. The finance mocks read this shape (D-h1, `isRetro`); `POST` / `GET /v1/purchases` answer it
 * as `PurchaseResponseDTO` (`purchaseView`, BW8h2).
 */
export type PurchaseRecord = Omit<
  Purchase,
  'retro' | 'paidByUser' | 'updatedAt' | 'advance' | MoneyKey
> &
  Required<Pick<Purchase, MoneyKey>> & {
    isRetro: boolean;
    /** The store keeps every key: the reader's money rights are the answer's. */
    advance?: Required<NonNullable<Purchase['advance']>> | null;
  };
type MoneyKey = 'unitPrice' | 'amount' | 'payMethod' | 'dueDate' | 'assignedById' | 'paidById';

function toPurchase(seed: PurchaseSeed, batchId: string, farmId: string): PurchaseRecord {
  const { pay } = seed;
  const isRetro = pay === 'RETRO';
  const [assignedById, paidById] = EMPLOYEE_PAIRS[farmId] ?? [null, null];
  return {
    id: `pu-${batchId}`,
    farmId,
    docNo: seed.docNo,
    materialId: seed.materialId,
    batchId,
    businessDate: seed.businessDate,
    quantityMilli: seed.quantityMilli,
    unitPrice: seed.unitPrice,
    amount: seed.unitPrice === null ? null : lineValue(seed.quantityMilli, seed.unitPrice),
    kind: seed.kind,
    isRetro,
    payMethod: pay === 'RETRO' ? null : pay,
    partyId: seed.partyId ?? null,
    dueDate: seed.dueDate ?? null,
    assignedById: isRetro ? null : assignedById,
    paidById: pay === 'CASH' || pay === 'BANK_TRANSFER' ? paidById : null,
    status: seed.voidReason ? 'VOID' : 'CONFIRMED',
    voidedAt: seed.voidReason ? STAMP : null,
    voidReason: seed.voidReason ?? null,
    createdAt: STAMP,
  };
}

const batchIdOf = (index: number) => `bt-${String(index + 1)}`;
const farmOf = (materialId: string) => materialOf(materialId)?.farmId ?? 'f1';

export const seedPurchases = (): PurchaseRecord[] =>
  PURCHASES.map((seed, index) => toPurchase(seed, batchIdOf(index), farmOf(seed.materialId)));

/** The batch a purchase receives (`RECEIPT`); `inStockMilli` is the stock left now. */
export function toBatch(
  purchase: PurchaseRecord,
  inStockMilli: number,
  unusableMilli: number,
): BatchRow {
  const material = materialOf(purchase.materialId);
  const price = purchase.unitPrice ?? null;
  return {
    id: purchase.batchId,
    farmId: purchase.farmId,
    materialId: purchase.materialId,
    materialName: material?.name ?? '',
    unit: material?.unit ?? '',
    receivedOn: purchase.businessDate,
    inStockMilli,
    effectivePrice: price,
    unpriced: price === null,
    isSeedling: material?.isSeedling ?? false,
    docNo: purchase.docNo,
    unitPrice: price,
    source: 'PURCHASE',
    unusableMilli,
  };
}

/** Batches in FIFO order: purchase day, then entry (M-h). A void purchase's batch is gone. */
export function seedStockBatches(): BatchRow[] {
  const purchases = seedPurchases();
  return PURCHASES.flatMap((seed, index) => {
    const purchase = purchases[index];
    if (!purchase || purchase.status === 'VOID') return [];
    const batch = toBatch(purchase, seed.inStockMilli, seed.unusableMilli ?? 0);
    // (mock, BW8h2 H2-16) Parsinka MA-004: a work row of the closed 2025 apple season used it, so its late price
    // needs a reason (R-07f, owner Q547 a).
    return [seed.docNo === 'MA-004' ? { ...batch, closedSeasonIds: ['sz-f1-alma-2025'] } : batch];
  }).concat(SEASON_BATCH, SPENT_BATCH);
}

/**
 * Seed S-1 (S3 F1c): an unpriced counted stock of Sezon Bağı (a stocktake batch, so no purchase, finance record or
 * `MA-` number moves).
 */
const SEASON_BATCH: BatchRow = {
  id: 'bt-f4-1',
  farmId: 'f4',
  materialId: 'mat-f4-urea',
  materialName: 'Karbamid',
  unit: 'kq',
  receivedOn: '2026-09-01',
  inStockMilli: 50_000,
  effectivePrice: null,
  unpriced: true,
  isSeedling: false,
  // (mock) the backend names no document for a stocktake batch (as `stocktakeBatches`).
  docNo: 'st-f4-1',
  unitPrice: null,
  source: 'STOCKTAKE',
  unusableMilli: 0,
};

/**
 * (mock, S3 LF5) Şamaxı «Anker» counted in and then all used: a material at 0 that has had a batch, so «Anbarda» lists
 * it with «Sayım» (owner Q399 a, the owner data's «QA-Boru · Sayım · 0 metr»). A priced stocktake batch: no purchase,
 * finance record, `MA-` number or bulk-price row moves.
 */
const SPENT_BATCH: BatchRow = {
  id: 'bt-f2-anchor',
  farmId: 'f2',
  materialId: 'mat-f2-anchor',
  materialName: 'Anker',
  unit: 'ədəd',
  receivedOn: '2026-09-15',
  inStockMilli: 0,
  effectivePrice: 300,
  unpriced: false,
  isSeedling: false,
  docNo: 'st-f2-1',
  unitPrice: 300,
  source: 'STOCKTAKE',
  unusableMilli: 0,
};

/** Disposals `IN_STOCK → UNUSABLE` (P:7929-7930); value = FIFO batch price, null for unpriced stock (PMt:44). */
export function seedDisposals(): DisposalRecord[] {
  const rows: [id: string, batchId: string, quantityMilli: number, reason: string, day: string][] =
    [
      ['dsp-1', 'bt-7', 35_000, 'Yolda qırıldı', '2026-04-20'],
      ['dsp-2', 'bt-8', 80_000, 'Korlandı', '2026-06-02'],
    ];
  const batches = seedStockBatches();
  return rows.flatMap(([id, batchId, quantityMilli, reason, businessDate]) => {
    const batch = batches.find((item) => item.id === batchId);
    if (!batch) return [];
    return [
      {
        id,
        farmId: batch.farmId,
        materialId: batch.materialId,
        materialName: batch.materialName,
        unit: batch.unit,
        quantityMilli,
        reason,
        businessDate,
        value:
          batch.effectivePrice === null ? null : lineValue(quantityMilli, batch.effectivePrice),
        createdAt: STAMP,
        origin: 'MOVE' as const,
        parcelName: null,
        unitPrice: batch.effectivePrice,
      },
    ];
  });
}

/** Stock read per catalogue material, like the SQL view (PMt:42): value half up per priced batch. */
export function stockRows(farmId: string, batches: BatchRow[]): StockFigures[] {
  return MATERIALS.filter((material) => material.farmId === farmId).map((material) => {
    const own = batches.filter((batch) => batch.materialId === material.id);
    const live = own.filter((batch) => batch.inStockMilli > 0);
    const inStockMilli = live.reduce((sum, batch) => sum + batch.inStockMilli, 0);
    return {
      materialId: material.id,
      materialName: material.name,
      unit: material.unit,
      category: material.category,
      inStockMilli,
      // A batch ever received, spent ones too (AN-276, owner Q399 a).
      hasBatches: own.length > 0,
      unusableMilli: own.reduce((sum, batch) => sum + batch.unusableMilli, 0),
      valueInStock: live.reduce(
        (sum, batch) =>
          batch.effectivePrice === null
            ? sum
            : sum + lineValue(batch.inStockMilli, batch.effectivePrice),
        0,
      ),
      unpricedBatchCount: live.filter((batch) => batch.effectivePrice === null).length,
      belowMinimum: material.minStockMilli !== undefined && inStockMilli < material.minStockMilli,
    };
  });
}

// (mock) purchase prices of the machinery seed in qepik; the machinery module owns them (C13).
const MACHINE_PRICES: Record<string, number> = {
  'mc-f1-mtz82': 3_800_000,
  'mc-f1-sprayer': 650_000,
  'mc-f2-mtz892': 5_200_000,
};

/**
 * Card and strip figures (AN-78): records are live batches (IN_STOCK) and disposal rows (UNUSABLE). `farmIds` is one
 * farm, or every farm of the user's scope for «Bütün bağlar» (AN-92, `farmId` null).
 */
export function stockSummary(
  farmId: string | null,
  farmIds: readonly string[],
  batches: BatchRow[],
  disposals: DisposalRecord[],
  /** Field records of the farms (material and tree rows, AN-87): all inventar (P:11117). */
  fieldCount = 0,
): StockSummary {
  const live = batches.filter((batch) => farmIds.includes(batch.farmId) && batch.inStockMilli > 0);
  const disposed = disposals.filter((item) => farmIds.includes(item.farmId));
  const value = (rows: BatchRow[]) =>
    rows.reduce(
      (sum, batch) =>
        batch.effectivePrice === null
          ? sum
          : sum + lineValue(batch.inStockMilli, batch.effectivePrice),
      0,
    );
  const categoryOf = (materialId: string) => materialOf(materialId)?.category;
  const categories: MaterialCategory[] = ['INVENTORY', 'AGROCHEMICAL', 'SEEDLING'];
  const machines = MACHINES.filter(
    (machine) => farmIds.includes(machine.farmId) && machine.deletedAt === null,
  );
  return {
    farmId,
    states: { IN_FIELD: fieldCount, IN_STOCK: live.length, UNUSABLE: disposed.length },
    categories: categories.map((category) => {
      const rows = live.filter((batch) => categoryOf(batch.materialId) === category);
      const gone = disposed.filter((item) => categoryOf(item.materialId) === category);
      const field = category === 'INVENTORY' ? fieldCount : 0;
      return {
        category,
        count: rows.length + gone.length + field,
        valueInStock: value(rows),
        states: { IN_FIELD: field, IN_STOCK: rows.length, UNUSABLE: gone.length },
      };
    }),
    machines: (['SELF_PROPELLED', 'IMPLEMENT'] as const).map((machineClass) => {
      const own = machines.filter((machine) => machine.class === machineClass);
      return {
        class: machineClass,
        count: own.length,
        purchaseTotal: own.reduce((sum, machine) => sum + (MACHINE_PRICES[machine.id] ?? 0), 0),
      };
    }),
    valueInStock: value(live),
    pricedBatchCount: live.filter((batch) => batch.effectivePrice !== null).length,
    unpricedBatchCount: live.filter((batch) => batch.effectivePrice === null).length,
  };
}

/**
 * Transfer split (R-34): FIFO over the live batches of the material, each share at its batch price; value and debt are
 * the priced shares only (AN-86). `insufficient` when the quantity is more than the live stock.
 */
export function transferSplit(materialId: string, quantityMilli: number, batches: BatchRow[]) {
  const live = batches.filter((batch) => batch.materialId === materialId && batch.inStockMilli > 0);
  const availableMilli = live.reduce((sum, batch) => sum + batch.inStockMilli, 0);
  let rest = Math.min(quantityMilli, availableMilli);
  const lines = live.flatMap((batch) => {
    const take = Math.min(rest, batch.inStockMilli);
    if (take <= 0) return [];
    rest -= take;
    const price = batch.effectivePrice;
    return [
      {
        batchId: batch.id,
        docNo: batch.docNo,
        unitPrice: price,
        quantityMilli: take,
        value: price === null ? null : lineValue(take, price),
      },
    ];
  });
  const value = lines.reduce((sum, line) => sum + (line.value ?? 0), 0);
  return {
    availableMilli,
    insufficient: quantityMilli > availableMilli,
    lines,
    value,
    unpricedMilli: lines
      .filter((line) => line.unitPrice === null)
      .reduce((sum, line) => sum + line.quantityMilli, 0),
    debt: value > 0 ? value : null,
  };
}

type Line = { materialId: string; batchId: string; quantityMilli: number };
type Batch = ReturnType<typeof seedStockBatches>[number];

/**
 * Lines per batch: a given `batchId` takes from that batch, else FIFO over the material's batches (PF F-i). Returns
 * the takes, or the batches the lines together overdraw.
 */
export function allocate(
  lines: { materialId: string; batchId?: string | undefined; quantityMilli: number }[],
  batches: Batch[],
) {
  const left = new Map(batches.map((batch) => [batch.id, batch.inStockMilli]));
  const requested = new Map<string, number>();
  const takes: Line[] = [];
  for (const line of lines) {
    const pool = line.batchId
      ? batches.filter((batch) => batch.id === line.batchId)
      : batches.filter((batch) => batch.materialId === line.materialId);
    let rest = line.quantityMilli;
    for (const batch of pool) {
      const take = line.batchId ? rest : Math.min(rest, left.get(batch.id) ?? 0);
      if (take <= 0) continue;
      left.set(batch.id, (left.get(batch.id) ?? 0) - take);
      requested.set(batch.id, (requested.get(batch.id) ?? 0) + take);
      takes.push({ materialId: line.materialId, batchId: batch.id, quantityMilli: take });
      rest -= take;
      if (rest === 0) break;
    }
    // FIFO ran out: the rest lands on the newest batch so the shortage shows.
    const last = pool.at(-1);
    if (rest > 0 && last) requested.set(last.id, (requested.get(last.id) ?? 0) + rest);
  }
  const stockShort = batches
    .filter((batch) => (requested.get(batch.id) ?? 0) > batch.inStockMilli)
    .map((batch) => ({
      materialId: batch.materialId,
      batchId: batch.id,
      requestedMilli: requested.get(batch.id) ?? 0,
      availableMilli: batch.inStockMilli,
    }));
  return { takes, stockShort };
}

const PER_100L: readonly DoseUnit[] = ['ML_PER_100L', 'G_PER_100L'];
const UNIT_OF_HA_NORM: Partial<Record<DoseUnit, string>> = { L_PER_HA: 'L', KG_PER_HA: 'kq' };
const pctOff = (actual: number, norm: number) => Math.round(((actual - norm) * 100) / norm);

/** Dose check of the material lines (R-36, PF F-k); `areaM2` is the line's rows or the whole parcel. */
export function doseCheck(
  lines: Line[],
  options: {
    solutionMilli: number;
    tankCount: number;
    areaM2: number;
    areaScope: 'ROWS' | 'PARCEL';
    /** The orchard whose «Doza kənarlaşma həddi» applies (R-36, AN-272). */
    farmId: string;
  },
) {
  const { solutionMilli, tankCount, areaM2, areaScope, farmId } = options;
  const thresholdPct = settingOf(farmId, 'dosePct');
  const rows = lines.map((line): DoseRow => {
    const material = materialOf(line.materialId);
    const base: DoseRow = {
      materialId: line.materialId,
      batchId: line.batchId,
      check: 'NO_NORM',
      doseUnit: material?.dose?.unit ?? null,
      normMilli: material?.dose?.normMilli ?? null,
      actualMilli: null,
      deviationPct: null,
      areaHaMilli: null,
      areaScope: null,
      neededMilli: null,
      usedMilli: line.quantityMilli,
      perTankMilli: tankCount > 0 ? Math.round(line.quantityMilli / tankCount) : null,
    };
    const isVolume = material?.unit === 'L' || material?.unit === 'kq';
    // More product than water is physically impossible, with or without a norm.
    if (solutionMilli > 0 && isVolume && line.quantityMilli > solutionMilli) {
      return { ...base, check: 'OVER_SOLUTION' };
    }
    const dose = material?.dose;
    if (!dose) return base;
    if (PER_100L.includes(dose.unit)) {
      if (!isVolume) return { ...base, check: 'UNIT_MISMATCH' };
      if (solutionMilli <= 0) return { ...base, check: 'NEEDS_SOLUTION' };
      // ml (or g) per 100 L, × 1000.
      const actualMilli = Math.round((line.quantityMilli * 100_000_000) / solutionMilli);
      const deviationPct = pctOff(actualMilli, dose.normMilli);
      return {
        ...base,
        check: Math.abs(deviationPct) > thresholdPct ? 'DEVIATION' : 'OK',
        actualMilli,
        deviationPct,
      };
    }
    if (UNIT_OF_HA_NORM[dose.unit] !== material.unit) return { ...base, check: 'UNIT_MISMATCH' };
    if (areaM2 <= 0) return { ...base, check: 'NO_AREA' };
    const actualMilli = Math.round((line.quantityMilli * 10_000) / areaM2);
    const deviationPct = pctOff(actualMilli, dose.normMilli);
    return {
      ...base,
      check: Math.abs(deviationPct) > thresholdPct ? 'DEVIATION' : 'OK',
      actualMilli,
      deviationPct,
      areaHaMilli: Math.round(areaM2 / 10),
      areaScope,
      neededMilli: Math.round((dose.normMilli * areaM2) / 10_000),
    };
  });
  return {
    thresholdPct,
    deviation: rows.some((row) => row.check === 'DEVIATION' || row.check === 'OVER_SOLUTION'),
    rows,
  };
}
