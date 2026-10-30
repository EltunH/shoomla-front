import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { cashbookKindSchema, type CashbookRow } from '@/features/finance';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { EMPLOYEES, WORKER_CATEGORIES } from '../fieldWork';
import { todayIso } from '@/features/plantings';
import {
  allocate,
  cashBalance,
  type CashOperation,
  FINANCE_CATEGORIES,
  partyItems,
  type PartyItem,
  type Payment,
} from '../finance';
import { FARM_SETTINGS, FARMS } from '../fixtures';
import { materialOf } from '../materials';
import { apiError, ok, page } from '../respond';
import { guard, userFromRequest } from '../session';

// Mock of the finance reads (PLAN-finance FN-8, 3.09 S9:170-177; FINANCE_SPEC section 4). Names beyond the quoted
// `description` / `what` of the cashbook are (inferred, AN-105); the all-farms total and the last kassa count are
// NOT IN BACKEND YET (AN-117, AN-101).
const v1 = `${env.apiBaseUrl}/v1`;
/** FINANCE READ (S8:52-68): Aqronom and Operator see no finance. */
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
/** Payments and their voids (AC-4, AC-7): Sahib, Mühasib; Menecer only wage debts (owner Q3). */
const WRITERS: readonly Role[] = ['OWNER', 'ACCOUNTANT'];
const WAGE_PAYERS: readonly Role[] = [...WRITERS, 'MANAGER'];

const params = (request: Request) => new URL(request.url).searchParams;
const farmName = (farmId: string | null) => FARMS.find((farm) => farm.id === farmId)?.name ?? '';
const personName = (id: string | null) =>
  EMPLOYEES.find((person) => person.id === id)?.name ?? null;
const partyName = (id: string | null) => db.parties.find((party) => party.id === id)?.name ?? null;
/** A receipt's payee: the registry party, or the worker category of a wage payment. */
const payeeName = (payment: Pick<Payment, 'partyId' | 'partyKind'>) =>
  payment.partyKind === 'WAGE'
    ? (WORKER_CATEGORIES.find((item) => item.id === payment.partyId)?.name ?? '')
    : (partyName(payment.partyId) ?? '');
const withDoc = (text: string, docNo: string | null) => (docNo ? `${text} · ${docNo}` : text);

/**
 * The farms a read covers: the asked one, or every farm of the user's scope («Bütün bağlar», AN-117); null = a farm
 * outside the scope (403 `FORBIDDEN_SCOPE`).
 */
function farmsOf(request: Request) {
  const farmId = params(request).get('farmId');
  const scope = userFromRequest(request)?.farmIds ?? [];
  const inScope = (id: string) => scope.length === 0 || scope.includes(id);
  if (farmId) return inScope(farmId) ? FARMS.filter((farm) => farm.id === farmId) : null;
  return FARMS.filter((farm) => inScope(farm.id));
}
const outOfScope = () => apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');

const kassaOf = (farmId: string) =>
  cashBalance(farmId, {
    operations: db.cashOperations,
    events: db.financeEvents,
    purchases: db.purchases,
    payments: db.payments,
  });

type RowDefaults = 'farmName' | 'status' | 'voidReason' | 'paymentId' | 'cashOperationId';
type RowSeed = Omit<CashbookRow, RowDefaults> & {
  createdAt: string;
} & Partial<Pick<CashbookRow, Exclude<RowDefaults, 'farmName'>>>;
const row = (seed: RowSeed): CashbookRow & { createdAt: string } => ({
  status: 'CONFIRMED',
  voidReason: null,
  paymentId: null,
  cashOperationId: null,
  ...seed,
  farmName: farmName(seed.farmId),
});

/**
 * The cashbook like `GET /v1/accounts/cashbook` (FN-8, D-22): every live cash movement of the farm, a transfer as two
 * rows, descriptions as the prototype writes them (P:9187-9198). Void events and operations are gone from the kassa
 * and from the book; void payment receipts stay struck (17e). Newest first.
 */
function cashbook() {
  const operations = db.cashOperations.filter((op) => op.status !== 'VOID');
  const rows = operations.flatMap((op) => {
    const base = {
      businessDate: op.businessDate,
      docNo: op.docNo,
      assignedByName: personName(op.assignedById),
      executedByName: personName(op.executedById),
      partyName: op.counterparty,
      note: op.note,
      createdAt: op.createdAt,
      cashOperationId: op.id,
    };
    const noted = (label: string) => withDoc(op.note ? `${label} — ${op.note}` : label, op.docNo);
    switch (op.op) {
      case 'TRANSFER':
        return [
          row({
            ...base,
            id: `${op.id}-out`,
            farmId: op.farmId,
            kind: 'TRANSFER',
            description: withDoc(`Köçürmə → ${farmName(op.counterFarmId)}`, op.docNo),
            amountIn: 0,
            amountOut: op.amount,
          }),
          row({
            ...base,
            id: `${op.id}-in`,
            farmId: op.counterFarmId ?? op.farmId,
            kind: 'TRANSFER',
            description: withDoc(`Köçürmə ← ${farmName(op.farmId)}`, op.docNo),
            amountIn: op.amount,
            amountOut: 0,
          }),
        ];
      case 'OWNER_WITHDRAWAL':
        return [
          row({
            ...base,
            id: op.id,
            farmId: op.farmId,
            kind: 'OWNER_WITHDRAWAL',
            description: noted('Sahibkar çıxışı'),
            amountIn: 0,
            amountOut: op.amount,
          }),
        ];
      case 'CASH_OUT':
        return [
          row({
            ...base,
            id: op.id,
            farmId: op.farmId,
            kind: 'CASH_OP',
            description: noted('Məxaric'),
            amountIn: 0,
            amountOut: op.amount,
          }),
        ];
      default:
        // CASH_IN and OPENING bring money in; the prototype has no opening operation (Q52).
        return [
          row({
            ...base,
            id: op.id,
            farmId: op.farmId,
            kind: 'CASH_OP',
            description: noted(op.op === 'OPENING' ? 'Açılış qalığı' : 'Mədaxil'),
            amountIn: op.amount,
            amountOut: 0,
          }),
        ];
    }
  });
  for (const item of db.financeEvents) {
    if (item.status === 'VOID' || item.payment !== 'PAID') continue;
    const category = FINANCE_CATEGORIES.find((entry) => entry.id === item.categoryId)?.name ?? '';
    const party = partyName(item.partyId);
    const isIncome = item.kind === 'INCOME';
    rows.push(
      row({
        id: item.id,
        farmId: item.farmId,
        businessDate: item.businessDate,
        kind: isIncome ? 'SALE' : 'EVENT',
        // P:9189-9190: a sale names its product (else the party); an expense its category and party.
        description: withDoc(
          isIncome
            ? `Satış — ${item.product ?? party ?? 'gəlir'}`
            : `${item.kind === 'CAPEX' ? 'Sərmayə' : 'Məsrəf'} — ${category}${party ? ` · ${party}` : ''}`,
          item.docNo,
        ),
        docNo: item.docNo,
        partyName: party,
        assignedByName: personName(item.assignedById),
        executedByName: personName(item.paidById),
        note: item.note,
        amountIn: isIncome ? item.amount : 0,
        amountOut: isIncome ? 0 : item.amount,
        createdAt: item.createdAt,
      }),
    );
  }
  for (const item of db.purchases) {
    const isCash = item.payMethod === 'CASH' || item.payMethod === 'BANK_TRANSFER';
    if (item.status === 'VOID' || item.isRetro || !isCash) continue;
    const party = partyName(item.partyId);
    const material = materialOf(item.materialId)?.name ?? 'material';
    rows.push(
      row({
        id: item.id,
        farmId: item.farmId,
        businessDate: item.businessDate,
        kind: 'PURCHASE',
        description: `Anbar alışı — ${material}${party ? ` · ${party}` : ''}`,
        docNo: item.docNo,
        partyName: party,
        assignedByName: personName(item.assignedById),
        executedByName: personName(item.paidById),
        note: material,
        amountIn: 0,
        amountOut: item.amount ?? 0,
        createdAt: item.createdAt,
      }),
    );
  }
  // Payment receipts, void ones too: they stay struck in the book (D-22, P:9196).
  for (const item of db.payments) {
    const party = payeeName(item);
    const assigned = personName(item.assignedById);
    const executed = personName(item.executedById);
    const isIn = item.direction === 'IN';
    rows.push(
      row({
        id: item.id,
        farmId: item.farmId,
        businessDate: item.businessDate,
        kind: isIn ? 'PAYMENT_IN' : 'PAYMENT_OUT',
        description: [
          `${isIn ? 'Ödəniş alındı' : 'Borc ödənildi'} — ${party}`,
          item.docNo,
          ...(assigned ? [`tapşırdı: ${assigned}`] : []),
          ...(executed ? [`icra: ${executed}`] : []),
        ].join(' · '),
        docNo: item.docNo,
        partyName: party,
        assignedByName: assigned,
        executedByName: executed,
        note: item.note,
        amountIn: isIn ? item.amount : 0,
        amountOut: isIn ? 0 : item.amount,
        status: item.status,
        voidReason: item.voidReason,
        paymentId: item.id,
        createdAt: item.createdAt,
      }),
    );
  }
  return rows.toSorted(
    (a, b) =>
      b.businessDate.localeCompare(a.businessDate) ||
      b.createdAt.localeCompare(a.createdAt) ||
      b.id.localeCompare(a.id),
  );
}

const AGE_BUCKETS = ['AGE_0_30', 'AGE_31_60', 'AGE_61_90', 'AGE_OVER_90'] as const;
const DAY_MS = 86_400_000;
const daysSince = (date: string, today: string) =>
  Math.round((Date.parse(today) - Date.parse(date)) / DAY_MS);
const bucketOf = (date: string, today: string) => {
  const days = daysSince(date, today);
  if (days <= 30) return AGE_BUCKETS[0];
  if (days <= 60) return AGE_BUCKETS[1];
  if (days <= 90) return AGE_BUCKETS[2];
  return AGE_BUCKETS[3];
};
const overdueDays = (item: PartyItem, today: string) =>
  item.dueDate !== null && item.dueDate < today ? daysSince(item.dueDate, today) : null;

/**
 * `party_balances` per (party, farm) like the view (S9:174): + they owe us, − we owe them. Age = the oldest open item
 * (aging on receivables, S9:176); `overdueDays` = the most overdue item with a due date. Wage and employee debts join
 * the payable side in 17d-2.
 */
function balanceRows(farmIds: string[]) {
  const today = todayIso();
  const ledger = { events: db.financeEvents, purchases: db.purchases, openings: db.partyOpenings };
  const partyRows = db.parties
    .filter((party) => farmIds.includes(party.farmId))
    .flatMap((party) => {
      const paid = paymentsOf(party.id, party.farmId);
      const items = allocate(partyItems(party.id, party.farmId, ledger), paid);
      const amount = items.reduce((sum, item) => sum + item.remaining, 0);
      if (amount === 0) return [];
      const open = items.filter((item) => item.remaining * amount > 0);
      const overdue = open
        .map((item) => overdueDays(item, today))
        .filter((days): days is number => days !== null);
      return [
        {
          partyId: party.id,
          partyName: party.name,
          partyType: party.type,
          farmId: party.farmId,
          farmName: farmName(party.farmId),
          amount,
          lastMovementDate: lastMovement(items, paid),
          ageBucket: bucketOf(open[0]?.businessDate ?? today, today),
          overdueDays: overdue.length > 0 ? Math.max(...overdue) : null,
          schedule: null,
          items,
          paid,
        },
      ];
    });
  return [...partyRows, ...wageRows(farmIds, today)];
}

/** Live and void payment receipts of one (party or worker category, farm). */
const paymentsOf = (partyId: string, farmId: string) =>
  db.payments.filter((payment) => payment.partyId === partyId && payment.farmId === farmId);

/** The last record or live payment day of a balance. */
function lastMovement(items: PartyItem[], paid: Payment[]) {
  const days = [
    ...items.filter((item) => item.kind !== 'ADVANCE').map((item) => item.businessDate),
    ...paid.filter((item) => item.status !== 'VOID').map((item) => item.businessDate),
  ].toSorted();
  return days.at(-1) ?? null;
}

/** (mock) R-38 pay schedule: weekly, due 7 days after the work day; the backend reads the category's schedule (AN-103). */
const WAGE_PERIOD_DAYS = 7;
const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);

/**
 * Wage debts per worker category (`/v1/balances/wages`, W2): completed day-wage lines left «veriləcək» (PAYABLE).
 * Piece-pay amounts join with the Məsrəf auto rows in 17g.
 */
function wageRows(farmIds: string[], today: string) {
  const payable = db.workEntries.filter(
    (entry) =>
      farmIds.includes(entry.farmId) &&
      entry.status === 'COMPLETED' &&
      entry.wageStatus === 'PAYABLE' &&
      (entry.wageShare ?? 0) > 0,
  );
  return WORKER_CATEGORIES.filter((category) => farmIds.includes(category.farmId)).flatMap(
    (category) => {
      const booked: PartyItem[] = payable
        .filter((entry) => entry.crew[0]?.categoryId === category.id)
        .map((entry) => ({
          id: entry.id,
          kind: 'WAGE' as const,
          docNo: entry.docNo,
          businessDate: entry.businessDate,
          dueDate: addDays(entry.businessDate, WAGE_PERIOD_DAYS),
          description: 'Əmək',
          quantityGram: null,
          amount: -(entry.wageShare ?? 0),
          remaining: -(entry.wageShare ?? 0),
        }))
        .toSorted((a, b) => a.businessDate.localeCompare(b.businessDate));
      if (booked.length === 0) return [];
      const paid = paymentsOf(category.id, category.farmId);
      const items = allocate(booked, paid);
      const amount = items.reduce((sum, item) => sum + item.remaining, 0);
      if (amount === 0) return [];
      const open = items.filter((item) => item.remaining * amount > 0);
      const overdue = open
        .map((item) => overdueDays(item, today))
        .filter((days): days is number => days !== null);
      const nextDue = open.map((item) => item.dueDate ?? today).find((due) => due >= today);
      return [
        {
          partyId: category.id,
          partyName: category.name,
          partyType: 'WORKER' as const,
          farmId: category.farmId,
          farmName: farmName(category.farmId),
          amount,
          lastMovementDate: lastMovement(items, paid),
          ageBucket: bucketOf(open[0]?.businessDate ?? today, today),
          overdueDays: overdue.length > 0 ? Math.max(...overdue) : null,
          schedule: {
            period: 'WEEKLY' as const,
            nextDue: nextDue ?? addDays(today, WAGE_PERIOD_DAYS),
          },
          items,
          paid,
        },
      ];
    },
  );
}

/** «Bu gün» rows (AN-103): a party's items due today or earlier, capped at its open balance; shared by the summary. */
function dueRows(rows: ReturnType<typeof balanceRows>, side: 1 | -1) {
  const today = todayIso();
  return rows
    .filter((row) => row.amount * side > 0)
    .flatMap((row) => {
      const due = row.items.filter(
        (item) => item.remaining * side > 0 && item.dueDate !== null && item.dueDate <= today,
      );
      if (due.length === 0) return [];
      const amount = Math.min(
        Math.abs(due.reduce((sum, item) => sum + item.remaining, 0)),
        Math.abs(row.amount),
      );
      const firstDue = due.map((item) => item.dueDate ?? today).toSorted()[0] ?? today;
      return [
        {
          partyId: row.partyId,
          partyName: row.partyName,
          partyType: row.partyType,
          farmId: row.farmId,
          farmName: row.farmName,
          amount,
          overdueDays: daysSince(firstDue, today),
          openCount: due.length,
          partyTotal: Math.abs(row.amount),
          schedule: row.schedule,
        },
      ];
    })
    .toSorted((a, b) => b.amount - a.amount);
}

// ---- Payments `ÖD-` (AC-4..AC-9a, S9:174-180; FINANCE_SPEC 3.5, 3.6). Request names beyond `direction` and
// `targets` are (inferred); the preview is NOT IN BACKEND YET (AN-96). ----

const personsBody = {
  assignedById: z.string().nullish(),
  executedById: z.string().nullish(),
};
const paymentBody = z.object({
  farmId: z.string(),
  partyId: z.string(),
  direction: z.enum(['IN', 'OUT']),
  amount: z.number().int(),
  businessDate: z.string(),
  targets: z.array(z.string()).default([]),
  ...personsBody,
  note: z.string().nullish(),
  clientUuid: z.string(),
});
/** `POST /v1/payments/wages`: a worker category's day-wage debt, always paid out (AC-7). */
const wagePaymentBody = paymentBody.omit({ partyId: true, direction: true }).extend({
  categoryId: z.string(),
});
const paymentPreviewBody = z.object({
  farmId: z.string(),
  partyId: z.string().optional(),
  categoryId: z.string().optional(),
  direction: z.enum(['IN', 'OUT']),
  amount: z.number().int().optional(),
  targets: z.array(z.string()).default([]),
});
const cancelBody = z.object({ reason: z.string() });

type Payee = { id: string; kind: Payment['partyKind']; farmId: string };

const fieldError = (field: string, rule?: string) =>
  apiError(422, 'VALIDATION', `Invalid ${field}`, {
    details: { field },
    ...(rule ? { rule } : {}),
  });

const inUserScope = (request: Request, farmId: string) => {
  const scope = userFromRequest(request)?.farmIds ?? [];
  return scope.length === 0 || scope.includes(farmId);
};

/** R-52: a money write on or before the farm's lock date answers 423. */
const isLocked = (farmId: string, date: string) => {
  const lockDate = FARM_SETTINGS[farmId]?.lockDate ?? null;
  return lockDate !== null && date <= lockDate;
};
const locked = () => apiError(423, 'LOCKED', 'Period is locked', { rule: 'R-52' });

/**
 * What a payment to the payee meets (backend allocator figures): the open balance on its side, the open items of that
 * side, the earliest day the payment may carry (B10: not before the debt it pays).
 */
function payeeState(payee: Payee, direction: Payment['direction']) {
  const sign = direction === 'IN' ? 1 : -1;
  const found = balanceRows([payee.farmId]).find((item) => item.partyId === payee.id);
  const items = (found?.items ?? []).filter((item) => item.remaining * sign > 0);
  const open = Math.max(0, (found?.amount ?? 0) * sign);
  const lastOut = (found?.paid ?? [])
    .filter((item) => item.status !== 'VOID' && item.direction === 'OUT')
    .map((item) => item.businessDate)
    .toSorted()
    .at(-1);
  return { items, open, minDate: items[0]?.businessDate ?? (sign > 0 ? lastOut : undefined) };
}

function previewOf(
  payee: Payee,
  direction: Payment['direction'],
  amount: number | undefined,
  targets: string[],
) {
  const { items, open, minDate } = payeeState(payee, direction);
  const picked = items.filter((item) => targets.includes(item.id));
  const cash = kassaOf(payee.farmId);
  return {
    open,
    targetsRemaining:
      targets.length > 0 ? picked.reduce((sum, item) => sum + Math.abs(item.remaining), 0) : null,
    overpay: amount === undefined ? 0 : Math.max(0, amount - open),
    cashBalance: cash,
    // R-01: only money going out is capped by the kassa.
    overdraft:
      direction === 'OUT' && amount !== undefined && amount > cash ? { balance: cash } : null,
    // Not before the latest record it pays (B10).
    minDate: (targets.length > 0 ? picked.at(-1)?.businessDate : undefined) ?? minDate ?? null,
  };
}

/** The payee of a request, or null when it is not a live party / category of that farm (422 `3.9.5-payee`). */
function payeeOf(
  farmId: string,
  partyId: string | undefined,
  categoryId: string | undefined,
): Payee | null {
  if (categoryId) {
    return WORKER_CATEGORIES.some((item) => item.id === categoryId && item.farmId === farmId)
      ? { id: categoryId, kind: 'WAGE', farmId }
      : null;
  }
  return db.parties.some((item) => item.id === partyId && item.farmId === farmId)
    ? { id: partyId ?? '', kind: 'PARTY', farmId }
    : null;
}

type PaymentData = z.infer<typeof paymentBody>;

/** One handler for party and wage payments: same checks, order 403 → 422 → 423 → 409 (S8:199). */
function recordPayment(request: Request, payee: Payee, data: PaymentData) {
  const retry = db.payments.find((item) => item.id === db.createdByClient.get(data.clientUuid));
  if (retry) return ok(retry, 201);
  if (!inUserScope(request, data.farmId)) return outOfScope();
  const { items, open, minDate } = payeeState(payee, data.direction);
  // Menecer may pay a wage debt, not more than it (S9:180).
  if (userFromRequest(request)?.role === 'MANAGER' && data.amount > open) {
    return apiError(403, 'FORBIDDEN_SCOPE', 'Over the wage debt', { details: { owed: open } });
  }
  if (data.amount <= 0) return fieldError('amount');
  if (data.businessDate > todayIso()) return fieldError('businessDate', '3.0.9-3');
  const picked = items.filter((item) => data.targets.includes(item.id));
  if (picked.length !== data.targets.length) return fieldError('targets', '3.9.5-target');
  const earliest = picked.at(-1)?.businessDate ?? minDate;
  if (earliest && data.businessDate < earliest) return fieldError('businessDate', 'B10');
  // R-26 v4: money in names who received it; money out who ordered it and who paid.
  const isEmployee = (id: string | null | undefined) =>
    EMPLOYEES.some((item) => item.id === id && item.farmId === data.farmId && item.active);
  if (!isEmployee(data.executedById)) return fieldError('executedById', 'R-26');
  if (data.direction === 'OUT' && !isEmployee(data.assignedById)) {
    return fieldError('assignedById', 'R-26');
  }
  if (data.direction === 'IN' && data.assignedById) return fieldError('assignedById', 'R-26');
  if (isLocked(data.farmId, data.businessDate)) return locked();
  const balance = kassaOf(data.farmId);
  if (data.direction === 'OUT' && data.amount > balance) {
    return apiError(409, 'OVERDRAFT', 'Payment is over the farm cash balance', {
      rule: 'R-01',
      details: { balance },
    });
  }
  db.paymentSequence += 1;
  const sequence = String(db.paymentSequence).padStart(3, '0');
  const payment: Payment = {
    id: `pay-${sequence}`,
    farmId: data.farmId,
    docNo: `ÖD-${sequence}`,
    partyId: payee.id,
    partyKind: payee.kind,
    direction: data.direction,
    amount: data.amount,
    businessDate: data.businessDate,
    targets: data.targets,
    assignedById: data.assignedById ?? null,
    executedById: data.executedById ?? null,
    note: data.note?.trim() || null,
    status: 'CONFIRMED',
    voidReason: null,
    createdAt: new Date().toISOString(),
  };
  db.payments = [...db.payments, payment];
  db.createdByClient.set(data.clientUuid, payment.id);
  return ok(payment, 201);
}

// ---- Cash operations `KS-` (FN-3, FN-5; PFn:80-91, S9:44-90; FINANCE_SPEC 3.4). `debt` (Q51, AN-102),
// `counterparty` and the preview (AN-96, AN-119) are NOT IN BACKEND YET. ----

const CASH_OPS = ['OPENING', 'CASH_IN', 'CASH_OUT', 'OWNER_WITHDRAWAL', 'TRANSFER'] as const;
const cashOpBody = z.object({
  op: z.enum(CASH_OPS),
  farmId: z.string(),
  counterFarmId: z.string().nullish(),
  debt: z.boolean().optional(),
  amount: z.number().int(),
  businessDate: z.string(),
  counterparty: z.string().nullish(),
  ...personsBody,
  note: z.string().nullish(),
  clientUuid: z.string(),
});
const cashOpPreviewBody = z.object({
  op: z.enum(CASH_OPS),
  farmId: z.string(),
  counterFarmId: z.string().nullish(),
  amount: z.number().int().optional(),
});

/** Money leaves the source kassa: everything but an opening and a cash in (R-01 applies). */
const isCashOut = (op: (typeof CASH_OPS)[number]) => op !== 'OPENING' && op !== 'CASH_IN';
const hasOpening = (farmId: string) =>
  db.cashOperations.some(
    (op) => op.farmId === farmId && op.op === 'OPENING' && op.status !== 'VOID',
  );

type CashOpData = z.infer<typeof cashOpBody>;

/** The checks of `POST /v1/cash-operations` in the backend's order: 403 → 422 → 423 → 409 (S8:199). */
function cashOpViolation(request: Request, data: CashOpData) {
  const isTransfer = data.op === 'TRANSFER';
  const farms = [data.farmId, ...(isTransfer && data.counterFarmId ? [data.counterFarmId] : [])];
  if (!farms.every((farmId) => inUserScope(request, farmId))) return outOfScope();
  if (data.amount <= 0) return fieldError('amount');
  if (data.businessDate > todayIso()) return fieldError('businessDate', '3.0.9-3');
  if (isTransfer) {
    if (!data.counterFarmId || !FARMS.some((farm) => farm.id === data.counterFarmId)) {
      return fieldError('counterFarmId');
    }
    if (data.counterFarmId === data.farmId) return fieldError('counterFarmId');
  } else if (data.counterFarmId) {
    return fieldError('counterFarmId');
  }
  // FN-h: one opening per farm.
  if (data.op === 'OPENING' && hasOpening(data.farmId)) return fieldError('op', 'FN-h');
  // S9:90: a cash out names its reason.
  if (data.op === 'CASH_OUT' && (data.note?.trim().length ?? 0) < 3) return fieldError('note');
  // R-26 v4 (F-6): money out names who ordered it and who paid; money in who received it; an opening nobody.
  // The payer / receiver works at the kassa the money leaves / enters; a transfer may be ordered from either farm.
  const isEmployee = (id: string | null | undefined, of: string[]) =>
    EMPLOYEES.some((item) => item.id === id && of.includes(item.farmId) && item.active);
  if (isCashOut(data.op)) {
    if (!isEmployee(data.assignedById, farms)) return fieldError('assignedById', 'R-26');
    if (!isEmployee(data.executedById, [data.farmId])) return fieldError('executedById', 'R-26');
  } else if (data.op === 'CASH_IN') {
    if (data.assignedById) return fieldError('assignedById', 'R-26');
    if (!isEmployee(data.executedById, [data.farmId])) return fieldError('executedById', 'R-26');
  } else if (data.assignedById || data.executedById) {
    return fieldError('executedById', 'R-26');
  }
  // R-52 on both farms of a transfer (S16:194).
  if (farms.some((farmId) => isLocked(farmId, data.businessDate))) return locked();
  const balance = kassaOf(data.farmId);
  if (isCashOut(data.op) && data.amount > balance) {
    return apiError(409, 'OVERDRAFT', 'Operation is over the farm cash balance', {
      rule: 'R-01',
      details: { balance },
    });
  }
  return null;
}

export const financeHandlers = [
  // FN-8: one row per farm; the all-farms total and the last count are AN-117 / AN-101 (count not built: null).
  http.get(`${v1}/accounts/cash`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const farms = scoped.map((farm) => ({
      farmId: farm.id,
      farmName: farm.name,
      balance: kassaOf(farm.id),
      lastCount: null,
      hasOpening: hasOpening(farm.id),
    }));
    const isAllFarms = !params(request).get('farmId');
    return ok({
      farms,
      total: isAllFarms ? farms.reduce((sum, farm) => sum + farm.balance, 0) : null,
    });
  }),

  // FN-8 + M0.4b `q` (S9:177); `kind` filter is AN-105.
  http.get(`${v1}/accounts/cashbook`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const query = params(request);
    const kind = query.get('kind');
    if (kind && !cashbookKindSchema.safeParse(kind).success) {
      return apiError(422, 'VALIDATION', 'Unknown kind');
    }
    const q = (query.get('q') ?? '').trim().toLocaleLowerCase('az');
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const farmIds = scoped.map((farm) => farm.id);
    const rows = cashbook().filter(
      (item) =>
        farmIds.includes(item.farmId) &&
        (!kind || item.kind === kind) &&
        (!q ||
          [item.description, item.docNo ?? '', item.partyName ?? '', item.note ?? '']
            .join(' ')
            .toLocaleLowerCase('az')
            .includes(q)),
    );
    const pageNumber = Math.max(1, Number(query.get('page') ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.get('limit') ?? 20)));
    const start = (pageNumber - 1) * limit;
    return page(rows.slice(start, start + limit), {
      page: pageNumber,
      limit,
      total: rows.length,
    });
  }),

  // AN-104 (inferred path): section card totals and the receivable aging chips.
  http.get(`${v1}/balances/summary`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const rows = balanceRows(scoped.map((farm) => farm.id));
    const receivables = rows.filter((item) => item.amount > 0);
    const payables = rows.filter((item) => item.amount < 0);
    const duePay = dueRows(rows, -1);
    const dueCollect = dueRows(rows, 1);
    return ok({
      today: {
        payable: duePay.reduce((sum, row) => sum + row.amount, 0),
        receivable: dueCollect.reduce((sum, row) => sum + row.amount, 0),
        payableCount: duePay.length,
        receivableCount: dueCollect.length,
      },
      receivableExternal: receivables.reduce((sum, item) => sum + item.amount, 0),
      payableExternal: -payables.reduce((sum, item) => sum + item.amount, 0),
      // Inter-farm debts are not built (AN-102): 0 until 17o.
      receivableInterFarm: 0,
      payableInterFarm: 0,
      receivableAging: AGE_BUCKETS.map((bucket) => ({
        bucket,
        amount: receivables
          .filter((item) => item.ageBucket === bucket)
          .reduce((sum, item) => sum + item.amount, 0),
      })),
    });
  }),

  // AN-103 (inferred path): open items due today or earlier, one row per (party, farm), with the party's total.
  http.get(`${v1}/balances/today`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const rows = balanceRows(scoped.map((farm) => farm.id));
    return ok({ payables: dueRows(rows, -1), receivables: dueRows(rows, 1) });
  }),

  // AC-9 `GET /v1/balances?farmId&side` (S9:176): one row per (party, farm). `bucket`, `type`, `sort`, `from` / `to`
  // (the payable range sum), the `types` facet and the section total are AN-104.
  http.get(`${v1}/balances`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const query = params(request);
    const sign = query.get('side') === 'PAYABLE' ? -1 : 1;
    const bucket = query.get('bucket');
    const type = query.get('type');
    const from = query.get('from');
    const to = query.get('to');
    const sideRows = balanceRows(scoped.map((farm) => farm.id)).filter(
      (item) => item.amount * sign > 0,
    );
    const shown = sideRows
      .filter((item) => !bucket || item.ageBucket === bucket)
      .filter((item) => !type || item.partyType === type);
    const sorted =
      query.get('sort') === 'date'
        ? shown.toSorted((a, b) =>
            (b.lastMovementDate ?? '').localeCompare(a.lastMovementDate ?? ''),
          )
        : shown.toSorted((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
    // Range: open items whose expected payment day (else the record day) falls in it; the list itself does not change.
    const inRange = shown
      .flatMap((row) => row.items.filter((item) => item.remaining * sign > 0))
      .filter((item) => {
        const day = item.dueDate ?? item.businessDate;
        return (!from || day >= from) && (!to || day <= to);
      });
    return ok({
      items: sorted.map((item) => ({
        partyId: item.partyId,
        partyName: item.partyName,
        partyType: item.partyType,
        farmId: item.farmId,
        farmName: item.farmName,
        amount: Math.abs(item.amount),
        lastMovementDate: item.lastMovementDate,
        ageBucket: item.ageBucket,
        overdueDays: item.overdueDays,
        schedule: item.schedule,
      })),
      total: shown.reduce((sum, item) => sum + Math.abs(item.amount), 0),
      types: [...new Set(sideRows.map((item) => item.partyType))],
      range:
        from || to
          ? {
              amount: Math.abs(inRange.reduce((sum, item) => sum + item.remaining, 0)),
              count: inRange.length,
            }
          : null,
    });
  }),

  // AC-9 `GET /v1/balances/{partyId}?farmId` (S9:176): the party's open items; summary names (inferred, AN-104).
  http.get(`${v1}/balances/:partyId`, ({ request, params: path }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const farmId = params(request).get('farmId');
    const found = balanceRows(scoped.map((farm) => farm.id)).find(
      (item) => item.partyId === path.partyId && (!farmId || item.farmId === farmId),
    );
    if (!found) return apiError(404, 'NOT_FOUND', 'No open balance');
    const sign = found.amount > 0 ? 1 : -1;
    const opening = found.items.find((item) => item.kind === 'OPENING');
    const open = found.items.filter((item) => item.kind !== 'OPENING' && item.remaining * sign > 0);
    const today = todayIso();
    return ok({
      partyId: found.partyId,
      partyName: found.partyName,
      partyType: found.partyType,
      farmId: found.farmId,
      farmName: found.farmName,
      amount: Math.abs(found.amount),
      lastMovementDate: found.lastMovementDate,
      ageBucket: found.ageBucket,
      opening: opening
        ? { amount: Math.abs(opening.amount), remaining: Math.abs(opening.remaining) }
        : null,
      salesTotal: found.items
        .filter((item) => item.kind === 'SALE')
        .reduce((sum, item) => sum + item.amount, 0),
      paymentsIn: found.paid
        .filter((item) => item.status !== 'VOID' && item.direction === 'IN')
        .reduce((sum, item) => sum + item.amount, 0),
      items: open
        .toSorted((a, b) => b.businessDate.localeCompare(a.businessDate))
        .map((item) => ({
          id: item.id,
          kind: item.kind,
          docNo: item.docNo,
          businessDate: item.businessDate,
          dueDate: item.dueDate,
          description: item.description,
          quantityGram: item.quantityGram,
          remaining: Math.abs(item.remaining),
          overdueDays: overdueDays(item, today),
        })),
    });
  }),
  // AN-96 (inferred path): what the payment modal shows before the save; nothing is written.
  http.post(`${v1}/payments/preview`, async ({ request }) => {
    const denied = guard(request, WAGE_PAYERS);
    if (denied) return denied;
    const body = paymentPreviewBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId, partyId, categoryId, direction, amount, targets } = body.data;
    if (!inUserScope(request, farmId)) return outOfScope();
    const payee = payeeOf(farmId, partyId, categoryId);
    if (!payee) return fieldError(categoryId ? 'categoryId' : 'partyId', '3.9.5-payee');
    return ok(previewOf(payee, direction, amount, targets));
  }),

  // AC-4 (S9:174): a party payment, one receipt with its targets (owner §24 Q2 a).
  http.post(`${v1}/payments`, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = paymentBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const payee = payeeOf(body.data.farmId, body.data.partyId, undefined);
    if (!payee) return fieldError('partyId', '3.9.5-payee');
    return recordPayment(request, payee, body.data);
  }),

  // AC-7 (W2): a worker category's wage debt; Menecer too.
  http.post(`${v1}/payments/wages`, async ({ request }) => {
    const denied = guard(request, WAGE_PAYERS);
    if (denied) return denied;
    const body = wagePaymentBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { categoryId, ...data } = body.data;
    const payee = payeeOf(data.farmId, undefined, categoryId);
    if (!payee) return fieldError('categoryId', '3.9.5-payee');
    return recordPayment(request, payee, { ...data, partyId: categoryId, direction: 'OUT' });
  }),

  // FN-5 / AC-9a (S9:52): the receipt stays struck; its kassa and balance effects go back.
  http.post(`${v1}/payments/:id/cancel`, async ({ request, params: path }) => {
    const denied = guard(request, WAGE_PAYERS);
    if (denied) return denied;
    const payment = db.payments.find((item) => item.id === path.id);
    if (!payment || !inUserScope(request, payment.farmId)) {
      return apiError(404, 'NOT_FOUND', 'No such payment');
    }
    if (userFromRequest(request)?.role === 'MANAGER' && payment.partyKind !== 'WAGE') {
      return apiError(403, 'FORBIDDEN', 'Role not allowed');
    }
    const body = cancelBody.safeParse(await request.json());
    if (!body.success || body.data.reason.trim().length < 3) return fieldError('reason');
    if (payment.status === 'VOID') return apiError(409, 'STALE_UPDATE', 'Already void');
    if (isLocked(payment.farmId, payment.businessDate)) return locked();
    const balance = kassaOf(payment.farmId);
    // A collected payment whose cash is spent cannot go back: the kassa would drop below zero (R-01).
    if (payment.direction === 'IN' && payment.amount > balance) {
      return apiError(409, 'OVERDRAFT', 'Payment cash is spent', {
        rule: 'R-01',
        details: { balance },
      });
    }
    const voided: Payment = { ...payment, status: 'VOID', voidReason: body.data.reason.trim() };
    db.payments = db.payments.map((item) => (item.id === payment.id ? voided : item));
    return ok(voided);
  }),
  // AN-96 (inferred path): the source kassa and its overdraft before the save; nothing is written.
  http.post(`${v1}/cash-operations/preview`, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = cashOpPreviewBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { op, farmId, counterFarmId, amount } = body.data;
    const farms = [farmId, ...(counterFarmId ? [counterFarmId] : [])];
    if (!farms.every((id) => inUserScope(request, id))) return outOfScope();
    const cash = kassaOf(farmId);
    return ok({
      cashBalance: cash,
      overdraft: isCashOut(op) && amount !== undefined && amount > cash ? { balance: cash } : null,
    });
  }),

  // FN-3 (PFn:89, S9:44): one operation; a transfer moves both kassas.
  http.post(`${v1}/cash-operations`, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = cashOpBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { data } = body;
    const retry = db.cashOperations.find(
      (item) => item.id === db.createdByClient.get(data.clientUuid),
    );
    if (retry) return ok(retry, 201);
    const violation = cashOpViolation(request, data);
    if (violation) return violation;
    // `KS-` numbers run on from the seed (one series per organisation).
    const sequence = String(db.cashOperations.length + 1).padStart(3, '0');
    const operation: CashOperation = {
      id: `ks-${sequence}`,
      farmId: data.farmId,
      docNo: `KS-${sequence}`,
      op: data.op,
      counterFarmId: data.op === 'TRANSFER' ? (data.counterFarmId ?? null) : null,
      debt: data.op === 'TRANSFER' && (data.debt ?? true),
      counterparty: data.counterparty?.trim() || null,
      amount: data.amount,
      businessDate: data.businessDate,
      note: data.note?.trim() || null,
      assignedById: data.assignedById ?? null,
      executedById: data.executedById ?? null,
      status: 'CONFIRMED',
      voidReason: null,
      createdAt: new Date().toISOString(),
    };
    db.cashOperations = [...db.cashOperations, operation];
    db.createdByClient.set(data.clientUuid, operation.id);
    return ok(operation, 201);
  }),

  // FN-5 (S9:45): the operation leaves the kassa and the book; a transfer needs both farms in scope.
  http.post(`${v1}/cash-operations/:id/cancel`, async ({ request, params: path }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const operation = db.cashOperations.find((item) => item.id === path.id);
    if (!operation || !inUserScope(request, operation.farmId)) {
      return apiError(404, 'NOT_FOUND', 'No such operation');
    }
    if (operation.counterFarmId && !inUserScope(request, operation.counterFarmId))
      return outOfScope();
    const body = cancelBody.safeParse(await request.json());
    if (!body.success || body.data.reason.trim().length < 3) return fieldError('reason');
    if (operation.status === 'VOID') return apiError(409, 'STALE_UPDATE', 'Already void');
    const farms = [operation.farmId, ...(operation.counterFarmId ? [operation.counterFarmId] : [])];
    if (farms.some((farmId) => isLocked(farmId, operation.businessDate))) return locked();
    // Money that came in (an opening, a cash in, a transfer's receiving side) may be spent already (R-01).
    const receiver =
      operation.op === 'TRANSFER'
        ? operation.counterFarmId
        : isCashOut(operation.op)
          ? null
          : operation.farmId;
    if (receiver && operation.amount > kassaOf(receiver)) {
      return apiError(409, 'OVERDRAFT', 'Operation cash is spent', {
        rule: 'R-01',
        details: { balance: kassaOf(receiver), farmId: receiver },
      });
    }
    const voided: CashOperation = {
      ...operation,
      status: 'VOID',
      voidReason: body.data.reason.trim(),
    };
    db.cashOperations = db.cashOperations.map((item) => (item.id === operation.id ? voided : item));
    return ok(voided);
  }),
];
