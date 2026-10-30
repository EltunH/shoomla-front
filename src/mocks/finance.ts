import type { Purchase } from '@/features/materials';
import { FARMS, STAMP } from './fixtures';
import { seedPurchases } from './materials';

// Finance seed and the backend's derived kassa (PLAN-finance FN-c `farm_cash_balances`; FINANCE_SPEC section 7),
// reproduced for the mock only. App code renders the API figures. Ids and amounts are (inferred) mock data.

type CategoryKind = 'EXPENSE' | 'CAPEX' | 'INCOME' | 'CHANNEL';

/** Finance categories per farm (registry «Maliyyə kateqoriyaları», PRg:58); `fc-{farm}-{key}`. */
const CATEGORY_SEED: [key: string, name: string, kind: CategoryKind][] = [
  ['operations', 'Əməliyyat', 'EXPENSE'],
  ['utilities', 'Kommunal', 'EXPENSE'],
  ['labour', 'Əmək', 'EXPENSE'],
  ['repairs', 'Təmir', 'EXPENSE'],
  ['transport', 'Nəqliyyat', 'EXPENSE'],
  ['packaging', 'Qablaşdırma', 'EXPENSE'],
  ['logistics', 'Logistika', 'EXPENSE'],
  ['material-purchase', 'Material alışı', 'EXPENSE'],
  ['fuel', 'Yanacaq', 'EXPENSE'],
  ['monthly-salary', 'Aylıq maaş', 'EXPENSE'],
  ['well-water', 'Quyu / su infrastrukturu', 'CAPEX'],
  ['earthworks', 'Torpaq işləri', 'CAPEX'],
  ['trellis-install', 'Trellis quraşdırma — podratçı', 'CAPEX'],
  ['orchard-planting-labour', 'Bağ salınma işçiliyi — podratçı', 'CAPEX'],
  ['machinery', 'Texnika', 'CAPEX'],
  ['buildings', 'Tikili', 'CAPEX'],
  ['crop-sales', 'Məhsul satışı', 'INCOME'],
  ['services', 'Xidmət / Digər gəlir', 'INCOME'],
  ['season', 'Mövsüm', 'CHANNEL'],
  ['off-season', 'Mövsümdənkənar', 'CHANNEL'],
  ['export', 'İxrac', 'CHANNEL'],
];

export const FINANCE_CATEGORIES = FARMS.flatMap(({ id: farmId }) =>
  CATEGORY_SEED.map(([key, name, kind]) => ({ id: `fc-${farmId}-${key}`, farmId, name, kind })),
);

export type CashOperation = {
  id: string;
  farmId: string;
  docNo: string;
  op: 'OPENING' | 'CASH_IN' | 'CASH_OUT' | 'OWNER_WITHDRAWAL' | 'TRANSFER';
  /** TRANSFER: the receiving farm. */
  counterFarmId: string | null;
  amount: number;
  businessDate: string;
  note: string | null;
  /** R-26 persons: who ordered it, who handed over / received the cash (S9:91). */
  assignedById: string | null;
  executedById: string | null;
  status: 'CONFIRMED' | 'VOID';
  voidReason: string | null;
  createdAt: string;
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
  note: string | null;
  /** R-26: who ordered it; who paid it (PAID only). */
  assignedById: string | null;
  paidById: string | null;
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
  note: null,
  assignedById: null,
  executedById: null,
  status: 'CONFIRMED',
  voidReason: null,
  createdAt: STAMP,
  ...seed,
});

const event = (
  seed: Pick<FinanceEvent, 'farmId' | 'docNo' | 'kind' | 'categoryId' | 'amount' | 'payment'> &
    Partial<FinanceEvent>,
): FinanceEvent => ({
  id: `ev-${seed.docNo.toLowerCase()}`,
  partyId: null,
  businessDate: '2026-09-15',
  machineId: null,
  note: null,
  assignedById: null,
  paidById: null,
  status: 'CONFIRMED',
  voidReason: null,
  createdAt: STAMP,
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
];

/** Kassa balances the seed lands on; materials and field-work tests count on them (MS §7). */
const TARGET_BALANCES: Record<string, number> = { f1: 1_250_000, f2: 300_000 };

type Ledger = { operations: CashOperation[]; events: FinanceEvent[]; purchases: Purchase[] };

/** Signed kassa movements of one farm, like the view: void, retro and unpaid records do not move cash (FN-c). */
function movements(farmId: string, { operations, events, purchases }: Ledger): number[] {
  const live = <T extends { status: string }>(rows: T[]) =>
    rows.filter((row) => row.status !== 'VOID');
  return [
    ...live(operations).flatMap((op) => {
      if (op.op === 'TRANSFER') {
        return [
          ...(op.farmId === farmId ? [-op.amount] : []),
          ...(op.counterFarmId === farmId ? [op.amount] : []),
        ];
      }
      if (op.farmId !== farmId) return [];
      return [op.op === 'OPENING' || op.op === 'CASH_IN' ? op.amount : -op.amount];
    }),
    ...live(events)
      .filter((item) => item.farmId === farmId && item.payment === 'PAID')
      .map((item) => (item.kind === 'INCOME' ? item.amount : -item.amount)),
    // Purchase auto rows (FN-6): «Nağd» and «Köçürmə» leave the kassa; credit and «Köhnə qeyd» do not.
    ...live(purchases)
      .filter(
        (item) =>
          item.farmId === farmId &&
          !item.isRetro &&
          (item.payMethod === 'CASH' || item.payMethod === 'BANK_TRANSFER'),
      )
      .map((item) => -(item.amount ?? 0)),
  ];
}

/** Farm kassa now: a sum of its movements, never stored (FN-c, K-07). Field-work wages join with 17g. */
export const cashBalance = (farmId: string, ledger: Ledger) =>
  movements(farmId, ledger).reduce((sum, value) => sum + value, 0);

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
      cashBalance(farmId, { operations: others, events, purchases });
    // A negative opening means the seed spends more than the target: fix the seed, the balance tests depend on it.
    if (amount < 0) throw new Error(`Finance seed overspends farm ${farmId} by ${String(-amount)}`);
    return amount > 0 ? [{ farmId, op: 'OPENING', amount, businessDate: '2026-01-01' }] : [];
  });
  return [...openings, ...CASH_OPERATIONS].map((seed, index) => cashOp(seed, index + 1));
}
