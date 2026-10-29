import type { FinanceEvent } from '@/features/finance';
import type { Purchase } from '@/features/materials';
import type { Party } from '@/features/registry';
import { formatMoney, formatQuantity } from '@/shared/lib/format';
import { STAMP } from './fixtures';
import { materialOf } from './materials';

// Finance ledger seed and the backend's derived rows (3.08 spine, FINANCE_SPEC section 7), reproduced for the mock
// only. App code renders the API rows. Manual records are seeded here; purchases (`MA-`) are derived from the
// materials mock so a purchase made on Materials shows in Maliyyə.

type EventSeed = Pick<
  FinanceEvent,
  'farmId' | 'docNo' | 'kind' | 'businessDate' | 'amount' | 'payment'
> &
  Partial<
    Pick<
      FinanceEvent,
      'categoryName' | 'partyId' | 'note' | 'sourceModule' | 'voidReason' | 'paidAmount'
    >
  >;

const SEEDS: EventSeed[] = [
  {
    farmId: 'f1',
    docNo: 'MS-001',
    kind: 'EXPENSE',
    businessDate: '2026-09-05',
    amount: 35_000,
    payment: 'PAID',
    categoryName: 'Kommunal',
  },
  {
    farmId: 'f1',
    docNo: 'MS-002',
    kind: 'EXPENSE',
    businessDate: '2026-09-18',
    amount: 120_000,
    payment: 'OWED',
    categoryName: 'Yanacaq',
    partyId: 'pty-s-01',
    paidAmount: 40_000,
  },
  {
    farmId: 'f1',
    docNo: 'MS-003',
    kind: 'EXPENSE',
    businessDate: '2026-08-02',
    amount: 18_000,
    payment: 'RETRO',
    categoryName: 'Təmir',
    note: 'dəftərdən köçürmə',
  },
  {
    farmId: 'f1',
    docNo: 'MS-004',
    kind: 'EXPENSE',
    businessDate: '2026-10-01',
    amount: 9_000,
    payment: 'PAID',
    categoryName: 'Kommunal',
    voidReason: 'səhv məbləğ yazıldı',
  },
  {
    farmId: 'f1',
    docNo: 'MS-005',
    kind: 'EXPENSE',
    businessDate: '2026-10-12',
    amount: 64_000,
    payment: 'OWED',
    categoryName: 'Gübrə',
    partyId: 'pty-s-02',
  },
  {
    farmId: 'f2',
    docNo: 'MS-006',
    kind: 'EXPENSE',
    businessDate: '2026-09-25',
    amount: 22_000,
    payment: 'PAID',
    categoryName: 'Kommunal',
  },
  {
    farmId: 'f1',
    docNo: 'MW-001',
    kind: 'EXPENSE',
    businessDate: '2026-09-30',
    amount: 80_000,
    payment: 'OWED',
    categoryName: 'Aylıq maaş',
    sourceModule: 'SALARY',
    paidAmount: 50_000,
  },
  {
    farmId: 'f1',
    docNo: 'SR-001',
    kind: 'CAPEX',
    businessDate: '2026-04-15',
    amount: 850_000,
    payment: 'OWED',
    categoryName: 'Suvarma sistemi',
    partyId: 'pty-s-03',
  },
  {
    farmId: 'f1',
    docNo: 'SR-002',
    kind: 'CAPEX',
    businessDate: '2026-03-20',
    amount: 420_000,
    payment: 'PAID',
    categoryName: 'Quyu',
  },
  {
    farmId: 'f2',
    docNo: 'SR-003',
    kind: 'CAPEX',
    businessDate: '2026-05-10',
    amount: 150_000,
    payment: 'PAID',
    categoryName: 'Torpaq işləri',
  },
  {
    farmId: 'f1',
    docNo: 'GS-001',
    kind: 'INCOME',
    businessDate: '2026-09-28',
    amount: 260_000,
    payment: 'PAID',
    categoryName: 'Məhsul satışı',
    partyId: 'pty-c-01',
    sourceModule: 'SALE',
  },
  {
    farmId: 'f1',
    docNo: 'GS-002',
    kind: 'INCOME',
    businessDate: '2026-10-08',
    amount: 180_000,
    payment: 'OWED',
    categoryName: 'Məhsul satışı',
    partyId: 'pty-c-02',
    sourceModule: 'SALE',
  },
  {
    farmId: 'f2',
    docNo: 'GS-003',
    kind: 'INCOME',
    businessDate: '2026-10-10',
    amount: 95_000,
    payment: 'PAID',
    categoryName: 'Məhsul satışı',
    partyId: 'pty-c-03',
    sourceModule: 'SALE',
  },
];

/** Finance categories of the registry (mock ids; the registry's finance categories tab is not built). */
export const FINANCE_CATEGORIES = [
  'Kommunal',
  'Yanacaq',
  'Təmir',
  'Gübrə',
  'Aylıq maaş',
  'Material alışı',
  'Suvarma sistemi',
  'Quyu',
  'Torpaq işləri',
  'Məhsul satışı',
].map((name, index) => ({ id: `fc-${String(index + 1)}`, name }));

const categoryIdOf = (name: string | null) =>
  FINANCE_CATEGORIES.find((item) => item.name === name)?.id ?? null;

/** R-24 derived state: only owed records have one (mock: the seeded paid share). */
function paymentFigures(payment: FinanceEvent['payment'], amount: number, paidAmount = 0) {
  if (payment !== 'OWED') return { paidAmount: null, openAmount: null, paymentState: null };
  const openAmount = amount - paidAmount;
  return {
    paidAmount,
    openAmount,
    paymentState: openAmount === 0 ? 'PAID' : paidAmount > 0 ? 'PARTIAL' : 'UNPAID',
  } as const;
}

export function seedFinanceEvents(): FinanceEvent[] {
  return SEEDS.map((seed, index) => ({
    id: `fe-${String(index + 1)}`,
    farmId: seed.farmId,
    docNo: seed.docNo,
    kind: seed.kind,
    businessDate: seed.businessDate,
    categoryId: categoryIdOf(seed.categoryName ?? null),
    categoryName: seed.categoryName ?? null,
    partyId: seed.partyId ?? null,
    partyName: null,
    amount: seed.amount,
    payment: seed.payment,
    status: seed.voidReason ? 'VOID' : 'CONFIRMED',
    sourceModule: seed.sourceModule ?? 'MANUAL',
    note: seed.note ?? null,
    assignedById: null,
    paidById: null,
    machineId: null,
    seasonId: null,
    voidReason: seed.voidReason ?? null,
    ...paymentFigures(seed.payment, seed.amount, seed.paidAmount ?? 0),
    createdAt: STAMP,
  }));
}

/** «{material} — {qty} × {price}/{unit}» like the prototype's purchase rows (P:8121-8123). */
function purchaseText(purchase: Purchase) {
  const material = materialOf(purchase.materialId);
  if (!material || purchase.unitPrice === null || purchase.unitPrice === undefined) return null;
  return `${material.name} — ${formatQuantity(purchase.quantityMilli, material.unit)} × ${formatMoney(purchase.unitPrice)}/${material.unit}`;
}

/** A priced purchase is a finance record of its kind (purchase finance event, S7:254); unpriced retro ones are not. */
export function purchaseEvent(purchase: Purchase): FinanceEvent | null {
  if (purchase.amount === null || purchase.amount === undefined) return null;
  const payment = purchase.isRetro ? 'RETRO' : purchase.payMethod === 'CREDIT' ? 'OWED' : 'PAID';
  return {
    id: `fe-${purchase.id}`,
    farmId: purchase.farmId,
    docNo: purchase.docNo,
    kind: purchase.kind,
    businessDate: purchase.businessDate,
    categoryId: categoryIdOf('Material alışı'),
    categoryName: 'Material alışı',
    partyId: purchase.partyId,
    partyName: null,
    amount: purchase.amount,
    payment,
    status: purchase.status,
    sourceModule: 'PURCHASE',
    note: null,
    description: purchaseText(purchase),
    assignedById: purchase.assignedById,
    paidById: purchase.paidById,
    machineId: null,
    seasonId: null,
    voidReason: purchase.voidReason,
    // A void purchase owes nothing.
    ...paymentFigures(
      purchase.status === 'VOID' ? 'PAID' : payment,
      purchase.amount,
      purchase.advance?.amount ?? 0,
    ),
    createdAt: purchase.createdAt,
  };
}

/** The party name join (AN-94). */
export const withPartyName = (event: FinanceEvent, parties: Party[]): FinanceEvent => ({
  ...event,
  partyName: parties.find((party) => party.id === event.partyId)?.name ?? null,
});
