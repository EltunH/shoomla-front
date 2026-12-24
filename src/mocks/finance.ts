import type { ManualWriteOffCategory, ShipmentFigures } from '@/features/finance';
import { FARMS, SEEDED_FARM_IDS, STAMP } from './fixtures';
import { materialOf, seedPurchases, type PurchaseRecord } from './materials';
import { isDepositTaken, type TaraMove } from './tara';

// Finance seed and the backend's derived kassa (PLAN-finance FN-c `farm_cash_balances`; FINANCE_SPEC section 7),
// reproduced for the mock only. App code renders the API figures. Ids and amounts are (inferred) mock data.

/** SYSTEM: written by the backend only (a lot purchase, the monthly salary), never in a picker or the registry tab. */
type CategoryKind = 'EXPENSE' | 'CAPEX' | 'INCOME' | 'CHANNEL' | 'SYSTEM';

/**
 * A finance category of one orchard (registry «Maliyyə kateqoriyaları», AN-239): a base row carries its `systemKey`;
 * `statusLocked` = a system-protected row the switch never turns off (Q262 a, vault 3.10-registry.md:33).
 */
export type FinanceCategoryRecord = {
  id: string;
  farmId: string;
  name: string;
  kind: CategoryKind;
  systemKey: string | null;
  statusLocked: boolean;
  active: boolean;
  /** A registry write's stamp (BW8b3); a seed row has none (the registry answers its `updatedAt`). */
  createdAt?: string;
  updatedAt: string;
};

/**
 * Base rows per orchard, `fc-{farm}-{key}`: the 16 of the prototype in its order (P:7130-7134; owner Q270 a, planned),
 * then Yanacaq (the fuel flow writes it, Q270 a), the channels (hidden since 12.A, Q263 a) and the system rows. «Aylıq
 * maaş» stays as a system row (vault 3.10-registry.md:33 lists the monthly salary category as system-protected; Q281).
 */
const CATEGORY_SEED: [key: string, name: string, kind: CategoryKind, locked?: true][] = [
  ['crop-sales', 'Məhsul satışı', 'INCOME'],
  ['services', 'Xidmət', 'INCOME'],
  ['operations', 'Əməliyyat', 'EXPENSE'],
  ['utilities', 'Kommunal', 'EXPENSE'],
  ['labour', 'Əmək', 'EXPENSE', true],
  ['repairs', 'Təmir', 'EXPENSE'],
  ['transport', 'Nəqliyyat', 'EXPENSE'],
  ['packaging', 'Qablaşdırma', 'EXPENSE'],
  ['logistics', 'Logistika', 'EXPENSE'],
  ['material-purchase', 'Material alışı', 'EXPENSE'],
  ['well-water', 'Quyu / su infrastrukturu', 'CAPEX'],
  ['earthworks', 'Torpaq işləri (hamarlama, yol)', 'CAPEX'],
  ['trellis-install', 'Trellis quraşdırma — podratçı', 'CAPEX'],
  ['orchard-planting-labour', 'Bağ salınma işçiliyi — podratçı', 'CAPEX', true],
  ['machinery', 'Texnika (traktor, çiləyici…)', 'CAPEX'],
  ['buildings', 'Tikili (anbar, hasar…)', 'CAPEX'],
  ['fuel', 'Yanacaq', 'EXPENSE'],
  ['season', 'Mövsüm', 'CHANNEL'],
  ['off-season', 'Mövsümdənkənar', 'CHANNEL'],
  ['export', 'İxrac', 'CHANNEL'],
  ['monthly-salary', 'Aylıq maaş', 'SYSTEM', true],
  ['trade-goods', 'Alınmış məhsul (ticarət malı)', 'SYSTEM', true],
];

/** User rows like the owner data (Quba: QA-Sığorta, dwawd, a hidden channel); Şamaxı: one switched off. */
const USER_CATEGORY_SEED: [
  id: string,
  farmId: string,
  name: string,
  kind: CategoryKind,
  active: boolean,
][] = [
  ['fc-f1-u-qa-sigorta', 'f1', 'QA-Sığorta', 'EXPENSE', true],
  ['fc-f1-u-dwawd', 'f1', 'dwawd', 'INCOME', true],
  ['fc-f1-u-qa-kanal', 'f1', 'QA-Yerli Kanal', 'CHANNEL', true],
  ['fc-f2-u-qa-sigorta', 'f2', 'QA-S Sığorta', 'EXPENSE', false],
];

const seedFinanceCategories = (): FinanceCategoryRecord[] => [
  ...SEEDED_FARM_IDS.flatMap((farmId) =>
    CATEGORY_SEED.map(([key, name, kind, locked]) => ({
      id: `fc-${farmId}-${key}`,
      farmId,
      name,
      kind,
      systemKey: key.toUpperCase().replaceAll('-', '_'),
      statusLocked: locked === true,
      active: true,
      updatedAt: STAMP,
    })),
  ),
  ...USER_CATEGORY_SEED.map(([id, farmId, name, kind, active]) => ({
    id,
    farmId,
    name,
    kind,
    systemKey: null,
    statusLocked: false,
    active,
    updatedAt: STAMP,
  })),
];

export const FINANCE_CATEGORIES: FinanceCategoryRecord[] = seedFinanceCategories();

/** Back to the seed (mock reset): the same array, as the handlers hold it. */
export function resetFinanceCategories() {
  FINANCE_CATEGORIES.splice(0, FINANCE_CATEGORIES.length, ...seedFinanceCategories());
}

/** A manual Ziyan record (P:13675-13690); MATERIAL moved stock to unusable (FIFO), MACHINERY names a machine. */
export type ManualWriteOff = {
  id: string;
  farmId: string;
  businessDate: string;
  category: ManualWriteOffCategory;
  parcelId: string | null;
  description: string;
  quantityMilli: number | null;
  unit: string | null;
  value: number | null;
  reason: string | null;
  materialId: string | null;
  /** A loss from a kvartal's field material, by name (AN-87). */
  fieldMaterial?: string | null;
  /** A material row written by hand (an orphan field loss): the journal shows it as a manual record. */
  isManual?: boolean;
  machineId: string | null;
  /** The unit of a record by hand by id (openapi `unitId`, BW8j8); older rows keep only the text. */
  unitId?: string | null;
  /**
   * A tara move's row (Anbar › Tara): its journal source and type (openapi `TARA_LOSS`, `TARA_COUNT`); a lot's closing
   * remainder `LOT_REMAINDER` (pending BR-59, FF-g-5).
   */
  source?: 'TARA_LOSS' | 'TARA_COUNT' | 'LOT_REMAINDER';
  taraTypeId?: string;
  /** The lot whose closing wrote this remainder row (R-42, P:12278); its reopening removes it. */
  lotId?: string;
  createdByName: string | null;
  createdAt: string;
};

export type CashOperation = {
  id: string;
  farmId: string;
  docNo: string;
  op: 'OPENING' | 'CASH_IN' | 'CASH_OUT' | 'OWNER_WITHDRAWAL' | 'TRANSFER' | 'COUNT';
  /** TRANSFER: the receiving farm. */
  counterFarmId: string | null;
  /** TRANSFER: the receiving farm owes the sender (Q51 a, AN-102; inter-farm debts are read in 17o). */
  debt: boolean;
  /** CASH_IN / CASH_OUT: who the money comes from / goes to, free text like the prototype (AN-119; the seed's). */
  counterparty: string | null;
  /** CASH_IN / CASH_OUT: the live party named (openapi `partyId`, owner Q553 a; BW8j1). */
  partyId?: string | null;
  /** COUNT (AN-101): the signed difference, counted − system; every other op a positive amount. */
  amount: number;
  /** COUNT: the cash the person counted; null for every other op. */
  countedAmount?: number | null;
  businessDate: string;
  note: string | null;
  /** R-26 persons: who ordered it, who handed over / received the cash (S9:91). */
  assignedById: string | null;
  executedById: string | null;
  status: 'CONFIRMED' | 'VOID';
  voidReason: string | null;
  createdAt: string;
};

export type ExpenseLine = {
  /** Null on a group line (AN-170). */
  parcelId: string | null;
  /** A split-line group: `ALL` or a product id (AN-170); absent / null = one kvartal. */
  objectGroup?: string | null;
  varietyId: string | null;
  rowRanges: string | null;
  amount: number;
};

export type FinanceEvent = {
  id: string;
  farmId: string;
  docNo: string;
  kind: 'EXPENSE' | 'CAPEX' | 'INCOME';
  categoryId: string;
  partyId: string | null;
  amount: number;
  payment: 'PAID' | 'OWED' | 'RETRO';
  businessDate: string;
  machineId: string | null;
  /** Kvartal split (PFn:78); null = farm-level («Ümumi bağ xərci»). */
  lines: ExpenseLine[] | null;
  note: string | null;
  /** R-07f: why a record lands in a closed season (S8:210). */
  lateReason: string | null;
  /** «Obyekt» of a Sərmayə over a group of kvartals: `ALL`, or a product id (AN-120). */
  objectGroup: string | null;
  /** Sale fields (INCOME, PSl:25): product text, weight in grams; nisyə due date (R-28). */
  product: string | null;
  quantityGram: number | null;
  dueDate: string | null;
  /** «İxrac» (R-44, AN-98); the rest is «Yerli». */
  isExport: boolean;
  /** Sale extras the form sends (AN-98, AN-112). */
  dest: { country: string; market: string | null } | null;
  phiReason: string | null;
  shipReminderDays: number | null;
  /** Sales this expense is a shipment cost of (`gsLinks`, P:12306, AN-112): out of the cost price, on the shipments. */
  shipmentIds: string[] | null;
  /** Storage lots this expense is a lot cost of (`lotLinks`, P:12120, AN-111): exclusive with `shipmentIds` (R-41a). */
  lotIds: string[] | null;
  /** A sale taken from storage lots (`lotTake`, R-43, AN-111): per lot the sort and its kg. */
  lotTake?: { lotId: string; varietyName: string; quantityGram: number }[] | null;
  /** The lot a purchase of trade goods bought (`lotBuy`, P:12213): stock, out of the cost price. */
  purchaseLotId: string | null;
  /** R-26: who ordered it; who paid it (PAID only). */
  assignedById: string | null;
  paidById: string | null;
  status: 'CONFIRMED' | 'VOID';
  voidReason: string | null;
  createdAt: string;
  /** The stamp a write moves (openapi `updatedAt`; the party write's 409 check, BR-98); none = `createdAt`. */
  updatedAt?: string;
  /** Who wrote it (the sale detail «Yaradan», P:12787); the seed is the Sahib's. */
  createdById?: string | null;
};

/**
 * Saxlama lotu `LT-` (N8, R-40..R-45, AN-111): a batch kept without a sale - own harvest or a purchase (trade goods),
 * in our place or at another party's. Names (inferred).
 */
export type StorageLot = {
  id: string;
  docNo: string;
  farmId: string;
  businessDate: string;
  /** Product name, e.g. «Alma». */
  product: string;
  /** One per variety; a purchase line carries its price in qəpik per kq. */
  lines: { varietyName: string; quantityGram: number; unitPrice: number | null }[];
  isPurchase: boolean;
  location: { kind: 'OWN' } | { kind: 'EXTERNAL'; partyName: string };
  /** Days before the amber age warning (default 90, P:12142). */
  warnDays: number;
  note: string | null;
  /** Why the lot is over the free remainder (QS-054, P:12211). */
  overReason: string | null;
  createdByName: string | null;
  createdAt: string;
  /** VOID: a bought lot whose purchase was voided; in no list. */
  status: 'OPEN' | 'CLOSED' | 'VOID';
  closed: { closedAt: string; closedByName: string | null } | null;
  reopened: { at: string; byName: string | null; reason: string }[];
  /** The purchase record of a bought lot (`buyFin`, P:12214). */
  purchaseEventId: string | null;
};

/** Two own-harvest lots of Quba Bağı: one fresh, one past its warning days (the prototype seed has none). */
export const seedStorageLots = (): StorageLot[] => [
  {
    id: 'lot-001',
    docNo: 'LT-001',
    farmId: 'f1',
    businessDate: '2026-07-20',
    product: 'Alma',
    lines: [{ varietyName: 'Golden', quantityGram: 300_000, unitPrice: null }],
    isPurchase: false,
    location: { kind: 'EXTERNAL', partyName: 'Quba Soyuducu MMC' },
    warnDays: 90,
    note: null,
    overReason: null,
    createdByName: 'Elçin Şəfa',
    createdAt: '2026-07-20T10:00:00.000Z',
    status: 'OPEN',
    closed: null,
    reopened: [],
    purchaseEventId: null,
  },
  {
    id: 'lot-002',
    docNo: 'LT-002',
    farmId: 'f1',
    businessDate: '2026-10-05',
    product: 'Alma',
    // From 1 000 kq a lot shows tons (S3 FC4, owner OQ-15): 1,5 t.
    lines: [{ varietyName: 'Golden', quantityGram: 1_500_000, unitPrice: null }],
    isPurchase: false,
    location: { kind: 'OWN' },
    warnDays: 90,
    note: 'Soyuq anbar, 2-ci kamera',
    overReason: null,
    createdByName: 'Elçin Şəfa',
    createdAt: '2026-10-05T09:30:00.000Z',
    status: 'OPEN',
    closed: null,
    reopened: [],
    purchaseEventId: null,
  },
];

/** A closed load: its card figures frozen at the closing (P:16031, AN-112). */
export type ShipmentClosure = {
  /** ISO instant of the closing. */
  closedAt: string;
  /** The closer (`ShipmentCardResponseDTO.closedBy`); a test seed may leave it out. */
  closedById?: string | null;
  closedByName: string | null;
  figures: ShipmentFigures;
};

/**
 * Payment receipt `ÖD-` (AC-4..AC-9a, 3.09 S9:174): one receipt with `targets[]` (owner §24 Q2 a). `partyId` is a
 * registry party, or a worker category for wage debts (`/payments/wages`, W2). Names beyond `direction` / `targets`
 * are (inferred).
 */
export type Payment = {
  id: string;
  farmId: string;
  docNo: string;
  partyId: string;
  partyKind: 'PARTY' | 'WAGE';
  direction: 'IN' | 'OUT';
  amount: number;
  businessDate: string;
  /** Open item ids the payment closes first; what is left goes oldest first (R-24 FIFO), the rest is an advance. */
  targets: string[];
  assignedById: string | null;
  executedById: string | null;
  note: string | null;
  status: 'CONFIRMED' | 'VOID';
  voidReason: string | null;
  createdAt: string;
};

type CashOpSeed = Pick<CashOperation, 'farmId' | 'op' | 'amount' | 'businessDate'> &
  Partial<CashOperation>;

/** `KS-` numbers run over the whole seed in order, openings first (one series per organisation, U:136-152). */
const cashOp = (seed: CashOpSeed, sequence: number): CashOperation => ({
  id: `ks-${String(sequence).padStart(3, '0')}`,
  docNo: `KS-${String(sequence).padStart(3, '0')}`,
  counterFarmId: null,
  debt: false,
  counterparty: null,
  note: null,
  assignedById: null,
  executedById: null,
  status: 'CONFIRMED',
  voidReason: null,
  createdAt: STAMP,
  ...seed,
});

export const event = (
  seed: Pick<FinanceEvent, 'farmId' | 'docNo' | 'kind' | 'categoryId' | 'amount' | 'payment'> &
    Partial<FinanceEvent>,
): FinanceEvent => ({
  id: `ev-${seed.docNo.toLowerCase()}`,
  partyId: null,
  businessDate: '2026-09-15',
  machineId: null,
  lines: null,
  note: null,
  lateReason: null,
  objectGroup: null,
  product: null,
  quantityGram: null,
  dueDate: null,
  isExport: false,
  dest: null,
  phiReason: null,
  shipReminderDays: null,
  shipmentIds: null,
  lotIds: null,
  purchaseLotId: null,
  assignedById: null,
  paidById: null,
  status: 'CONFIRMED',
  voidReason: null,
  createdAt: STAMP,
  createdById: 'u-owner',
  ...seed,
});

/** Cash operations after the openings (MS §7 «Cash ops»). */
const CASH_OPERATIONS: CashOpSeed[] = [
  {
    farmId: 'f2',
    op: 'CASH_IN',
    amount: 200_000,
    businessDate: '2026-03-02',
    note: 'Sahibkar qoyuluşu',
    executedById: 'emp-f2-1',
  },
  {
    farmId: 'f1',
    op: 'TRANSFER',
    counterFarmId: 'f2',
    debt: true,
    amount: 100_000,
    businessDate: '2026-04-10',
    assignedById: 'emp-f1-1',
    executedById: 'emp-f1-2',
  },
  {
    farmId: 'f1',
    op: 'OWNER_WITHDRAWAL',
    amount: 50_000,
    businessDate: '2026-06-30',
  },
  {
    farmId: 'f1',
    op: 'CASH_OUT',
    amount: 20_000,
    businessDate: '2026-07-15',
    note: 'bank kreditinin faizi',
  },
  {
    farmId: 'f1',
    op: 'CASH_IN',
    amount: 30_000,
    businessDate: '2026-08-01',
    status: 'VOID',
    voidReason: 'səhv məbləğ',
  },
];

/** Manual Məsrəf / Sərmayə events (MS §7 «Events»); auto rows of purchases and field work are derived. */
export const seedFinanceEvents = (): FinanceEvent[] => [
  event({
    farmId: 'f1',
    docNo: 'MS-001',
    kind: 'EXPENSE',
    categoryId: 'fc-f1-utilities',
    amount: 45_000,
    payment: 'PAID',
    assignedById: 'emp-f1-1',
    paidById: 'emp-f1-2',
    note: 'Elektrik — sentyabr',
  }),
  event({
    farmId: 'f1',
    docNo: 'MS-002',
    kind: 'EXPENSE',
    categoryId: 'fc-f1-packaging',
    amount: 120_000,
    payment: 'OWED',
    partyId: 'pty-s-03',
    // A hand-written packaging expense (cartons, labels): tara leaves with a sale without one (owner Q453 b).
    note: 'Karton qutu və etiketlər — avqust',
  }),
  event({
    farmId: 'f1',
    docNo: 'MS-003',
    kind: 'EXPENSE',
    categoryId: 'fc-f1-repairs',
    amount: 30_000,
    payment: 'PAID',
    machineId: 'mc-f1-mtz82',
  }),
  event({
    farmId: 'f1',
    docNo: 'MS-004',
    kind: 'EXPENSE',
    categoryId: 'fc-f1-operations',
    amount: 60_000,
    payment: 'OWED',
    partyId: 'pty-s-02',
  }),
  event({
    farmId: 'f1',
    docNo: 'MS-005',
    kind: 'EXPENSE',
    categoryId: 'fc-f1-utilities',
    amount: 15_000,
    payment: 'RETRO',
    businessDate: '2026-03-10',
  }),
  event({
    farmId: 'f1',
    docNo: 'MS-006',
    kind: 'EXPENSE',
    categoryId: 'fc-f1-operations',
    amount: 25_000,
    payment: 'PAID',
    status: 'VOID',
    voidReason: 'səhv kateqoriya',
  }),
  event({
    farmId: 'f1',
    docNo: 'SR-001',
    kind: 'CAPEX',
    categoryId: 'fc-f1-well-water',
    amount: 350_000,
    payment: 'PAID',
  }),
  event({
    farmId: 'f2',
    docNo: 'SR-002',
    kind: 'CAPEX',
    categoryId: 'fc-f2-trellis-install',
    amount: 180_000,
    // PAID: the seed has no supplier on f2, and an owed event needs a party of its own farm (3.10.5-fk).
    payment: 'PAID',
  }),
  // Income without a product (AN-97): out of the sales table and the cost price.
  event({
    farmId: 'f1',
    docNo: 'GS-006',
    kind: 'INCOME',
    categoryId: 'fc-f1-services',
    amount: 18_000,
    payment: 'PAID',
    partyId: 'pty-c-01',
    businessDate: '2026-07-20',
    paidById: 'emp-f1-1',
    note: 'Traktor xidməti',
  }),
  // Harvest sales `GS-` (MS §7 «Sales»).
  event({
    farmId: 'f1',
    docNo: 'GS-001',
    kind: 'INCOME',
    categoryId: 'fc-f1-crop-sales',
    amount: 96_000,
    payment: 'PAID',
    partyId: 'pty-c-01',
    product: 'Alma — Golden',
    quantityGram: 1_200_000,
    businessDate: '2026-09-20',
    paidById: 'emp-f1-1',
  }),
  event({
    farmId: 'f1',
    docNo: 'GS-002',
    kind: 'INCOME',
    categoryId: 'fc-f1-crop-sales',
    amount: 150_000,
    payment: 'OWED',
    partyId: 'pty-c-02',
    product: 'Alma — Golden',
    quantityGram: 2_000_000,
    businessDate: '2026-09-25',
    dueDate: '2026-11-20',
  }),
  event({
    farmId: 'f2',
    docNo: 'GS-003',
    kind: 'INCOME',
    categoryId: 'fc-f2-crop-sales',
    amount: 300_000,
    payment: 'OWED',
    partyId: 'pty-c-04',
    // Mədrəsə is a grape sort of f2 (plantings seed); «Alma — Mədrəsə» put an apple on an orchard with no apple (S2 gate R2-1).
    product: 'Üzüm — Mədrəsə',
    quantityGram: 5_000_000,
    businessDate: '2026-09-28',
    dueDate: '2026-10-15',
    isExport: true,
  }),
  event({
    farmId: 'f1',
    docNo: 'GS-004',
    kind: 'INCOME',
    categoryId: 'fc-f1-crop-sales',
    amount: 21_000,
    payment: 'RETRO',
    product: 'Armud',
    quantityGram: 300_000,
    businessDate: '2026-08-10',
  }),
  event({
    farmId: 'f1',
    docNo: 'GS-005',
    kind: 'INCOME',
    categoryId: 'fc-f1-crop-sales',
    amount: 40_000,
    payment: 'OWED',
    partyId: 'pty-c-01',
    product: 'Alma — Golden',
    quantityGram: 500_000,
    businessDate: '2026-10-02',
    status: 'VOID',
    voidReason: 'səhv müştəri',
  }),
  // A 2025 Golden cost of the closed Alma season (its archive Maya view, S3 B7); RETRO, so no kassa move.
  event({
    farmId: 'f1',
    docNo: 'MS-008',
    kind: 'EXPENSE',
    categoryId: 'fc-f1-operations',
    amount: 60_000,
    payment: 'RETRO',
    businessDate: '2025-08-15',
    lines: [{ parcelId: 'f1k1', varietyId: 'var-f1-golden', rowRanges: null, amount: 60_000 }],
  }),
  // A shipment cost over two loads (P:12309: shared by weight), out of the cost price (N5).
  event({
    farmId: 'f1',
    docNo: 'MS-007',
    kind: 'EXPENSE',
    categoryId: 'fc-f1-logistics',
    amount: 32_000,
    payment: 'RETRO',
    businessDate: '2026-09-26',
    note: 'Göndərmə xərci — GS-001 + GS-002',
    shipmentIds: ['ev-gs-001', 'ev-gs-002'],
  }),
];

/** Kassa balances the seed lands on; materials and field-work tests count on them (MS §7). */
const TARGET_BALANCES: Record<string, number> = { f1: 1_250_000, f2: 300_000 };

type Ledger = {
  operations: CashOperation[];
  events: FinanceEvent[];
  purchases: PurchaseRecord[];
  payments: Payment[];
  /** Tara receipts whose deposit the kassa booked (BR-50, owner Q460 a). */
  taraMoves?: readonly TaraMove[];
};

/** One signed kassa movement on its business day. */
type Movement = { day: string; amount: number };

/** Signed kassa movements of one farm, like the view: void, retro and unpaid records do not move cash (FN-c). */
function movements(
  farmId: string,
  { operations, events, purchases, payments, taraMoves = [] }: Ledger,
): Movement[] {
  const live = <T extends { status: string }>(rows: T[]) =>
    rows.filter((row) => row.status !== 'VOID');
  return [
    ...live(operations).flatMap((op) => {
      const move = (amount: number) => ({ day: op.businessDate, amount });
      if (op.op === 'TRANSFER') {
        return [
          ...(op.farmId === farmId ? [move(-op.amount)] : []),
          ...(op.counterFarmId === farmId ? [move(op.amount)] : []),
        ];
      }
      if (op.farmId !== farmId) return [];
      // A count moves the kassa by its signed difference (R-60, AN-101).
      if (op.op === 'COUNT') return [move(op.amount)];
      return [move(op.op === 'OPENING' || op.op === 'CASH_IN' ? op.amount : -op.amount)];
    }),
    ...live(events)
      .filter((item) => item.farmId === farmId && item.payment === 'PAID')
      .map((item) => ({
        day: item.businessDate,
        amount: item.kind === 'INCOME' ? item.amount : -item.amount,
      })),
    // Purchase auto rows (FN-6): «Nağd» and «Köçürmə» leave the kassa; credit and «Köhnə qeyd» do not.
    ...live(purchases)
      .filter(
        (item) =>
          item.farmId === farmId &&
          !item.isRetro &&
          (item.payMethod === 'CASH' || item.payMethod === 'BANK_TRANSFER'),
      )
      .map((item) => ({ day: item.businessDate, amount: -(item.amount ?? 0) })),
    // Payment receipts (AC-4): a collected payment comes in, a paid one goes out.
    ...live(payments)
      .filter((item) => item.farmId === farmId)
      .map((item) => ({
        day: item.businessDate,
        amount: item.direction === 'IN' ? item.amount : -item.amount,
      })),
    // A tara deposit (BR-50): taken from the party in, paid back out; a receipt is never voided.
    ...taraMoves
      .filter((move) => move.depositKassa?.farmId === farmId && move.depozit)
      .map((move) => ({
        day: move.date,
        amount: (isDepositTaken(move.kind) ? 1 : -1) * (move.depozit ?? 0),
      })),
  ];
}

const sumOf = (moves: Movement[]) => moves.reduce((sum, move) => sum + move.amount, 0);

/** Farm kassa now: a sum of its movements, never stored (FN-c, K-07). Field-work wages join with 17g. */
export const cashBalance = (farmId: string, ledger: Ledger) => sumOf(movements(farmId, ledger));

/**
 * OQ2 §49 Z-06 (BE `cash-balance.service.ts:29-57`, `farm_cash_shortfalls`): `amount` taken out of the farm's kassa from
 * `day` on (an inflow voided). The first day from `day` that would close below zero: a past day → HARD_CAP_RETRO with
 * that day and its closing, today → OVERDRAFT; null when every day holds. `balance` is the kassa now.
 */
export function cashShortfall(
  farmId: string,
  amount: number,
  day: string,
  ledger: Ledger,
  today: string,
) {
  const moves = movements(farmId, ledger);
  const balance = sumOf(moves);
  const closingOf = (end: string) => sumOf(moves.filter((move) => move.day <= end)) - amount;
  const past = [...new Set([day, ...moves.map((move) => move.day)])]
    .filter((item) => item >= day && item < today)
    .toSorted()
    .find((item) => closingOf(item) < 0);
  if (past !== undefined) {
    return {
      code: 'HARD_CAP_RETRO' as const,
      farmId,
      day: past,
      closing: closingOf(past),
      balance,
      amount,
    };
  }
  return balance < amount ? { code: 'OVERDRAFT' as const, farmId, balance, amount } : null;
}

/**
 * The seed's cash operations: one `OPENING` per farm sized so the balance lands on the target, and only where that
 * opening is positive (a farm without one shows «Açılış qalığı», Q52).
 */
export function seedCashOperations(): CashOperation[] {
  const events = seedFinanceEvents();
  const purchases = seedPurchases();
  const others = CASH_OPERATIONS.map((seed, index) => cashOp(seed, index + 1));
  const openings: CashOpSeed[] = FARMS.flatMap(({ id: farmId }) => {
    const amount =
      (TARGET_BALANCES[farmId] ?? 0) -
      cashBalance(farmId, { operations: others, events, purchases, payments: [] });
    // A negative opening means the seed spends more than the target: fix the seed, the balance tests depend on it.
    if (amount < 0) throw new Error(`Finance seed overspends farm ${farmId} by ${String(-amount)}`);
    return amount > 0 ? [{ farmId, op: 'OPENING', amount, businessDate: '2026-01-01' }] : [];
  });
  return [...openings, ...CASH_OPERATIONS].map((seed, index) => cashOp(seed, index + 1));
}

// ---- Party balances (3.09 `party_balances`, S9:174-176; FINANCE_SPEC 2.3 items 3-4). ----

/** Party opening balances (`party_opening_balances`, S9:156): + they owe us, − we owe them. */
export type PartyOpening = {
  partyId: string;
  farmId: string;
  amount: number;
  businessDate: string;
};

/**
 * «+ İlkin qalıq» (audit F-1): a party debt from before the system, written from the Kassa, as openapi
 * `OpeningBalanceResponseDTO` + the mock's `createdAt` (the list order). RECEIVABLE = the party owes us, PAYABLE = we
 * owe it; one CONFIRMED per farm + direction + party; a void keeps the row with its reason.
 */
export type OpeningBalance = {
  id: string;
  farmId: string;
  partyId: string;
  direction: 'RECEIVABLE' | 'PAYABLE';
  amount: number;
  businessDate: string;
  note: string | null;
  status: 'CONFIRMED' | 'VOID';
  voidReason: string | null;
  createdAt: string;
};

/** The ledger openings of the live user-written opening balances, signed like the balance. */
export const activeOpenings = (rows: readonly OpeningBalance[]): PartyOpening[] =>
  rows
    .filter((row) => row.status === 'CONFIRMED')
    .map((row) => ({
      partyId: row.partyId,
      farmId: row.farmId,
      amount: row.direction === 'RECEIVABLE' ? row.amount : -row.amount,
      businessDate: row.businessDate,
    }));

/**
 * One item of a (party, farm), signed like the balance. `amount` is what the record booked, `remaining` what payments
 * left open (`allocate`); an `ADVANCE` is a payment's part beyond every open item.
 */
export type PartyItem = {
  id: string;
  kind: 'OPENING' | 'SALE' | 'EVENT' | 'PURCHASE' | 'WAGE' | 'ADVANCE';
  docNo: string | null;
  businessDate: string;
  dueDate: string | null;
  description: string;
  quantityGram: number | null;
  amount: number;
  remaining: number;
};

type PartyLedger = {
  events: FinanceEvent[];
  purchases: PurchaseRecord[];
  openings: PartyOpening[];
};

/** The booked items of a (party, farm), before payments. */
export function partyItems(
  partyId: string,
  farmId: string,
  { events, purchases, openings }: PartyLedger,
): PartyItem[] {
  // The seed opening and any «+ İlkin qalıq» of the party each open one item.
  const own = openings.filter((item) => item.partyId === partyId && item.farmId === farmId);
  return [
    ...own.map((opening, index) => ({
      id: index === 0 ? `op-${partyId}-${farmId}` : `op-${partyId}-${farmId}-${String(index)}`,
      kind: 'OPENING' as const,
      docNo: null,
      businessDate: opening.businessDate,
      dueDate: null,
      description: 'Açılış qalığı',
      quantityGram: null,
      amount: opening.amount,
    })),
    ...events
      .filter(
        (item) =>
          item.status !== 'VOID' &&
          item.payment === 'OWED' &&
          item.partyId === partyId &&
          item.farmId === farmId,
      )
      .map((item) => ({
        id: item.id,
        kind: item.kind === 'INCOME' ? ('SALE' as const) : ('EVENT' as const),
        docNo: item.docNo,
        businessDate: item.businessDate,
        dueDate: item.dueDate,
        // A sale names its product; an expense its category and note, like the prototype (P:15821).
        description:
          item.kind === 'INCOME'
            ? (item.product ?? '')
            : [
                FINANCE_CATEGORIES.find((category) => category.id === item.categoryId)?.name,
                item.note,
              ]
                .filter(Boolean)
                .join(' · '),
        quantityGram: item.quantityGram,
        amount: item.kind === 'INCOME' ? item.amount : -item.amount,
      })),
    ...purchases
      .filter(
        (item) =>
          item.status !== 'VOID' &&
          item.payMethod === 'CREDIT' &&
          item.partyId === partyId &&
          item.farmId === farmId,
      )
      .map((item) => ({
        id: item.id,
        kind: 'PURCHASE' as const,
        docNo: item.docNo,
        businessDate: item.businessDate,
        dueDate: item.dueDate,
        description: `Anbar alışı · ${materialOf(item.materialId)?.name ?? 'material'}`,
        quantityGram: null,
        amount: -(item.amount ?? 0),
      })),
  ]
    .map((item) => ({ ...item, remaining: item.amount }))
    .toSorted((a, b) => a.businessDate.localeCompare(b.businessDate));
}

export const partyBalance = (partyId: string, farmId: string, ledger: PartyLedger) =>
  partyItems(partyId, farmId, ledger).reduce((sum, item) => sum + item.amount, 0);

/**
 * Payments of one (party, farm) applied to its items like the backend allocator (R-24, S9:174): each live payment, in
 * the order recorded, closes its targets first (oldest first), then the oldest open items of its side; what is left is
 * an `ADVANCE` item on the other side. A collected payment (IN) closes + items, a paid one (OUT) − items. The balance
 * is the sum of `remaining`.
 */
export function allocate(items: PartyItem[], payments: Payment[]): PartyItem[] {
  const open = items.map((item) => ({ ...item }));
  const live = payments
    .filter((payment) => payment.status !== 'VOID')
    .toSorted(
      (a, b) =>
        a.businessDate.localeCompare(b.businessDate) || a.createdAt.localeCompare(b.createdAt),
    );
  for (const payment of live) {
    const sign = payment.direction === 'IN' ? 1 : -1;
    let left = payment.amount;
    const side = open.filter((item) => item.remaining * sign > 0);
    const order = [
      ...side.filter((item) => payment.targets.includes(item.id)),
      ...side.filter((item) => !payment.targets.includes(item.id)),
    ];
    for (const item of order) {
      if (left === 0) break;
      const used = Math.min(left, Math.abs(item.remaining));
      item.remaining -= sign * used;
      left -= used;
    }
    // An advance is an open item of the other side: a later payment the other way closes it like any record.
    if (left > 0) {
      open.push({
        id: `adv-${payment.id}`,
        kind: 'ADVANCE',
        docNo: payment.docNo,
        businessDate: payment.businessDate,
        dueDate: null,
        description: 'Avans',
        quantityGram: null,
        amount: -sign * left,
        remaining: -sign * left,
      });
      // Oldest first again, so a later payment the other way closes an older advance first (R-24).
      open.sort((a, b) => a.businessDate.localeCompare(b.businessDate));
    }
  }
  return open;
}

/**
 * Openings sized so each party's balance equals its registry fixture `balance` (MS §7 «Party openings»; registry AN-2
 * reads the same figure). Parties without a fixture balance open at 0.
 */
export function seedPartyOpenings(
  parties: { id: string; farmId: string; balance?: number | null }[],
): PartyOpening[] {
  const ledger = { events: seedFinanceEvents(), purchases: seedPurchases(), openings: [] };
  return parties.flatMap((party) => {
    if (party.balance === null || party.balance === undefined) return [];
    const amount = party.balance - partyBalance(party.id, party.farmId, ledger);
    return amount === 0
      ? []
      : [{ partyId: party.id, farmId: party.farmId, amount, businessDate: '2026-01-01' }];
  });
}
