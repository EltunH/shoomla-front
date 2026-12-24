import { HttpResponse } from 'msw';
import { http } from '../journal';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import type { PaySchedule, WorkEntryRecord as WorkEntry, WorkerCategoryRecord } from '../fieldWork';
import type { Party } from '@/features/registry';
import {
  cashbookKindOf,
  cashbookKindSchema,
  writeOffCategorySchema,
  type CashbookRow,
  type InterFarmPair,
  type ShipmentFigures,
} from '@/features/finance';
import type { ApiSchemas } from '@/shared/api';
import { env } from '@/shared/config/env';
import {
  formatDate,
  formatKg,
  formatManat,
  formatMoney,
  formatOrdinalAz,
  formatPerKg,
} from '@/shared/lib/format';
import { attendanceReport, type AttendanceSheet } from '../attendance';
import { nextFinanceDocNo } from '../financeDocNo';
import { masked, moneyOk } from '../financeMoney';
import { db, isLive, type FieldMaterial } from '../db';
import type { StorageLot } from '../finance';
import { isDepositTaken, taraCalc } from '../tara';
import {
  crewText,
  EMPLOYEES,
  staffName,
  staffNameOf,
  TASK_TYPES,
  WORKER_CATEGORIES,
} from '../fieldWork';
import { todayIso } from '@/features/plantings';
import {
  event as financeEvent,
  activeOpenings,
  allocate,
  cashBalance,
  cashShortfall,
  type CashOperation,
  type ExpenseLine,
  FINANCE_CATEGORIES,
  type FinanceEvent,
  type OpeningBalance,
  partyItems,
  type PartyItem,
  type Payment,
} from '../finance';
import { FARM_SETTINGS, FARMS, PRODUCTS, settingOf, STAMP, USERS } from '../fixtures';
import { parcelFigures } from '../land';
import { MACHINES } from '../machinery';
import { lineValue, materialOf, MATERIALS } from '../materials';
import { harvestDoneOn, SEASON_MAYA, VARIETIES, withCounts } from '../plantings';
import { apiError, noCashGrant, noContent, ok, page, paged } from '../respond';
import {
  askedFarmId,
  deleteRefusal,
  guard,
  heldFarmsOf,
  holdsFarm,
  userFromRequest,
  seesMoney,
} from '../session';
import { unitTexts } from '../units';
import { cashUsersOf } from '../users';
import { recountAfter, taraMoveBody, taraMoveRefusal, writeTaraMove } from './tara';

// Mock of the finance reads (PLAN-finance FN-8, 3.09 S9:170-177; FINANCE_SPEC section 4). Names beyond the quoted
// `description` / `what` of the cashbook are (inferred, AN-105); the all-farms total and the last kassa count are
// NOT IN BACKEND YET (AN-117, AN-101).
const v1 = `${env.apiBaseUrl}/v1`;
/** FINANCE READ (S8:52-68): Aqronom and Operator see no finance. */
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
/** Payments and their voids (AC-4, AC-7): Sahib, Mühasib; Menecer only wage debts (owner Q3). */
export const WRITERS: readonly Role[] = ['OWNER', 'ACCOUNTANT'];
const WAGE_PAYERS: readonly Role[] = [...WRITERS, 'MANAGER'];
/** A store material written off is a Materials write (BE `disposal.controller.ts`). */
const STOCK_WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];

const params = (request: Request) => new URL(request.url).searchParams;
const farmName = (farmId: string | null) => FARMS.find((farm) => farm.id === farmId)?.name ?? '';
// An employee, or a system user picked as «(siz)» in the person lists (P:15408-15416; driver gate G-9).
const personName = (id: string | null) =>
  staffNameOf(id) ?? USERS.find((user) => user.id === id)?.name ?? null;
const partyName = (id: string | null) => db.parties.find((party) => party.id === id)?.name ?? null;
/** A receipt's payee: the registry party, or the worker category of a wage payment. */
const payeeName = (payment: Pick<Payment, 'partyId' | 'partyKind'>) =>
  payment.partyKind === 'WAGE'
    ? (WORKER_CATEGORIES.find((item) => item.id === payment.partyId)?.name ?? '')
    : (partyName(payment.partyId) ?? '');

/**
 * The farms a read covers: the asked one, or every farm the user holds («Bütün bağlar», AN-117; an Owner over the whole
 * organisation holds its `farms`, not every demo farm: BG6 G-18); null = a farm outside the scope (403
 * `FORBIDDEN_SCOPE`).
 */
const farmsOf = heldFarmsOf;
const outOfScope = () => apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
/** R-26 persons: an active employee of one of the farms (S9:91). */
const isEmployee = (id: string | null | undefined, farmIds: string[]) =>
  EMPLOYEES.some((item) => item.id === id && farmIds.includes(item.farmId) && item.active);

export const kassaOf = (farmId: string) =>
  cashBalance(farmId, {
    operations: db.cashOperations,
    events: db.financeEvents,
    purchases: db.purchases,
    payments: db.payments,
    taraMoves: db.taraMoves,
  });

/** The void of an inflow of `amount` booked on `day`, checked as the backend does (R-01, Z-06): the block, or null. */
const voidShortfall = (farmId: string, amount: number, day: string) =>
  cashShortfall(
    farmId,
    amount,
    day,
    {
      operations: db.cashOperations,
      events: db.financeEvents,
      purchases: db.purchases,
      payments: db.payments,
      taraMoves: db.taraMoves,
    },
    todayIso(),
  );
/** The backend's 409 of that block (`cash-balance.service.ts:46-56`): OVERDRAFT or HARD_CAP_RETRO with its figures. */
const shortfallError = ({ code, ...details }: NonNullable<ReturnType<typeof voidShortfall>>) =>
  apiError(409, code, 'The void would take the cash below zero', { rule: 'R-01', details });
/** A sale paid in cash takes its money back out of the kassa on its void. */
const eventShortfall = (event: FinanceEvent) =>
  event.kind === 'INCOME' && event.payment === 'PAID'
    ? voidShortfall(event.farmId, event.amount, event.businessDate)
    : null;

/** A cashbook row: the backend's `CashbookLineResponseDTO` + the pending extras (BR-63, AN-169) + the farm and order. */
type BookRow = CashbookRow & { farmId: string; createdAt: string };
type RowSeed = Pick<
  CashbookRow,
  'source' | 'id' | 'docNo' | 'businessDate' | 'what' | 'direction' | 'amount' | 'description'
> & { farmId: string; createdAt: string } & Partial<
    Pick<
      CashbookRow,
      | 'status'
      | 'voidReason'
      | 'partyName'
      | 'assignedByName'
      | 'executedByName'
      | 'note'
      | 'link'
      | 'isDeposit'
    >
  >;
const row = (seed: RowSeed): BookRow => ({
  status: 'CONFIRMED',
  voidReason: null,
  partyName: null,
  assignedByName: null,
  executedByName: null,
  note: null,
  link: null,
  isDeposit: false,
  ...seed,
});
/**
 * The backend's `description`: the row's words joined by « · » (party or payee, the other farm of a transfer, category,
 * product, material, a payment's people, note; BE cashbook-line-response.dto.ts:43-48).
 */
const words = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');
/** The backend's names of the rows, which `q` also finds (BE cashbook-kind-label.constant.ts) + the tara deposit. */
const WHAT_AZ: Record<string, string> = {
  OPENING: 'Açılış qalığı',
  CASH_IN: 'Mədaxil',
  CASH_OUT: 'Məxaric',
  OWNER_WITHDRAWAL: 'Sahibkar çıxışı',
  TRANSFER: 'Köçürmə',
  EXPENSE: 'Məsrəf',
  CAPEX: 'Sərmayə',
  INCOME: 'Satış',
  PURCHASE: 'Anbar alışı',
  CASH_COUNT: 'Kassa sayımı',
  TARA_DEPOSIT: 'Tara depoziti',
};
const nameOfRow = (item: BookRow) =>
  item.source === 'PAYMENT'
    ? item.direction === 'IN'
      ? 'Ödəniş alındı'
      : 'Borc ödənildi'
    : (WHAT_AZ[item.what] ?? item.what);

/**
 * AN-169: the record a targeted receipt names first (P:9383-9388): a sale with its current remainder from the party
 * ledger, an expense / capex record, or a credit purchase.
 */
function receiptLink(payment: Payment): CashbookRow['link'] {
  const target = payment.targets[0];
  if (!target) return null;
  const event = db.financeEvents.find((item) => item.id === target);
  if (event) {
    const isSale = event.kind === 'INCOME';
    const item = isSale
      ? balanceRows([event.farmId])
          .flatMap((row) => row.items)
          .find((entry) => entry.id === target)
      : undefined;
    return {
      docNo: event.docNo,
      kind: isSale ? 'SALE' : event.kind === 'CAPEX' ? 'CAPEX' : 'EXPENSE',
      title: isSale
        ? (event.product ?? '')
        : (FINANCE_CATEGORIES.find((entry) => entry.id === event.categoryId)?.name ?? ''),
      note: isSale ? null : event.note,
      quantityGram: isSale ? event.quantityGram : null,
      quantityMilli: null,
      unit: null,
      unitPrice:
        isSale && event.quantityGram
          ? Math.round((event.amount * 1000) / event.quantityGram)
          : null,
      total: event.amount,
      businessDate: event.businessDate,
      remaining: isSale ? Math.max(0, item?.remaining ?? 0) : null,
    };
  }
  const purchase = db.purchases.find((item) => item.id === target);
  if (!purchase) return null;
  const material = materialOf(purchase.materialId);
  return {
    docNo: purchase.docNo,
    kind: 'PURCHASE',
    title: material?.name ?? '',
    note: null,
    quantityGram: null,
    quantityMilli: purchase.quantityMilli,
    unit: material?.unit ?? null,
    unitPrice: purchase.unitPrice ?? null,
    total: purchase.amount ?? 0,
    businessDate: purchase.businessDate,
    remaining: null,
  };
}

/** The cashbook rows a farm scope, kind and search show (FN-8, AN-105). */
function cashbookFiltered(farmIds: string[], kind: string | null, search: string) {
  const q = search.trim().toLocaleLowerCase('az');
  return cashbook().filter(
    (item) =>
      farmIds.includes(item.farmId) &&
      (!kind || cashbookKindOf(item) === kind) &&
      (!q ||
        [nameOfRow(item), item.description, item.docNo, item.partyName ?? '', item.note ?? '']
          .join(' ')
          .toLocaleLowerCase('az')
          .includes(q)),
  );
}

/**
 * The cashbook like `GET /v1/accounts/cashbook` (FN-8, D-22; BW8j1 the backend's `CashbookLineResponseDTO`): every live
 * cash movement of the farm, a transfer as a row on each farm (the operation's id on both), `what` and `description`
 * as the backend builds them. Void events and operations are gone from the kassa and from the book; void payment
 * receipts stay struck (17e, the mock's pending extra `status`, BR-63). Newest first.
 */
function cashbook(): BookRow[] {
  const operations = db.cashOperations.filter((op) => op.status !== 'VOID');
  const rows = operations.flatMap((op): BookRow[] => {
    const base = {
      id: op.id,
      businessDate: op.businessDate,
      docNo: op.docNo,
      assignedByName: personName(op.assignedById),
      executedByName: personName(op.executedById),
      note: op.note,
      createdAt: op.createdAt,
    };
    if (op.op === 'COUNT') {
      // A count's difference: in a surplus or a match, out a shortage; its reason is the note (BE dto `what`).
      return [
        row({
          ...base,
          source: 'CASH_COUNT',
          farmId: op.farmId,
          what: 'CASH_COUNT',
          direction: op.amount < 0 ? 'OUT' : 'IN',
          amount: Math.abs(op.amount),
          description: words(op.note),
        }),
      ];
    }
    if (op.op === 'TRANSFER') {
      return [
        row({
          ...base,
          source: 'CASH_OPERATION',
          farmId: op.farmId,
          what: 'TRANSFER',
          direction: 'OUT',
          amount: op.amount,
          description: words(farmName(op.counterFarmId), op.note),
        }),
        row({
          ...base,
          source: 'CASH_OPERATION',
          farmId: op.counterFarmId ?? op.farmId,
          what: 'TRANSFER',
          direction: 'IN',
          amount: op.amount,
          description: words(farmName(op.farmId), op.note),
        }),
      ];
    }
    const party = partyName(op.partyId ?? null) ?? op.counterparty;
    return [
      row({
        ...base,
        source: 'CASH_OPERATION',
        farmId: op.farmId,
        what: op.op,
        direction: isCashOut(op.op) ? 'OUT' : 'IN',
        amount: op.amount,
        description: words(party, op.note),
        partyName: party,
      }),
    ];
  });
  for (const item of db.financeEvents) {
    if (item.status === 'VOID' || item.payment !== 'PAID') continue;
    const category = FINANCE_CATEGORIES.find((entry) => entry.id === item.categoryId)?.name ?? '';
    const party = partyName(item.partyId);
    const isIncome = item.kind === 'INCOME';
    rows.push(
      row({
        source: 'FIN_EVENT',
        id: item.id,
        farmId: item.farmId,
        businessDate: item.businessDate,
        what: item.kind,
        direction: isIncome ? 'IN' : 'OUT',
        amount: item.amount,
        description: words(party, isIncome ? null : category, item.product, item.note),
        docNo: item.docNo,
        partyName: party,
        assignedByName: personName(item.assignedById),
        executedByName: personName(item.paidById),
        note: item.note,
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
        source: 'FIN_EVENT',
        id: item.id,
        farmId: item.farmId,
        businessDate: item.businessDate,
        what: 'PURCHASE',
        direction: 'OUT',
        amount: item.amount ?? 0,
        description: words(party, material),
        docNo: item.docNo,
        partyName: party,
        assignedByName: personName(item.assignedById),
        executedByName: personName(item.paidById),
        note: material,
        createdAt: item.createdAt,
      }),
    );
  }
  // A tara deposit the kassa booked (BR-50, owner Q460 a; row name Q467 d): no void of its own, a receipt is put
  // right by a counter receipt. The backend books none yet: `what` TARA_DEPOSIT is the mock's pending row.
  for (const move of db.taraMoves) {
    if (!move.depositKassa || !move.depozit) continue;
    const isIn = isDepositTaken(move.kind);
    const party = (isIn ? move.to : move.from)?.slice(2) ?? null;
    rows.push(
      row({
        source: 'CASH_OPERATION',
        id: `tara-deposit-${move.id}`,
        farmId: move.depositKassa.farmId,
        businessDate: move.date,
        what: 'TARA_DEPOSIT',
        direction: isIn ? 'IN' : 'OUT',
        amount: move.depozit,
        description: words(party, move.note),
        docNo: move.id,
        partyName: party,
        executedByName: personName(move.depositKassa.personId),
        note: move.note || null,
        createdAt: move.createdAt,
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
        source: 'PAYMENT',
        id: item.id,
        farmId: item.farmId,
        businessDate: item.businessDate,
        what: item.partyKind === 'WAGE' ? 'WAGE' : 'PARTY',
        direction: isIn ? 'IN' : 'OUT',
        amount: item.amount,
        description: words(party, assigned, executed, item.note),
        docNo: item.docNo,
        partyName: party,
        assignedByName: assigned,
        executedByName: executed,
        note: item.note,
        status: item.status,
        voidReason: item.voidReason,
        link: receiptLink(item),
        // The beh of a nisyə sale is its automatic receipt «Beh — GS-n» (R-37), as the prototype reads it (P:9389).
        isDeposit: /beh/i.test(item.note ?? ''),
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
export function balanceRows(farmIds: string[]) {
  const today = todayIso();
  const ledger = {
    events: db.financeEvents,
    purchases: db.purchases,
    openings: [...db.partyOpenings, ...activeOpenings(db.openingBalances)],
  };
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

const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);

/**
 * Due day of a wage line under its category's own schedule (AN-254; BE `wage_due_on_category`,
 * 1790392800000-CreateWageDueOn.ts:27-35): every N days, the first pay day on or after the work day counted from the
 * first one; weekdays, the first such weekday on or after it.
 */
function ownDue(day: string, schedule: PaySchedule) {
  if (schedule.mode === 'EVERY_N') {
    const gap = Math.round((Date.parse(day) - Date.parse(schedule.startDate)) / DAY_MS);
    return addDays(
      schedule.startDate,
      Math.max(0, Math.ceil(gap / schedule.everyDays)) * schedule.everyDays,
    );
  }
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  return addDays(day, Math.min(...schedule.weekdays.map((item) => (item - weekday + 7) % 7)));
}

/** A crew's pay period: its own override (owner Q707 a, AN-378) or the farm's general one. */
const payPeriodOf = (category: WorkerCategoryRecord) =>
  category.payPeriod ?? settingOf(category.farmId, 'payPeriod');

/** openapi `PayrollWageGroupDTO.schedule`: the category's own schedule, else its period (Q707 a) with the pay day. */
export const apiPayScheduleOf = (category: WorkerCategoryRecord) =>
  category.schedule?.mode === 'WEEKDAYS'
    ? { weekdays: category.schedule.weekdays }
    : category.schedule?.mode === 'EVERY_N'
      ? { everyDays: category.schedule.everyDays, startOn: category.schedule.startDate }
      : { period: payPeriodOf(category), weekday: settingOf(category.farmId, 'payDay') };

/** A wage line's due day: the category's own schedule (AN-254) wins over its period (Q707 a, P:7799). */
const wageDueOf = (day: string, category: WorkerCategoryRecord) =>
  category.schedule
    ? ownDue(day, category.schedule)
    : generalDue(day, category.farmId, payPeriodOf(category));

/**
 * Due day of a wage line under the orchard's general schedule of «Tənzimləmələr» (R-38, `paySchedDueOf` P:7799-7807;
 * AN-103, AN-272): weekly = the next pay weekday on or after the work day; 2-weekly = that day, a week later in an odd
 * week of the year; monthly = the month's last day. A crew's own period (Q707 a) replaces the farm's.
 */
function generalDue(day: string, farmId: string, period = settingOf(farmId, 'payPeriod')) {
  const date = new Date(`${day}T12:00:00Z`);
  if (period === 'MONTHLY') {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0))
      .toISOString()
      .slice(0, 10);
  }
  const due = new Date(date);
  due.setUTCDate(date.getUTCDate() + ((settingOf(farmId, 'payDay') - date.getUTCDay() + 7) % 7));
  const week = Math.floor(
    (due.getTime() - Date.UTC(due.getUTCFullYear(), 0, 1, 12)) / (7 * DAY_MS),
  );
  if (period === 'BIWEEKLY' && week % 2 === 1) due.setUTCDate(due.getUTCDate() + 7);
  return due.toISOString().slice(0, 10);
}

/**
 * Wage debts per worker category (`/v1/balances/wages`, W2): completed day-wage lines left «veriləcək» (PAYABLE).
 * Piece-pay amounts join with the Məsrəf auto rows in 17g.
 */
export function wageRows(farmIds: string[], today: string) {
  const payable = db.workEntries.filter(
    (entry) =>
      farmIds.includes(entry.farmId) &&
      // A yarımçıq close books the wage too (P:15238, P:8209; Maya wage gate G-5).
      (entry.status === 'COMPLETED' || entry.status === 'PARTIAL') &&
      entry.wageStatus === 'PAYABLE' &&
      (entry.wageShare ?? 0) > 0,
  );
  return WORKER_CATEGORIES.filter((category) => farmIds.includes(category.farmId)).flatMap(
    (category) => {
      const booked: PartyItem[] = payable
        .filter((entry) => entry.crew[0]?.categoryId === category.id)
        .map((entry) => {
          // The record's date (its own after a date fix, AN-108) sets its pay day (`paySchedDueOf(r.date)`, P:9248).
          const day = wageDateOf(entry.id, entry);
          return {
            id: entry.id,
            kind: 'WAGE' as const,
            // Named by its finance record and «{category} · {note}», the note «Avto — {Sİ} {task} ({kvartal})»
            // (P:15192, P:16034; F3 gate G-9).
            docNo: entry.wageDocNo ?? entry.docNo,
            businessDate: day,
            dueDate: wageDueOf(day, category),
            // The breakdown cuts the note at 64 (P:16027).
            description: `${categoryName(`fc-${entry.farmId}-${entry.isCapex ? 'orchard-planting-labour' : 'labour'}`)} · ${wageNote(entry).slice(0, 64)}`,
            quantityGram: null,
            amount: -(entry.wageShare ?? 0),
            remaining: -(entry.wageShare ?? 0),
          };
        })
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
            period: payPeriodOf(category),
            nextDue: nextDue ?? wageDueOf(today, category),
          },
          payPeriod: payPeriodOf(category),
          items,
          paid,
        },
      ];
    },
  );
}

/** A crew's open wage lines due by today (`/finance/payroll-today`; the wage pay day alert). */
export const wageDue = (crew: ReturnType<typeof wageRows>[number], today: string) =>
  crew.items.flatMap((item) => {
    const dueOn = item.dueDate ?? item.businessDate;
    return item.kind === 'WAGE' && item.remaining < 0 && dueOn <= today
      ? [{ open: -item.remaining, dueOn }]
      : [];
  });

/** «Bu gün» rows (AN-103): a party's items due today or earlier, capped at its open balance; shared by the summary. */
export function dueRows(rows: ReturnType<typeof balanceRows>, side: 1 | -1) {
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

/** The registry parties' balance rows (openapi `PartyType`); employees and crews have their own reads (BW8j2). */
const PARTY_TYPES: readonly string[] = ['CUSTOMER', 'SUPPLIER', 'LANDOWNER'];
const partyBalanceRows = (farmIds: string[]) =>
  balanceRows(farmIds).filter((row) => PARTY_TYPES.includes(row.partyType));

/** The credits still owed to the farms, record by record, oldest first (`/balances/nisye`; the nisyə alerts). */
export function nisyeRows(farmIds: string[]) {
  const today = todayIso();
  return partyBalanceRows(farmIds)
    .filter((row) => row.partyType === 'CUSTOMER' && row.amount > 0)
    .flatMap((row) =>
      row.items
        .filter((item) => (item.kind === 'SALE' || item.kind === 'OPENING') && item.remaining > 0)
        .map((item) => ({
          ...receivableCover(item, today),
          partyId: row.partyId,
          partyName: row.partyName,
          farmId: row.farmId,
        })),
    )
    .toSorted((a, b) => a.businessDate.localeCompare(b.businessDate));
}

/** The monthly employees of the farms with a non-zero balance (the mock books them as ledger parties, AN-126). */
export function employeeBalanceRows(farmIds: string[]) {
  const rows = balanceRows(farmIds);
  return EMPLOYEES.filter((person) => farmIds.includes(person.farmId))
    .flatMap((person) => {
      const row = rows.find((item) => item.partyId === person.id && item.farmId === person.farmId);
      return row && row.amount !== 0 ? [{ person, amount: row.amount, items: row.items }] : [];
    })
    .toSorted((a, b) => staffName(a.person).localeCompare(staffName(b.person), 'az'));
}

/** What a party owes by the age of each open record (openapi `AgingTotalsResponseDTO`). */
function agingOf(open: PartyItem[], today: string) {
  const sum = (bucket: (typeof AGE_BUCKETS)[number]) =>
    open
      .filter((item) => item.remaining > 0 && bucketOf(item.businessDate, today) === bucket)
      .reduce((total, item) => total + item.remaining, 0);
  return {
    age0To30: sum('AGE_0_30'),
    age31To60: sum('AGE_31_60'),
    age61To90: sum('AGE_61_90'),
    ageOver90: sum('AGE_OVER_90'),
  };
}

/** An open receivable as openapi `ReceivableCoverResponseDTO` / `OpenCreditResponseDTO` read it. */
function receivableCover(item: PartyItem, today: string) {
  const overdue = overdueDays(item, today);
  return {
    kind: item.kind === 'OPENING' ? ('OPENING' as const) : ('EVENT' as const),
    id: item.id,
    docNo: item.docNo,
    businessDate: item.businessDate,
    amount: item.amount,
    covered: item.amount - item.remaining,
    open: item.remaining,
    ageDays: Math.max(0, daysSince(item.businessDate, today)),
    bucket: bucketOf(item.businessDate, today),
    dueDate: item.dueDate,
    overdueDays: item.remaining > 0 ? overdue : null,
    dueToday: item.remaining > 0 && item.dueDate === today,
  };
}

/** One page of rows as the backend pages a list (`page`, `limit` ≤ 100). */
function pageOfRows(rows: unknown[], query: URLSearchParams) {
  const pageNumber = Math.max(1, Number(query.get('page') ?? 1));
  const limit = Math.min(100, Math.max(1, Number(query.get('limit') ?? 20)));
  const start = (pageNumber - 1) * limit;
  return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
}

/**
 * AN-147 (pending): a party that is not a customer holding our advance (P:12802-12817): what we paid it, what came
 * back, its owed records the advance covered (newest first), the opening record and its open credit income; null
 * otherwise.
 */
function advanceOf(found: ReturnType<typeof balanceRows>[number]) {
  if (found.partyType === 'CUSTOMER' || found.amount <= 0) return null;
  const live = found.paid.filter((item) => item.status !== 'VOID');
  const sum = (list: { amount: number }[]) =>
    list.reduce((total, item) => total + Math.abs(item.amount), 0);
  const out = live.filter((item) => item.direction === 'OUT');
  const back = live.filter((item) => item.direction === 'IN');
  // Owed records: expense / Sərmayə rows, credit purchases and a crew's wage lines (gate F3 G-1).
  const records = found.items.filter(
    (item) => item.kind === 'EVENT' || item.kind === 'PURCHASE' || item.kind === 'WAGE',
  );
  // Coverage like the prototype's `_debtAlloc` (P:9100-9109): a pool of what was paid on them (Σ − what is still
  // owed on the balance) covers the records oldest first (gate F3 G-2).
  let pool = sum(records) - Math.max(0, -found.amount);
  const covered = new Map(
    records
      .toSorted((a, b) => a.businessDate.localeCompare(b.businessDate))
      .map((item) => {
        const amount = Math.abs(item.amount);
        const used = Math.max(0, Math.min(pool, amount));
        pool -= used;
        return [item.id, used === amount ? 'FULL' : used > 0 ? 'PART' : 'OPEN'] as const;
      }),
  );
  const opening = found.items
    .filter((item) => item.kind === 'OPENING')
    .reduce((total, item) => total + item.amount, 0);
  // The party's unpaid credit income (BE balance.service.ts:666-683): alone it is a debt to us, not an advance.
  const creditIncome = found.amount - (sum(out) - sum(back) - sum(records)) - opening;
  if (found.amount <= creditIncome) return null;
  return {
    paidOut: sum(out),
    paidOutCount: out.length,
    refunded: sum(back),
    refundedCount: back.length,
    owed: sum(records),
    owedCount: records.length,
    opening,
    creditIncome,
    // Newest first; on one date the later booked first (P:12809, gate F3 G-7).
    records: records
      .toReversed()
      .toSorted((a, b) => b.businessDate.localeCompare(a.businessDate))
      .map((item) => {
        const event = db.financeEvents.find((entry) => entry.id === item.id);
        const purchase = db.purchases.find((entry) => entry.id === item.id);
        const work = db.workEntries.find((entry) => entry.id === item.id);
        return {
          id: item.id,
          // A wage line is named by its finance record (the Məsrəf row), like the prototype «MS-117».
          docNo: work?.wageDocNo ?? item.docNo,
          businessDate: item.businessDate,
          description: event
            ? (FINANCE_CATEGORIES.find((entry) => entry.id === event.categoryId)?.name ?? '')
            : purchase
              ? (materialOf(purchase.materialId)?.name ?? '')
              : // A wage line: its finance record's category (Əmək, or set-up labour booked as Sərmayə).
                work
                ? categoryName(
                    `fc-${work.farmId}-${work.isCapex ? 'orchard-planting-labour' : 'labour'}`,
                  )
                : item.description,
          amount: Math.abs(item.amount),
          coverage: covered.get(item.id) ?? ('OPEN' as const),
        };
      }),
  };
}

// ---- Payments `ÖD-` (AC-4..AC-9a, S9:174-180; FINANCE_SPEC 3.5, 3.6). openapi bodies (BW8j2): a party on
// `/payments` (`CreatePaymentRequestDTO`), a crew on `/payments/wages` (`CreateWagePaymentRequestDTO`; by category, the
// pending `categoryId` of owner Q556 re-decided b, BR-78), a monthly employee on `/payments/employees`. The preview is
// pending (BR-08, AN-96). The mock keeps one receipt store: `targets` = the debts named (event or opening ids),
// `executedById` = `paidById` (out) or `receivedById` (in). ----

const paymentTarget = z.object({
  eventId: z.string().optional(),
  openingId: z.string().optional(),
});
const paymentBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  direction: z.enum(['IN', 'OUT']),
  partyId: z.string(),
  businessDate: z.string(),
  amount: z.number().int(),
  assignedById: z.string().optional(),
  paidById: z.string().optional(),
  receivedById: z.string().optional(),
  note: z.string().max(200).optional(),
  targets: z.array(paymentTarget).default([]),
});
/** `POST /v1/payments/wages`: a crew's day-wage debt, always paid out (AC-7); `eventIds` when records are picked. */
const wagePaymentBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  businessDate: z.string(),
  amount: z.number().int(),
  assignedById: z.string(),
  paidById: z.string(),
  eventIds: z.array(z.string()).default([]),
  categoryId: z.string(),
  note: z.string().max(200).optional(),
});
/** `POST /v1/payments/employees`: a monthly employee's salary, or an advance (Owner / Accountant only). */
const employeePaymentBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  employeeId: z.string(),
  businessDate: z.string(),
  amount: z.number().int(),
  assignedById: z.string(),
  paidById: z.string(),
  eventIds: z.array(z.string()).default([]),
  note: z.string().max(200).optional(),
});
const paymentPreviewBody = z.object({
  farmId: z.string(),
  partyId: z.string().optional(),
  categoryId: z.string().optional(),
  /** A monthly employee (FF-g-1), as `POST /v1/payments/employees` names it. */
  employeeId: z.string().optional(),
  direction: z.enum(['IN', 'OUT']),
  amount: z.number().int().optional(),
  targets: z.array(z.string()).default([]),
  recordId: z.string().optional(),
});
/**
 * `VoidFinanceRequestDTO` of the kassa voids (BW8j1, D-j2): the row's farm (a transfer's either farm; another farm 404)
 * and a reason of 3 .. 200.
 */
// openapi `VoidFinanceRequestDTO` / `VoidPurchaseRequestDTO` / the cancels: reason maxLength 200 (owner Q572 a).
const voidBody = z.object({ farmId: z.string(), reason: z.string().max(200) });
const voidReasonFits = (reason: string) => reason.trim().length >= 3 && reason.trim().length <= 200;
/** The record's farm (FF-g-6, D-j2) and the new date. */
const businessDateBody = z.object({
  farmId: z.string().optional(),
  businessDate: z.iso.date(),
  lateReason: z.string().trim().min(3).max(200).optional(),
});
const partyFixBody = z.object({ farmId: z.string(), updatedAt: z.string(), partyId: z.string() });

/**
 * BR-98 (owner Q631 a, Q639 a): a typed-in credit record written without a party (a tara purchase, Q593 a) that no
 * payment names takes its party once; a salary names its employee instead.
 */
const takesParty = (event: FinanceEvent | undefined) =>
  event !== undefined &&
  event.status === 'CONFIRMED' &&
  event.payment === 'OWED' &&
  event.kind !== 'INCOME' &&
  event.partyId === null &&
  !event.docNo.startsWith('MW-') &&
  !db.payments.some((payment) => payment.status !== 'VOID' && payment.targets.includes(event.id));
/** The orchard's open party-less credit debt (OD-g-6 = Q648 b): Kassa «Verəcək — kənar» and the dashboard (Q674 b). */
const noPartyOwed = (farmId: string) =>
  db.financeEvents
    .filter((item) => item.farmId === farmId && takesParty(item))
    .reduce((sum, item) => sum + item.amount, 0);
/** Its date (BR-158 `lastDate`, BR-118): the newest businessDate of those open records; null when none. */
const noPartyLastDate = (farmId: string) =>
  db.financeEvents
    .filter((item) => item.farmId === farmId && takesParty(item))
    .reduce<string | null>(
      (last, item) => (last === null || item.businessDate > last ? item.businessDate : last),
      null,
    );

type Payee = { id: string; kind: Payment['partyKind']; farmId: string };

const fieldError = (field: string, rule?: string) =>
  apiError(422, 'VALIDATION', `Invalid ${field}`, {
    details: { field },
    ...(rule ? { rule } : {}),
  });

/** A day to come on a sale, other income or a lot: the backend names the farm's today, no field. */
const futureDay = () =>
  apiError(422, 'VALIDATION', 'The day has not come yet', {
    rule: '3.0.9-3',
    details: { today: todayIso() },
  });

const inUserScope = holdsFarm;

/** R-52: a money write on or before the farm's lock date answers 423. */
export const isLocked = (farmId: string, date: string) => {
  const lockDate = FARM_SETTINGS[farmId]?.lockDate ?? null;
  return lockDate !== null && date <= lockDate;
};
/** The R-52 answer for the first locked farm of the write (S16:176): `details{farmId, lockDate, field, date}`. */
export const locked = (farmIds: readonly string[], date: string, field = 'businessDate') => {
  const farmId = farmIds.find((id) => isLocked(id, date)) ?? farmIds[0] ?? '';
  return apiError(423, 'LOCKED', 'Period is locked', {
    rule: 'R-52',
    details: { farmId, lockDate: FARM_SETTINGS[farmId]?.lockDate ?? null, field, date },
  });
};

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
  recordId?: string,
) {
  const state = payeeState(payee, direction);
  const { items, minDate } = state;
  // Opened from one record: its remaining, never more than the party is owed on that side (P:9145, P:9152).
  const record = items.find((item) => item.id === recordId);
  const open = record ? Math.min(Math.abs(record.remaining), state.open) : state.open;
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

type PaymentData = {
  clientUuid: string;
  farmId: string;
  direction: Payment['direction'];
  amount: number;
  businessDate: string;
  /** The debts named first (event or opening ids). */
  targets: string[];
  assignedById?: string | undefined;
  paidById?: string | undefined;
  receivedById?: string | undefined;
  note?: string | undefined;
};

/** The receipt as openapi `PaymentResponseDTO` (BW8j2): the payee kind, who paid or received, the debts named. */
function paymentAnswer(payment: Payment) {
  const isStaff =
    payment.partyKind === 'PARTY' && EMPLOYEES.some((item) => item.id === payment.partyId);
  const isOut = payment.direction === 'OUT';
  const isUser = (id: string | null) => id !== null && USERS.some((user) => user.id === id);
  return {
    id: payment.id,
    createdAt: payment.createdAt,
    updatedAt: payment.createdAt,
    farmId: payment.farmId,
    docNo: payment.docNo,
    direction: payment.direction,
    payee: payment.partyKind === 'WAGE' ? 'WAGE' : isStaff ? 'EMPLOYEE' : 'PARTY',
    partyId: payment.partyKind === 'PARTY' && !isStaff ? payment.partyId : null,
    employeeId: isStaff ? payment.partyId : null,
    categoryId: payment.partyKind === 'WAGE' ? payment.partyId : null,
    isAdvance: false,
    businessDate: payment.businessDate,
    amount: payment.amount,
    assignedById: payment.assignedById,
    paidById: isOut ? payment.executedById : null,
    paidByUser: isOut && isUser(payment.executedById),
    receivedById: isOut ? null : payment.executedById,
    receivedByUser: !isOut && isUser(payment.executedById),
    note: payment.note,
    status: payment.status,
    voidReason: payment.voidReason,
    targets: payment.targets.map((id, index) => ({
      seq: index + 1,
      eventId: id.startsWith('op-') ? null : id,
      openingId: id.startsWith('op-') ? id : null,
      amount: null,
    })),
  };
}

/** One handler for party, wage and employee payments: same checks, order 403 → 422 → 423 → 409 (S8:199). */
function recordPayment(request: Request, payee: Payee, data: PaymentData) {
  const retry = db.payments.find((item) => item.id === db.createdByClient.get(data.clientUuid));
  if (retry) return moneyOk(request, paymentAnswer(retry), 201);
  if (!inUserScope(request, data.farmId)) return outOfScope();
  if (data.direction === 'OUT' && !seesMoney(request)) return outOfScope();
  const { items, open, minDate } = payeeState(payee, data.direction);
  // Menecer may pay a wage or an employee's debt, not more than it (S9:180; D26④: no advance from him).
  if (userFromRequest(request)?.role === 'MANAGER' && data.amount > open) {
    return apiError(403, 'FORBIDDEN_SCOPE', 'Over the debt', { details: { owed: open } });
  }
  if (data.amount <= 0) return fieldError('amount');
  if (data.businessDate > todayIso()) return futureDay();
  const picked = items.filter((item) => data.targets.includes(item.id));
  if (picked.length !== data.targets.length) return fieldError('targets', '3.9.5-target');
  const earliest = picked.at(-1)?.businessDate ?? minDate;
  if (earliest && data.businessDate < earliest) {
    return apiError(422, 'VALIDATION', 'Before the oldest open debt', {
      rule: 'B10',
      details: { field: 'businessDate', minDate: earliest },
    });
  }
  // R-26 v4: money in names who received it; money out who ordered it and who paid.
  const isOut = data.direction === 'OUT';
  const wanted = isOut ? ['assignedById', 'paidById'] : ['receivedById'];
  const named = (['assignedById', 'paidById', 'receivedById'] as const).filter(
    (field) => data[field] !== undefined,
  );
  const missing = wanted.find((field) => !named.some((item) => item === field));
  const extra = named.find((field) => !wanted.includes(field));
  if (missing ?? extra) return fieldError(missing ?? extra ?? 'paidById', 'R-26');
  if (isOut && !isEmployee(data.assignedById, [data.farmId])) {
    return fieldError('assignedById', 'R-26');
  }
  // The payer / receiver: an employee with the owner's grant or a system user of the farm's cash list (R-53, Y5).
  const executedById = (isOut ? data.paidById : data.receivedById) ?? '';
  const person = cashPersonRefusal(
    request,
    isOut ? 'paidById' : 'receivedById',
    executedById,
    data.farmId,
    data.direction,
    false,
  );
  if (person) return person;
  if (isLocked(data.farmId, data.businessDate)) return locked([data.farmId], data.businessDate);
  const balance = kassaOf(data.farmId);
  if (isOut && data.amount > balance) {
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
    executedById,
    note: data.note?.trim() || null,
    status: 'CONFIRMED',
    voidReason: null,
    createdAt: new Date().toISOString(),
  };
  db.payments = [...db.payments, payment];
  db.createdByClient.set(data.clientUuid, payment.id);
  return moneyOk(request, paymentAnswer(payment), 201);
}

// ---- Cash operations `KS-` (FN-3, FN-5; PFn:80-91, S9:44-90; FINANCE_SPEC 3.4). `debt` (Q51, AN-102),
// `counterparty` and the preview (AN-96, AN-119) are NOT IN BACKEND YET. ----

const CASH_OPS = ['OPENING', 'CASH_IN', 'CASH_OUT', 'OWNER_WITHDRAWAL', 'TRANSFER'] as const;
/** `CreateCashOperationRequestDTO` (openapi, BW8j1) + the pending `debt` of a transfer (BR-62a). */
const cashOpBody = z.object({
  op: z.enum(CASH_OPS),
  farmId: z.string(),
  counterFarmId: z.string().optional(),
  debt: z.boolean().optional(),
  amount: z.number().int(),
  businessDate: z.string(),
  partyId: z.string().optional(),
  assignedById: z.string().optional(),
  paidById: z.string().optional(),
  receivedById: z.string().optional(),
  note: z.string().optional(),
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
/**
 * AN-102 (prototype `interNet`, P:8142-8150): what one farm owes another, NET per pair, from the debt transfers - kassa
 * `TRANSFER` with `debt` and material `TR-` with a value. The sender is the creditor; a return is a transfer back.
 */
function interFarmPairs() {
  const gross = new Map<string, number>();
  const last = new Map<string, string>();
  const pairKey = (a: string, b: string) => [a, b].sort().join('|');
  const put = (creditor: string, debtor: string, amount: number, date: string) => {
    if (creditor === debtor || amount <= 0) return;
    gross.set(`${creditor}|${debtor}`, (gross.get(`${creditor}|${debtor}`) ?? 0) + amount);
    const key = pairKey(creditor, debtor);
    if ((last.get(key) ?? '') < date) last.set(key, date);
  };
  for (const op of db.cashOperations) {
    if (op.op === 'TRANSFER' && op.debt && op.status !== 'VOID' && op.counterFarmId) {
      put(op.farmId, op.counterFarmId, op.amount, op.businessDate);
    }
  }
  for (const transfer of db.transfers) {
    if (transfer.debt)
      put(transfer.fromFarmId, transfer.toFarmId, transfer.debt, transfer.businessDate);
  }
  const seen = new Set<string>();
  const pairs: InterFarmPair[] = [];
  for (const key of gross.keys()) {
    const [a = '', b = ''] = key.split('|');
    if (seen.has(pairKey(a, b))) continue;
    seen.add(pairKey(a, b));
    const net = (gross.get(`${a}|${b}`) ?? 0) - (gross.get(`${b}|${a}`) ?? 0);
    if (net === 0) continue;
    const [creditor, debtor] = net > 0 ? [a, b] : [b, a];
    pairs.push({
      creditorFarmId: creditor,
      creditorName: farmName(creditor),
      debtorFarmId: debtor,
      debtorName: farmName(debtor),
      amount: Math.abs(net),
      lastDate: last.get(pairKey(a, b)) ?? null,
      sent: gross.get(`${creditor}|${debtor}`) ?? 0,
      returned: gross.get(`${debtor}|${creditor}`) ?? 0,
    });
  }
  return pairs.sort((x, y) => y.amount - x.amount);
}
type DamageSource = ApiSchemas['DamageSource'];
type DamageCategory = ApiSchemas['DamageJournalCategory'];
/**
 * (mock) One Ziyan row with the texts the export file writes (AN-115) and the ids `GET /v1/finance/damage-journal`
 * answers (`damageRowDto`).
 */
type DamageRow = {
  id: string;
  farmId: string;
  source: DamageSource;
  category: DamageCategory;
  businessDate: string;
  createdAt: string;
  object: string;
  /** The typed description when it is not already the object (the export's «Təsvir»). */
  description: string | null;
  /** The text the row's description field carries on the wire (a record by hand, a field material's name). */
  wireDescription: string | null;
  reason: string | null;
  /** The reason on the wire: a system loss reason's stored English name (BW8f). */
  wireReason: string | null;
  createdByName: string | null;
  treeCount: number | null;
  quantityMilli: number | null;
  unit: string | null;
  unitId: string | null;
  value: number | null;
  parcelId: string | null;
  fromParcelName: string | null;
  plantingId: string | null;
  varietyId: string | null;
  fromRow: number | null;
  toRow: number | null;
  materialId: string | null;
  machineId: string | null;
  taraTypeId: string | null;
  lossReasonId: string | null;
  lossReasonSystemKey: string | null;
};

const unitIdOf = (text: string | null) =>
  text === null ? null : (db.units.find((unit) => unitTexts(unit).includes(text))?.id ?? null);

/**
 * AN-110 (prototype P:13552-13571): the Ziyan rows of a farm scope, newest first - tree losses (plantings), store
 * disposals (materials), the records by hand, the tara losses and count shortfalls, a kvartal's field-material loss
 * (pending BR-41, a disposal with no store material). Mock only: the figures below are the backend's job.
 */
function writeOffRows(farmIds: string[]): DamageRow[] {
  const none = {
    plantingId: null,
    varietyId: null,
    fromRow: null,
    toRow: null,
    materialId: null,
    machineId: null,
    taraTypeId: null,
    lossReasonId: null,
    lossReasonSystemKey: null,
    fromParcelName: null,
    unitId: null,
  };
  const trees = db.losses.flatMap((loss): DamageRow[] => {
    const planting = db.plantings.find((item) => item.id === loss.plantingId);
    const parcel = db.parcels.find((item) => item.id === planting?.parcelId);
    if (!planting || !parcel || !farmIds.includes(parcel.farmId)) return [];
    const variety = VARIETIES.find((item) => item.id === planting.varietyId)?.name ?? '';
    const rows =
      loss.fromRow === null
        ? ''
        : ` · cərgə ${String(loss.fromRow)}${loss.toRow !== null && loss.toRow > loss.fromRow ? `–${String(loss.toRow)}` : ''}`;
    const system = db.lossReasons.find(
      (item) => item.id === loss.lossReasonId && item.systemKey !== null,
    );
    return [
      {
        ...none,
        id: `tree-${loss.id}`,
        farmId: parcel.farmId,
        source: 'TREE_LOSS',
        category: 'TREE_LOSS',
        businessDate: loss.lossDate,
        createdAt: loss.createdAt,
        // The kvartal named like the picker and the prototype (P:13726, gate R2-1).
        object: `${variety} — ${blockText(parcel.id)}${rows}`,
        description: null,
        wireDescription: null,
        reason: loss.reason || null,
        wireReason: system ? system.name : loss.reason || null,
        createdByName: null,
        treeCount: loss.qty,
        quantityMilli: null,
        unit: null,
        value: null,
        parcelId: parcel.id,
        plantingId: planting.id,
        varietyId: planting.varietyId,
        fromRow: loss.fromRow,
        toRow: loss.toRow,
        lossReasonId: loss.lossReasonId ?? null,
        lossReasonSystemKey: system?.systemKey ?? null,
      },
    ];
  });
  // A field record's disposal (`dsp-wo-`) is not a second Ziyan row: the record row stands for both.
  const disposals = db.disposals
    .filter((item) => farmIds.includes(item.farmId) && !item.id.startsWith('dsp-wo-'))
    .map((item): DamageRow => ({
      ...none,
      id: `disp-${item.id}`,
      farmId: item.farmId,
      source: 'DISPOSAL',
      category: 'MATERIAL',
      businessDate: item.businessDate,
      createdAt: item.createdAt,
      object: item.materialName,
      description: null,
      wireDescription: null,
      reason: item.reason || null,
      wireReason: item.reason || null,
      createdByName: null,
      treeCount: null,
      quantityMilli: item.quantityMilli,
      unit: item.unit,
      value: item.value ?? null,
      parcelId: null,
      materialId: item.materialId,
    }));
  const manual = db.writeOffs
    .filter((item) => farmIds.includes(item.farmId))
    .map((item): DamageRow => {
      const named =
        item.fieldMaterial ??
        materialOf(item.materialId ?? '')?.name ??
        MACHINES.find((machine) => machine.id === item.machineId)?.name ??
        null;
      const source: DamageSource =
        item.source ??
        (item.fieldMaterial || (item.category === 'MATERIAL' && !item.isManual)
          ? 'DISPOSAL'
          : 'MANUAL');
      return {
        ...none,
        id: item.id,
        farmId: item.farmId,
        source,
        category: item.category,
        businessDate: item.businessDate,
        createdAt: item.createdAt,
        // A loss from the field names the kvartal block like the prototype (P:13870 «Tros — Alma bağı · 1-ci kvartal»).
        object:
          item.fieldMaterial && item.parcelId
            ? `${item.fieldMaterial} — ${blockText(item.parcelId)}`
            : `${named ?? item.description}${item.parcelId ? ` — ${blockText(item.parcelId)}` : ''}`,
        description: named && item.description !== named ? item.description : null,
        wireDescription: source === 'MANUAL' ? item.description : (item.fieldMaterial ?? null),
        reason: item.reason,
        wireReason: item.reason,
        createdByName: item.createdByName,
        treeCount: null,
        quantityMilli: item.quantityMilli,
        unit: item.unit,
        unitId: item.materialId ? null : (item.unitId ?? unitIdOf(item.unit)),
        value: item.value,
        // Every manual row with a kvartal opens it from the detail (P:6631, P:13733, gate G-2).
        parcelId: item.parcelId,
        fromParcelName: item.fieldMaterial && item.parcelId ? blockText(item.parcelId) : null,
        // A loss from the field names the farm's material too, beside its kvartal (BE `DamageJournalRowResponseDTO`).
        materialId:
          item.category !== 'MATERIAL'
            ? null
            : (item.materialId ??
              MATERIALS.find(
                (material) =>
                  material.farmId === item.farmId && material.name === item.fieldMaterial,
              )?.id ??
              null),
        machineId: item.machineId,
        taraTypeId: item.taraTypeId ?? null,
      };
    });
  // A value written later wins; a cancelled row leaves the journal (the audit keeps it).
  return [...trees, ...disposals, ...manual]
    .filter((row) => !db.writeOffDeleted.has(row.id))
    .map((row) => ({ ...row, value: db.writeOffValues.get(row.id) ?? row.value }))
    .sort(
      (a, b) =>
        b.businessDate.localeCompare(a.businessDate) || b.createdAt.localeCompare(a.createdAt),
    );
}

/** openapi `DamageJournalRowResponseDTO`: ids only, no names (AN-192). */
const damageRowDto = (row: DamageRow): ApiSchemas['DamageJournalRowResponseDTO'] => ({
  source: row.source,
  category: row.category,
  id: row.id,
  farmId: row.farmId,
  businessDate: row.businessDate,
  createdAt: row.createdAt,
  writtenBy: row.createdByName,
  parcelId: row.parcelId,
  plantingId: row.plantingId,
  varietyId: row.varietyId,
  fromRow: row.fromRow,
  toRow: row.toRow,
  trees: row.treeCount,
  materialId: row.materialId,
  quantityMilli: row.quantityMilli,
  unitId: row.unitId,
  machineId: row.machineId,
  seasonId: null,
  productId: null,
  value: row.value !== null && row.value > 0 ? row.value : null,
  unpriced: row.source !== 'TREE_LOSS' && row.source !== 'MANUAL' && row.value === null,
  description: row.wireDescription,
  reason: row.wireReason,
  lossReasonId: row.lossReasonId,
  lossReasonSystemKey: row.lossReasonSystemKey,
  taraTypeId: row.taraTypeId,
});

/** The Ziyan journal filters (chip, search, dates; P:13743-13759), shared by the journal and its export. */
export function filterWriteOffs(
  rows: ReturnType<typeof writeOffRows>,
  query: URLSearchParams,
): ReturnType<typeof writeOffRows> {
  const category = query.get('category');
  const q = (query.get('q') ?? '').trim().toLocaleLowerCase('az');
  const from = query.get('from') ?? '';
  const to = query.get('to') ?? '';
  return rows.filter(
    (row) =>
      (!category || row.category === category) &&
      (!q ||
        `${row.object} ${row.reason ?? ''} ${row.createdByName ?? ''}`
          .toLocaleLowerCase('az')
          .includes(q)) &&
      (!from || row.businessDate >= from) &&
      (!to || row.businessDate <= to),
  );
}
export { mayaOverview, mayaViews, outOfScope, params, writeOffRows };

/** openapi `q` minLength 2. */
const shortSearch = (request: Request) =>
  params(request).get('q')?.trim().length === 1 ? fieldError('q') : null;

/** openapi `FieldMaterialUnit`: the code or the Azerbaijani word; any other text is refused (422). */
const fieldUnit = z
  .enum(['PIECE', 'METRE', 'KG', 'LITRE', 'SET', 'ədəd', 'metr', 'kq', 'litr', 'dəst'])
  .transform(
    (text) =>
      (({ ədəd: 'PIECE', metr: 'METRE', kq: 'KG', litr: 'LITRE', dəst: 'SET' })[text as string] ??
        text) as FieldMaterial['unit'],
  );
const writeOffPreviewBody = z.object({
  farmId: z.string(),
  businessDate: z.string(),
  parcelId: z.string().optional(),
  materialId: z.string().optional(),
  fieldMaterial: z.string().optional(),
  unit: fieldUnit.optional(),
  quantityMilli: z.number().int().optional(),
});
/** Pending BR-41: a Ziyan «Material» loss from a kvartal's field material (the body as before BW8j8). */
const fieldWriteOffBody = z.object({
  farmId: z.string(),
  businessDate: z.string(),
  category: z.literal('MATERIAL'),
  parcelId: z.string(),
  description: z.string(),
  quantityMilli: z.number().int().min(1),
  unit: fieldUnit.optional(),
  value: z.number().int().min(1).optional(),
  reason: z.string(),
  fieldMaterial: z.string(),
  clientUuid: z.string(),
});
/** openapi `CreateDamageEntryRequestDTO` (the guard has refused any other key). */
const damageEntryBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  businessDate: z.string(),
  category: z.enum(['PRODUCT', 'MACHINERY', 'INFRASTRUCTURE', 'OTHER']),
  description: z.string(),
  parcelId: z.string().nullable().optional(),
  machineId: z.string().nullable().optional(),
  quantityMilli: z.number().int().min(1).nullable().optional(),
  unitId: z.string().nullable().optional(),
  value: z.number().int().min(1).max(100_000_000_000).nullable().optional(),
  reason: z.string().nullable().optional(),
});
/** openapi `CreateDisposalRequestDTO`. */
const disposalBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  materialId: z.string(),
  quantityMilli: z.number().int().min(1),
  businessDate: z.string(),
  reason: z.string(),
  valueOverride: z.number().int().min(0).max(100_000_000_000).optional(),
});

/** openapi `DamageEntryResponseDTO` of a stored record by hand. */
const damageEntryDto = (item: (typeof db.writeOffs)[number]) => ({
  id: item.id,
  farmId: item.farmId,
  businessDate: item.businessDate,
  category: item.category,
  description: item.description,
  parcelId: item.parcelId,
  machineId: item.machineId,
  quantityMilli: item.quantityMilli,
  unitId: item.unitId ?? unitIdOf(item.unit),
  value: item.value,
  reason: item.reason,
  status: db.writeOffDeleted.has(item.id) ? 'VOID' : 'CONFIRMED',
  voidReason: (db.writeOffDeleted.get(item.id) as { reason?: string } | undefined)?.reason ?? null,
  createdAt: item.createdAt,
});

/** A kvartal's field material of one name and the FIFO take of `quantityMilli` with its value (P:13855-13857). */
function fieldTake(
  parcelId: string,
  name: string,
  quantityMilli: number,
  unit?: FieldMaterial['unit'],
) {
  const batches = db.fieldMaterials.filter(
    (item) =>
      item.parcelId === parcelId &&
      item.name === name &&
      (!unit || item.unit === unit) &&
      item.quantityMilli > 0,
  );
  const availableMilli = batches.reduce((sum, item) => sum + item.quantityMilli, 0);
  const takes: { id: string; quantityMilli: number }[] = [];
  let rest = Math.min(quantityMilli, availableMilli);
  let value = 0;
  for (const batch of batches) {
    if (rest <= 0) break;
    const take = Math.min(rest, batch.quantityMilli);
    takes.push({ id: batch.id, quantityMilli: take });
    // Unpriced batches add nothing (P:13857 `b2.p>0`).
    if (batch.unitPrice) value += lineValue(take, batch.unitPrice);
    rest -= take;
  }
  return {
    availableMilli,
    value: quantityMilli > 0 && value > 0 ? value : null,
    // P:13855: over only beyond 0.004 of a unit.
    isOver: quantityMilli > availableMilli + 4,
    takes,
    unit: batches[0]?.unit ?? null,
  };
}
const FIELD_UNITS = { PIECE: 'ədəd', METRE: 'metr', KG: 'kq', LITRE: 'litr', SET: 'dəst' } as const;

/** openapi `DisposalResponseDTO` of a stored disposal (the money keys for a writer, who reads finance). */
const disposalDto = (item: (typeof db.disposals)[number]) => ({
  id: item.id,
  farmId: item.farmId,
  businessDate: item.businessDate,
  materialId: item.materialId,
  quantityMilli: item.quantityMilli,
  reason: item.reason,
  origin: item.origin,
  parcelName: item.parcelName,
  unpricedBatchCount: item.value === null ? 1 : 0,
  ...(item.value === null ? {} : { derivedValue: item.value }),
  valueOverride: null,
  createdAt: item.createdAt,
});

/** A material's stock at the farm and the FIFO take of `quantityMilli` with its value (P:13668-13671). */
function stockTake(farmId: string, materialId: string, quantityMilli: number) {
  const batches = db.stockBatches
    .filter(
      (batch) =>
        batch.farmId === farmId && batch.materialId === materialId && batch.inStockMilli > 0,
    )
    // An undated opening batch (AN-200) is the oldest.
    .sort((a, b) => (a.receivedOn ?? '').localeCompare(b.receivedOn ?? ''));
  const availableMilli = batches.reduce((sum, batch) => sum + batch.inStockMilli, 0);
  const takes: { batchId: string; quantityMilli: number }[] = [];
  let rest = Math.min(quantityMilli, availableMilli);
  let value = 0;
  let isPriced = true;
  for (const batch of batches) {
    if (rest <= 0) break;
    const take = Math.min(rest, batch.inStockMilli);
    takes.push({ batchId: batch.id, quantityMilli: take });
    if (batch.effectivePrice === null) isPriced = false;
    else value += lineValue(take, batch.effectivePrice);
    rest -= take;
  }
  return {
    availableMilli,
    value: quantityMilli > 0 && isPriced && value > 0 ? value : null,
    // P:13855: over only beyond 0.004 of a unit.
    isOver: quantityMilli > availableMilli + 4,
    takes,
  };
}

/** The pairs a farm scope sees: other farms owe it (receivable), it owes them (payable). */
const interFarmOf = (farmIds: string[]) => {
  const pairs = interFarmPairs();
  return {
    receivable: pairs.filter((pair) => farmIds.includes(pair.creditorFarmId)),
    payable: pairs.filter((pair) => farmIds.includes(pair.debtorFarmId)),
  };
};

/** The farm's latest live count (AN-101): its day and signed difference. */
const lastCount = (farmId: string) => {
  const count = db.cashOperations
    .filter((op) => op.farmId === farmId && op.op === 'COUNT' && op.status !== 'VOID')
    .sort(
      (a, b) =>
        b.businessDate.localeCompare(a.businessDate) || b.createdAt.localeCompare(a.createdAt),
    )[0];
  return count ? { businessDate: count.businessDate, difference: count.amount } : null;
};
const countBody = z.object({
  farmId: z.string(),
  countedAmount: z.number().int().min(0),
  reason: z.string().nullish(),
  clientUuid: z.string(),
});
const countPreviewBody = z.object({
  farmId: z.string(),
  countedAmount: z.number().int().min(0),
});
/** The reason of a count that differs: 5 .. 200 letters (openapi `CreateCashCountRequestDTO.reason`, P:12719). */
const COUNT_REASON = 5;
/** `CashCountResponseDTO` of a count operation: the box held `system`, holds `countedAmount` from now on. */
const countAnswer = (count: CashOperation) => ({
  id: count.id,
  farmId: count.farmId,
  docNo: count.docNo,
  businessDate: count.businessDate,
  systemAmount: (count.countedAmount ?? 0) - count.amount,
  countedAmount: count.countedAmount ?? 0,
  difference: count.amount,
  reason: count.note,
  status: count.status,
  voidReason: count.voidReason,
});
/** `CashOperationResponseDTO` (openapi): who paid or received is an employee or, `…ByUser`, a system user. */
const cashOperationAnswer = (op: CashOperation) => {
  const isUser = (id: string | null) => USERS.some((user) => user.id === id);
  const isIn = op.op === 'CASH_IN';
  const payer = isIn ? null : op.executedById;
  const receiver = isIn ? op.executedById : null;
  return {
    id: op.id,
    createdAt: op.createdAt,
    updatedAt: op.createdAt,
    farmId: op.farmId,
    docNo: op.docNo,
    op: op.op,
    businessDate: op.businessDate,
    counterFarmId: op.counterFarmId,
    debt: op.debt,
    amount: op.amount,
    partyId: op.partyId ?? null,
    assignedById: op.assignedById,
    paidById: payer,
    paidByUser: isUser(payer),
    receivedById: receiver,
    receivedByUser: isUser(receiver),
    note: op.note,
    status: op.status,
    voidReason: op.voidReason,
  };
};
const hasOpening = (farmId: string) =>
  db.cashOperations.some(
    (op) => op.farmId === farmId && op.op === 'OPENING' && op.status !== 'VOID',
  );

type CashOpData = z.infer<typeof cashOpBody>;

const expenseLineBody = z.object({
  /** One kvartal, or instead `objectGroup` (AN-170): `ALL` or a product id of the farm. */
  parcelId: z.string().nullish(),
  objectGroup: z.string().nullish(),
  varietyId: z.string().nullish(),
  /** openapi `WorkRowRangeDTO[]` (BW8j4). */
  rowRanges: z
    .array(z.object({ fromRow: z.number().int().min(1), toRow: z.number().int().min(1) }))
    .max(100)
    .nullish(),
  amount: z.number().int(),
});
const expensePreviewBody = z.object({
  farmId: z.string(),
  businessDate: z.string(),
  payment: z.enum(['PAID', 'OWED', 'RETRO']),
  amount: z.number().int().optional(),
  lines: z.array(expenseLineBody).optional(),
  shipmentIds: z.array(z.string()).optional(),
  lotIds: z.array(z.string()).optional(),
});
const expenseBody = expensePreviewBody.extend({
  kind: z.enum(['EXPENSE', 'CAPEX']),
  categoryId: z.string(),
  partyId: z.string().nullish(),
  /** Left out with `lines`: the server sums them (owner Q561 re-decided b, pending BR-79). */
  amount: z.number().int().optional(),
  assignedById: z.string().nullish(),
  paidById: z.string().nullish(),
  machineId: z.string().nullish(),
  note: z.string().nullish(),
  lateReason: z.string().nullish(),
  /** AN-120: «Obyekt» of a Sərmayə: every kvartal, or those of one product. */
  objectGroup: z.string().nullish(),
  clientUuid: z.string(),
});
/** F1 (FINANCE_SPEC 3.1): a sale (PSl:25) or, with `categoryId`, income without a product (AN-97). */
const incomePreviewBody = z.object({
  farmId: z.string(),
  businessDate: z.string(),
  payment: z.enum(['PAID', 'OWED', 'RETRO']),
  varietyId: z.string().nullish(),
  productName: z.string().nullish(),
  quantityGram: z.number().int().optional(),
  price: z.number().int().optional(),
  amount: z.number().int().optional(),
  isExport: z.boolean().optional(),
  dueDate: z.string().nullish(),
  advance: z.number().int().optional(),
  // R-43 (AN-111): present while the lot block is on; `lotSource` answers the own-or-lot choice.
  lotTake: z.array(z.object({ lotId: z.string(), quantityGram: z.number().int() })).nullish(),
  lotSource: z.enum(['OWN', 'LOT']).nullish(),
  // A sort not grown on the farm, sold only from its open purchase lots (P:15502-15515, R-43).
  lotVariety: z.object({ product: z.string(), name: z.string() }).nullish(),
  // The tara that went with the load (P:15711-15724, AN-90 / AN-122 extension, inferred).
  taraLines: z
    .array(z.object({ typeId: z.string(), quantityMilli: z.number().int(), returns: z.boolean() }))
    .nullish(),
});
const incomeBody = incomePreviewBody.extend({
  categoryId: z.string().nullish(),
  partyId: z.string().nullish(),
  dest: z.object({ country: z.string(), market: z.string().nullish() }).nullish(),
  dueLateReason: z.string().nullish(),
  phiReason: z.string().nullish(),
  shipReminderDays: z.number().int().nullish(),
  receivedById: z.string().nullish(),
  note: z.string().nullish(),
  clientUuid: z.string(),
  /** A pending «qaldı» tara receipt written with this income (P:15713-15725, S3 B11d2). */
  taraMove: z.unknown().optional(),
});
type IncomeData = z.infer<typeof incomeBody>;
type IncomePreviewData = z.infer<typeof incomePreviewBody>;
/**
 * openapi `CreateSaleRequestDTO` (BW8j4) and the keys the owner keeps inside the sale (rule «frontend logic first»): the
 * beh with its receiver and the reminder days (Q563 b, BR-67), the tara lines (Q564 b, BR-53).
 */
const saleBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  businessDate: z.string(),
  varietyId: z.string().optional(),
  productName: z.string().max(200).optional(),
  seasonId: z.string().optional(),
  quantityGram: z.number().int(),
  price: z.number().int(),
  saleType: z.enum(['LOCAL', 'EXPORT']),
  destCountry: z.string().optional(),
  destMarket: z.string().optional(),
  payment: z.enum(['PAID', 'OWED', 'RETRO']),
  partyId: z.string(),
  dueDate: z.string().optional(),
  dueLateReason: z.string().optional(),
  phiReason: z.string().optional(),
  receivedById: z.string().optional(),
  note: z.string().max(200).optional(),
  lotTakes: z.array(z.object({ lotId: z.string(), quantityGram: z.number().int() })).optional(),
  advance: z.object({ amount: z.number().int(), receivedById: z.string() }).optional(),
  shipReminderDays: z.number().int().optional(),
  taraLines: incomePreviewBody.shape.taraLines,
});

/**
 * A sale as the mock's income checks read it (BW8j4): a sort the farm does not grow is sold from its purchase lots
 * (R-43, the forced lot block by the sort's name); «Öz yığımı» is a sale without `lotTakes`; the beh by its amount.
 */
/** A catalogue sort the farm does not grow: sold only from its purchase lots (R-43), which the mock keeps by name. */
function lotOnlyVariety(farmId: string, varietyId: string | null | undefined) {
  const variety = VARIETIES.find((item) => item.id === varietyId);
  const isGrown = db.plantings.some(
    (planting) =>
      planting.varietyId === varietyId &&
      db.parcels.some((parcel) => parcel.id === planting.parcelId && parcel.farmId === farmId),
  );
  return variety && !isGrown
    ? {
        product: PRODUCTS.find((item) => item.id === variety.productId)?.name ?? '',
        name: variety.name,
      }
    : null;
}

function saleData(sale: z.infer<typeof saleBody>): IncomeData {
  const lotVariety = lotOnlyVariety(sale.farmId, sale.varietyId);
  return {
    clientUuid: sale.clientUuid,
    farmId: sale.farmId,
    businessDate: sale.businessDate,
    payment: sale.payment,
    partyId: sale.partyId,
    ...(lotVariety ? { lotVariety } : { varietyId: sale.varietyId }),
    productName: sale.productName,
    quantityGram: sale.quantityGram,
    price: sale.price,
    isExport: sale.saleType === 'EXPORT',
    dest:
      sale.saleType === 'EXPORT'
        ? { country: sale.destCountry ?? '', market: sale.destMarket ?? null }
        : null,
    dueDate: sale.dueDate,
    dueLateReason: sale.dueLateReason,
    phiReason: sale.phiReason,
    receivedById: sale.receivedById ?? sale.advance?.receivedById,
    note: sale.note,
    advance: sale.advance?.amount,
    lotTake: sale.lotTakes ?? null,
    lotSource: sale.lotTakes?.length ? 'LOT' : 'OWN',
    shipReminderDays: sale.shipReminderDays,
    taraLines: sale.taraLines,
  };
}
const salaryPreviewBody = z.object({
  /** The dialog's farm (FF-g-2); its monthly employees only. */
  farmId: z.string().optional(),
  month: z.string(),
  rows: z.array(
    z.object({
      employeeId: z.string(),
      amount: z.number().int().positive(),
      isPaid: z.boolean(),
      paidNow: z.number().int().min(0).nullable(),
    }),
  ),
});
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
/** openapi `BookSalariesRequestDTO` (BW8j7): `paidNow` ≥ 1 or left out, `amount` 1 .. 1 000 000 ₼ (`SALARY_LIMIT`). */
const salaryBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  month: z.string().regex(MONTH_PATTERN),
  assignedById: z.string().optional(),
  paidById: z.string().optional(),
  lateReason: z.string().trim().min(3).max(200).optional(),
  earlyReason: z.string().trim().min(5).max(200).optional(),
  rows: z
    .array(
      z.object({
        employeeId: z.string(),
        amount: z.number().int().min(1).max(100_000_000).optional(),
        note: z.string().trim().max(200).optional(),
        paidNow: z.number().int().min(1).optional(),
        retro: z.boolean().optional(),
      }),
    )
    .min(1)
    .max(100),
});
/** `SalaryBookingResponseDTO`, kept under the request's key so a retry answers it (3.0.5). */
type SalaryBooking = {
  month: string;
  businessDate: string;
  rows: {
    employeeId: string;
    eventId: string;
    docNo: string;
    amount: number;
    retro: boolean;
    paidNow: number;
    paymentId: string | null;
    paymentDocNo: string | null;
  }[];
};
const forecastBody = z.object({
  /** The kvartal's farm and season, as the save (FF-g-3). */
  farmId: z.string().optional(),
  seasonId: z.string().optional(),
  parcelId: z.string(),
  expectedGram: z.number().int().positive().nullable(),
  price: z.number().int().positive().nullable(),
});
/** openapi `PutForecastRequestDTO` (BW8j5). */
const forecastPut = z.strictObject({
  farmId: z.string(),
  seasonId: z.string(),
  parcelId: z.string(),
  expectedGram: z.number().int().positive().nullable().optional(),
  expectedPrice: z.number().int().positive().nullable().optional(),
});
type ExpenseLineData = z.infer<typeof expenseLineBody>;
type ExpenseData = z.infer<typeof expenseBody>;

/**
 * R-05 per line (S8:108, P:15549-15556): a picked variety is planted on the parcel; rows are «5» or «1-15» inside the
 * parcel, and the variety is on every row of the range. An empty row text means the whole parcel.
 */
function lineError(line: ExpenseLineData, index: number, farmId: string) {
  if (line.objectGroup) {
    // A group line has no rows (P:5970); its sort is one of the group's kvartals (P:5966).
    const members = new Set(groupParcels(farmId, line.objectGroup).map((item) => item.id));
    const planted = db.plantings.some(
      (item) => members.has(item.parcelId) && item.varietyId === line.varietyId,
    );
    if (line.rowRanges?.length) return { index, rowsInvalid: true, missingRows: [] };
    return line.varietyId && !planted ? { index, rowsInvalid: false, missingRows: [] } : null;
  }
  const planted = db.plantings.filter(
    (item) => item.parcelId === line.parcelId && item.varietyId === line.varietyId,
  );
  if (line.varietyId && planted.length === 0) return { index, rowsInvalid: false, missingRows: [] };
  const spans = line.rowRanges ?? [];
  if (spans.length === 0) return null;
  const parcel = db.parcels.find((item) => item.id === line.parcelId);
  const rowCount = parcel ? parcelFigures(parcel).rowCount : 0;
  if (spans.some((span) => span.toRow < span.fromRow || span.toRow > rowCount)) {
    return { index, rowsInvalid: true, missingRows: [] };
  }
  if (!line.varietyId) return null;
  const rows = new Set(
    planted.flatMap((item) =>
      item.rowRanges.flatMap((range) =>
        Array.from({ length: range.toRow - range.fromRow + 1 }, (_, at) => range.fromRow + at),
      ),
    ),
  );
  const missingRows: number[] = [];
  for (const span of spans)
    for (let row = span.fromRow; row <= span.toRow; row++)
      if (!rows.has(row)) missingRows.push(row);
  return missingRows.length ? { index, rowsInvalid: false, missingRows } : null;
}

/** R-07f (S8:210): the closed seasons of the products the record lands on (the lines' parcels, or the whole farm). */
function lateSeasons(farmId: string, date: string, lines: ExpenseLineData[] | undefined) {
  const products = lines?.length
    ? lines.flatMap((line) =>
        line.objectGroup
          ? groupParcels(farmId, line.objectGroup).map((item) => item.productId)
          : [db.parcels.find((item) => item.id === line.parcelId)?.productId],
      )
    : PRODUCTS.filter((product) => product.farmId === farmId).map((product) => product.id);
  return db.seasons
    .filter(
      (season) =>
        season.farmId === farmId &&
        season.status === 'CLOSED' &&
        products.includes(season.productId) &&
        season.startOn <= date &&
        season.endOn !== null &&
        date <= season.endOn,
    )
    .map((season) => ({
      productName: PRODUCTS.find((product) => product.id === season.productId)?.name ?? '',
      startOn: season.startOn,
      endOn: season.endOn ?? '',
    }));
}

/**
 * The kvartals of a split-line group (AN-170): `ALL` or one product's, archived ones too (`_groupOptsFor`,
 * P:15495-15500): its sorts and its closed seasons read them all.
 */
function groupParcels(farmId: string, group: string) {
  return db.parcels.filter(
    (item) => item.farmId === farmId && (group === 'ALL' || item.productId === group),
  );
}

/** A product has a season on the date; one with no season row at all is in a virtual open season (P:7262-7266). */
const seasonsOf = (farmId: string, productId: string) =>
  db.seasons.filter((season) => season.farmId === farmId && season.productId === productId);
/** A product with no season row is in one virtual open season (`seasonAt`, P:7262-7266). */
const VIRTUAL_SEASON = 'virtual';
/** The season a date falls in for an orchard · product (`seasonAt`), null when none (P:7262-7266). */
function seasonIdOn(farmId: string, productId: string, date: string) {
  const seasons = seasonsOf(farmId, productId);
  if (seasons.length === 0) return VIRTUAL_SEASON;
  return (
    seasons.find(
      (season) => season.startOn <= date && (season.endOn === null || date <= season.endOn),
    )?.id ?? null
  );
}
function inSeasonOn(farmId: string, productId: string, date: string) {
  return seasonIdOn(farmId, productId, date) !== null;
}

/** Archive views of the Maya (AN-173): `{farmId}|{productId}` → a closed season id (`mayaSzView`, P:7277). */
type MayaViews = Map<string, string>;
const viewKey = (farmId: string, productId: string) => `${farmId}|${productId}`;
/** `season` = closed season ids, comma separated; only closed ones in scope count, one per orchard · product. */
function mayaViews(farmIds: string[], query: URLSearchParams | null): MayaViews {
  const views: MayaViews = new Map();
  for (const id of (query?.get('season') ?? '').split(',')) {
    const season = db.seasons.find(
      (item) => item.id === id && item.status === 'CLOSED' && farmIds.includes(item.farmId),
    );
    if (season) views.set(viewKey(season.farmId, season.productId), season.id);
  }
  return views;
}
/** The season a Maya row shows (`szViewId`, P:7278): its archive view, else the open one. */
function viewedSeason(views: MayaViews, farmId: string, productId: string) {
  const viewed = views.get(viewKey(farmId, productId));
  if (viewed) return viewed;
  const seasons = seasonsOf(farmId, productId);
  if (seasons.length === 0) return VIRTUAL_SEASON;
  return seasons.find((season) => season.status === 'OPEN')?.id ?? null;
}
/** A fact counts for a kvartal only when its date is in the season the row shows (`inSzView`, P:7279). */
function inView(views: MayaViews, farmId: string, productId: string, date: string) {
  const id = seasonIdOn(farmId, productId, date);
  return id !== null && id === viewedSeason(views, farmId, productId);
}

/**
 * A stored line as kvartal lines for the Maya (P:12111, P:12135-12137): a group line goes to its kvartals not archived
 * and with a season of their product on the record date, by area (equal when no area is known), the last one takes the
 * rest (R-05); a sort on it goes to every member, also one that does not grow it (owner Q79 default a). The mock has no
 * archive date, so an archived kvartal is out for every date (AN-170).
 */
function expandLine(farmId: string, date: string, line: ExpenseLine): ExpenseLine[] {
  if (!line.objectGroup) return [line];
  const members = groupParcels(farmId, line.objectGroup).filter(
    (parcel) => parcel.status === 'ACTIVE' && inSeasonOn(farmId, parcel.productId, date),
  );
  const weightOf = (parcel: (typeof members)[number]) =>
    area > 0 ? parcelFigures(parcel).areaM2 : 1;
  const area = members.reduce((sum, parcel) => sum + parcelFigures(parcel).areaM2, 0);
  const total = members.reduce((sum, parcel) => sum + weightOf(parcel), 0);
  if (total === 0) return [];
  let given = 0;
  return members.map((parcel, index) => {
    const amount =
      index === members.length - 1
        ? line.amount - given
        : Math.round((line.amount * weightOf(parcel)) / total);
    given += amount;
    return {
      parcelId: parcel.id,
      objectGroup: null,
      varietyId: line.varietyId,
      rowRanges: null,
      amount,
    };
  });
}

const lineTotal = (lines: ExpenseLineData[] | undefined) =>
  (lines ?? []).reduce((sum, line) => sum + line.amount, 0);

/** FN-4 checks in the backend's order: scope 403, fields 422, R-52 423, R-01 409; `amount` the sent or summed one. */
/** A day from `day` to yesterday that `amount` out of the kassa would close below zero (409 HARD_CAP_RETRO), else null. */
function retroShortfall(farmId: string, amount: number, day: string) {
  const short = voidShortfall(farmId, amount, day);
  return short?.code === 'HARD_CAP_RETRO' ? short : null;
}

/** `CashGatePreviewResponseDTO`: BALANCE = the save's OVERDRAFT, PAST_DATE = its HARD_CAP_RETRO. */
function cashGate(farmId: string, amount: number, day: string) {
  const balance = kassaOf(farmId);
  if (amount > balance) return { kind: 'BALANCE', balance, shortfall: amount - balance };
  const past = amount > 0 ? retroShortfall(farmId, amount, day) : null;
  return (
    past && { kind: 'PAST_DATE', balance: past.closing + past.amount, shortfall: -past.closing }
  );
}

function expenseViolation(request: Request, data: ExpenseData & { amount: number }) {
  if (!inUserScope(request, data.farmId)) return outOfScope();
  // Cash out of the box is not for a writer who does not see its money.
  if (data.payment === 'PAID' && !seesMoney(request)) return outOfScope();
  const category = FINANCE_CATEGORIES.find(
    (item) => item.id === data.categoryId && item.farmId === data.farmId,
  );
  if (!category || category.kind !== data.kind) return fieldError('categoryId', 'R-06');
  if (data.amount <= 0) return fieldError('amount');
  if (data.businessDate > todayIso()) return futureDay();
  const party = db.parties.find((item) => item.id === data.partyId);
  if (data.partyId && (!party || !party.active || party.farmId !== data.farmId)) {
    return fieldError('partyId', '3.10.5-fk');
  }
  if (data.payment === 'OWED' && !data.partyId) return fieldError('partyId');
  if (data.lines?.length) {
    const ownParcel = (line: ExpenseLineData) =>
      line.objectGroup
        ? !line.parcelId && groupParcels(data.farmId, line.objectGroup).length > 0
        : db.parcels.some((item) => item.id === line.parcelId && item.farmId === data.farmId);
    if (
      !data.lines.every((line) => ownParcel(line) && line.amount > 0) ||
      lineTotal(data.lines) !== data.amount ||
      data.lines.some((line, index) => lineError(line, index, data.farmId))
    ) {
      return fieldError('lines', 'R-05');
    }
  }
  // R-26 v4 (P:15611-15612): who ordered it unless «Köhnə qeyd»; who paid only when cash leaves.
  const farm = [data.farmId];
  if (data.payment === 'RETRO') {
    if (data.assignedById || data.paidById) return fieldError('assignedById', 'R-26');
  } else {
    if (!isEmployee(data.assignedById, farm)) return fieldError('assignedById', 'R-26');
    if (data.payment === 'PAID') {
      if (!data.paidById) return fieldError('paidById', 'R-26');
      const payer = cashPersonRefusal(
        request,
        'paidById',
        data.paidById,
        data.farmId,
        'OUT',
        false,
      );
      if (payer) return payer;
    }
    if (data.payment === 'OWED' && data.paidById) return fieldError('paidById', 'R-26');
  }
  if (
    data.machineId &&
    (data.kind === 'CAPEX' ||
      // fin-event.service.ts:123-124 `lockUsable`: a live machine of the farm (a deleted one is refused).
      !MACHINES.some(
        (item) =>
          item.id === data.machineId && item.farmId === data.farmId && item.deletedAt === null,
      ))
  ) {
    return fieldError('machineId', '3.8.5-machine');
  }
  // AN-112: loads of this farm, open (P:15665); a shipment cost is farm-level and not a machine's (P:16560).
  if (data.shipmentIds?.length) {
    const shares = shipmentShares(data.farmId, data.shipmentIds, data.amount);
    if (
      data.kind !== 'EXPENSE' ||
      shares.length !== data.shipmentIds.length ||
      data.lines?.length ||
      data.machineId
    ) {
      return fieldError('shipmentIds', 'ship-link');
    }
    if (shares.some((item) => item.isClosed)) return fieldError('shipmentIds', 'ship-closed');
  }
  // AN-111: open lots of this farm (R-42, P:15650), never with loads too (R-41a); farm-level like a load cost.
  if (data.lotIds?.length) {
    const shares = lotShares(data.farmId, data.lotIds, data.amount);
    if (
      data.kind !== 'EXPENSE' ||
      data.shipmentIds?.length ||
      shares.length !== data.lotIds.length ||
      data.lines?.length ||
      data.machineId
    ) {
      return fieldError('lotIds', 'lot-link');
    }
    if (shares.some((item) => item.isClosed)) return fieldError('lotIds', 'lot-closed');
  }
  // A Sərmayə does not enter the cost price (S8:26), so a closed season has nothing to protect from it.
  if (
    data.kind === 'EXPENSE' &&
    !data.shipmentIds?.length &&
    !data.lotIds?.length &&
    lateSeasons(data.farmId, data.businessDate, data.lines).length > 0 &&
    (data.lateReason?.trim().length ?? 0) < 3
  ) {
    return fieldError('lateReason', 'R-07f');
  }
  if (isLocked(data.farmId, data.businessDate)) return locked([data.farmId], data.businessDate);
  const balance = kassaOf(data.farmId);
  if (data.payment === 'PAID' && data.amount > balance) {
    return apiError(409, 'OVERDRAFT', 'Expense is over the farm cash balance', {
      rule: 'R-01',
      details: { balance },
    });
  }
  const past =
    data.payment === 'PAID' ? retroShortfall(data.farmId, data.amount, data.businessDate) : null;
  return past && shortfallError(past);
}

/**
 * R-53 (OQ2 §49 Y5, BE cash-balance.service.ts `assertPersons`): who pays out of (OUT) or takes into (IN) a farm's box is
 * a system user of its cash list (`cashUsersOf`) or, except a transfer's sender, its active employee with the owner's
 * grant; without the grant 403 R-53, nobody known 422 R-26.
 */
export function cashPersonRefusal(
  request: Request,
  field: string,
  id: string,
  farmId: string,
  direction: 'OUT' | 'IN',
  userOnly: boolean,
) {
  const callerId = userFromRequest(request)?.id ?? '';
  if (cashUsersOf(callerId, farmId, direction).some((user) => user.id === id)) return null;
  if (USERS.some((user) => user.id === id)) return noCashGrant(field, id, direction);
  const person = userOnly
    ? undefined
    : EMPLOYEES.find((item) => item.id === id && item.farmId === farmId && item.active);
  if (!person) return fieldError(field, 'R-26');
  const granted = direction === 'OUT' ? person.canPayOut === true : person.canReceive === true;
  return granted ? null : noCashGrant(field, person.id, direction);
}

/** The checks of `POST /v1/cash-operations` in the backend's order: 403 → 422 → 423 → 409 (S8:199). */
function cashOpViolation(request: Request, data: CashOpData) {
  const isTransfer = data.op === 'TRANSFER';
  const farms = [data.farmId, ...(isTransfer && data.counterFarmId ? [data.counterFarmId] : [])];
  if (!farms.every((farmId) => inUserScope(request, farmId))) return outOfScope();
  if (data.amount <= 0) return fieldError('amount');
  if (data.businessDate > todayIso()) return futureDay();
  if (isTransfer) {
    if (!data.counterFarmId || !FARMS.some((farm) => farm.id === data.counterFarmId)) {
      return fieldError('counterFarmId');
    }
    if (data.counterFarmId === data.farmId) return fieldError('counterFarmId');
  } else if (data.counterFarmId) {
    return fieldError('counterFarmId');
  }
  // FN-a (BE cash-operation.service.ts assertShape): a party only on money in or out; a cash out says what for.
  if (data.partyId !== undefined && data.op !== 'CASH_IN' && data.op !== 'CASH_OUT')
    return fieldError('partyId', '3.9.5-cash');
  if (data.op === 'CASH_OUT' && (data.note?.trim().length ?? 0) < 3)
    return fieldError('note', '3.9.5-cash');
  // R-26: money out names who ordered it and who paid; money in who received it; an opening nobody.
  const wanted =
    data.op === 'CASH_IN'
      ? ['receivedById']
      : data.op === 'OPENING'
        ? []
        : ['assignedById', 'paidById'];
  const named = (['assignedById', 'paidById', 'receivedById'] as const).filter(
    (field) => data[field] !== undefined,
  );
  const missing = wanted.find((field) => !named.some((item) => item === field));
  const extra = named.find((field) => !wanted.includes(field));
  if (missing ?? extra) return fieldError(missing ?? extra ?? 'paidById', 'R-26');
  // A transfer may be ordered from either farm; the payer / receiver is on the cash list of the box the money leaves /
  // enters (R-53, OQ2 §49 Y5), a transfer's sender a system user only.
  if (data.assignedById !== undefined && !isEmployee(data.assignedById, farms))
    return fieldError('assignedById', 'R-26');
  const person =
    data.paidById !== undefined
      ? cashPersonRefusal(request, 'paidById', data.paidById, data.farmId, 'OUT', isTransfer)
      : data.receivedById !== undefined
        ? cashPersonRefusal(request, 'receivedById', data.receivedById, data.farmId, 'IN', false)
        : null;
  if (person) return person;
  if (
    data.partyId !== undefined &&
    !db.parties.some(
      (party) =>
        party.id === data.partyId && party.farmId === data.farmId && party.active && isLive(party),
    )
  )
    return fieldError('partyId', '3.9.5-cash');
  // R-52 on both farms of a transfer (S16:194).
  if (farms.some((farmId) => isLocked(farmId, data.businessDate)))
    return locked(farms, data.businessDate);
  // FN-h: one live opening a farm (BE `3.9.5-opening`, checked under the lock).
  if (data.op === 'OPENING' && hasOpening(data.farmId)) {
    return apiError(422, 'VALIDATION', 'The farm’s cash already has its opening balance', {
      rule: '3.9.5-opening',
    });
  }
  const balance = kassaOf(data.farmId);
  if (isCashOut(data.op) && data.amount > balance) {
    return apiError(409, 'OVERDRAFT', 'Operation is over the farm cash balance', {
      rule: 'R-01',
      details: { balance },
    });
  }
  return null;
}

// ---- Məsrəf (FINANCE_SPEC 2.2; AN-93, AN-94). ----

/** The live tara receipt a record's note names, «(TA-NNN)» (P:16312-16315). */
const taraReceiptOf = (event: FinanceEvent) => {
  const id = /\((TA-\d+)\)/.exec(event.note ?? '')?.[1];
  return id && db.taraMoves.some((move) => move.id === id) ? id : null;
};

type ExpenseState = 'PAID' | 'OWED' | 'PARTIAL' | 'SETTLED' | 'RETRO' | 'VOID';
type ExpenseMockRow = {
  id: string;
  kind: 'EXPENSE' | 'CAPEX' | 'INCOME';
  farmId: string;
  farmName: string;
  docNo: string | null;
  source: 'MANUAL' | 'PURCHASE' | 'FIELD_WORK' | 'SALARY' | 'SALE';
  /** The purchase or work entry behind an auto row. */
  sourceId: string | null;
  sourceModule?: 'tara' | 'lot' | 'fuel';
  businessDate: string;
  categoryId: string;
  categoryName: string;
  partyId: string | null;
  partyName: string | null;
  partyType: 'CUSTOMER' | 'SUPPLIER' | 'LANDOWNER' | 'WORKER' | null;
  description: string;
  assignedByName: string | null;
  paidByName: string | null;
  amount: number;
  state: ExpenseState;
  remaining: number;
  partyOwed: number | null;
  voidReason: string | null;
  createdAt: string;
};

/**
 * The live records of one orchard under a category (AN-243, owner Q269 a, planned): the registry detail «Qeydlər» and
 * the delete impact read the same count; void records are out.
 */
export function categoryUsage(categoryId: string, farmId: string) {
  const live = expenseRows([farmId]).filter(
    (row) => row.categoryId === categoryId && row.state !== 'VOID',
  );
  return { recordCount: live.length, amount: live.reduce((sum, row) => sum + row.amount, 0) };
}

const categoryName = (id: string) =>
  FINANCE_CATEGORIES.find((category) => category.id === id)?.name ?? '';
const partyTypeOf = (id: string | null) =>
  db.parties.find((party) => party.id === id)?.type ?? null;
const decimal = (value: number, scale: number) => String(value / scale).replace('.', ',');
const parcelText = (id: string) => {
  const parcel = db.parcels.find((item) => item.id === id);
  const product = PRODUCTS.find((item) => item.id === parcel?.productId)?.name ?? '';
  return `${product} bağı · Kvartal ${String(parcel?.position ?? '')}`;
};
/**
 * The wage record's note «Avto — {Sİ} {task} ({kvartal})[ · işə görə: …]» (P:15192 with `_cPcNote` P:15185): the piece
 * part per worker «{name} {qty}×{rate}={amount}, …» or for the crew «{qty} {unit} × {rate} ₼» (+ the tree count when
 * trees were paid on a row-unit task).
 */
const comma = (value: number) => String(value).replace('.', ',');
/** A line's rows as the plan text «46-50 52» (the prototype keeps the typed text, P:15191). */
const rangesText = (ranges: { fromRow: number; toRow: number }[] | null) =>
  ranges?.length
    ? ranges
        .map((range) =>
          range.fromRow === range.toRow
            ? String(range.fromRow)
            : `${String(range.fromRow)}-${String(range.toRow)}`,
        )
        .join(' ')
    : null;
function wageNote(entry: WorkEntry) {
  const task = TASK_TYPES.find((type) => type.id === entry.taskTypeId);
  // The line's stored name (R-25, owner Q249 a); the unit by id.
  const base = `Avto — ${entry.docNo} ${entry.taskName} (${blockText(entry.parcelId)})`;
  const piece = entry.payMode === 'PIECE' ? entry.piece : null;
  if (!piece || entry.pieceRate === null) return base;
  const rate = comma(entry.pieceRate / 100);
  if (piece.mode === 'EACH') {
    return `${base} · işə görə: ${piece.rows
      .map(
        (row) =>
          `${row.name || 'işçi'} ${comma(row.quantityMilli / 1000)}×${rate}=${comma((row.amount ?? 0) / 100)}`,
      )
      .join(', ')}`;
  }
  const unit = entry.pieceUnit === 'TREE' ? 'ağac' : (task?.unit ?? '');
  const rows = new Set(
    (piece.rowRanges ?? []).flatMap((range) =>
      Array.from({ length: range.toRow - range.fromRow + 1 }, (_, index) => range.fromRow + index),
    ),
  ).size;
  const trees =
    entry.pieceUnit === 'TREE' && task?.unit === 'cərgə' && rows > 0
      ? ` (${String(rows)} cərgədə ${comma(piece.payQuantityMilli / 1000)} ağac (dəqiq))`
      : '';
  return `${base} · işə görə: ${comma(piece.payQuantityMilli / 1000)} ${unit} × ${rate} ₼${trees}`;
}

/** The driver-pay record of a line (P:15196-15200): its id and note «Avto — sürücü haqqı: {calc} · {Sİ} ({task})». */
const driverRecordId = (entry: WorkEntry) => `${entry.id}-driver`;
/** A wage or driver record's date: its own after a date fix (AN-108), else the work line's day. */
const wageDateOf = (recordId: string, entry: WorkEntry) =>
  db.wageDates.get(recordId) ?? entry.businessDate;
function driverNote(entry: WorkEntry) {
  const pay = entry.driverPay;
  const task = entry.taskName;
  // `_cDrvCalc` (P:15184): the hours raw with a dot, the rate in manat.
  const calc =
    pay?.mode === 'DAILY'
      ? `günəmuzd ${String((pay.rate ?? 0) / 100)} ₼/gün (${entry.businessDate.split('-').reverse().join('.')})`
      : `${String((pay?.hoursMilli ?? 0) / 1000)} motor-saat × ${String((pay?.rate ?? 0) / 100)} ₼/saat`;
  return `Avto — sürücü haqqı: ${calc} · ${entry.docNo} (${task})`;
}

/** The prototype's kvartal block text «Alma bağı · 1-ci kvartal» (`w.block`). */
const blockText = (id: string | null) => {
  const parcel = db.parcels.find((item) => item.id === id);
  const product = PRODUCTS.find((item) => item.id === parcel?.productId)?.name ?? '';
  return `${product} bağı · ${formatOrdinalAz(parcel?.position ?? 0)} kvartal`;
};
/** A group of kvartals «Alma bağı — bütün kvartallar» / «Quba Bağı — bütün kvartallar» (`_groupOptsFor`, P:15314). */
const groupText = (farmId: string, group: string) =>
  group === 'ALL'
    ? `${farmName(farmId)} — bütün kvartallar`
    : `${PRODUCTS.find((entry) => entry.id === group)?.name ?? ''} bağı — bütün kvartallar`;
/** «Obyekt» of a Sərmayə naming a group of kvartals (AN-120). */
const objectGroupText = (item: FinanceEvent) =>
  item.objectGroup ? groupText(item.farmId, item.objectGroup) : null;
/** `finScopeStr` lines (P:8114): «Alma bağı · Kvartal 1: 300 ₼ · hədəf: Gala · cərgə 1-15»; a group line names it. */
const linesText = (farmId: string, lines: ExpenseLine[]) =>
  lines
    .map((line) =>
      [
        `${line.parcelId ? blockText(line.parcelId) : groupText(farmId, line.objectGroup ?? '')}: ${formatMoney(line.amount)}`,
        line.varietyId
          ? `hədəf: ${VARIETIES.find((item) => item.id === line.varietyId)?.name ?? ''}`
          : null,
        line.rowRanges ? `cərgə ${line.rowRanges}` : null,
      ]
        .filter(Boolean)
        .join(' · '),
    )
    .join('   ·   ');

/**
 * Every Məsrəf and Sərmayə row of the farms like the backend would join it (AN-93): manual and salary events, the
 * purchases (`MA-`, FN-6) and the field-work labour of completed work (`Sİ-`, FW §6), each under its `kind`. An owed
 * record's state and remaining come from the party's FIFO allocation (`allocate`, R-24), the same one the balances read.
 */
function expenseRows(farmIds: string[]): ExpenseMockRow[] {
  const open = new Map<string, { remaining: number; owed: number }>();
  for (const balance of balanceRows(farmIds)) {
    for (const item of balance.items) {
      // A sale's open item is positive (they owe us), a debt's negative: the amount left is the same either way.
      open.set(item.id, {
        remaining: Math.abs(item.remaining),
        owed: Math.max(0, -balance.amount),
      });
    }
  }
  // OWED → still fully open, partly closed, or closed by payments (an item missing from a zero balance is closed).
  const owedState = (id: string, amount: number) => {
    const found = open.get(id);
    const remaining = Math.max(0, found?.remaining ?? 0);
    const state: ExpenseState =
      remaining === 0 ? 'SETTLED' : remaining < amount ? 'PARTIAL' : 'OWED';
    return { state, remaining, partyOwed: found && found.owed > 0 ? found.owed : null };
  };
  const settled = (state: ExpenseState) => ({ state, remaining: 0, partyOwed: null });
  const driverState = (id: string, amount: number) => {
    const paid = db.payments
      .filter((payment) => payment.status !== 'VOID' && payment.targets.includes(id))
      .reduce((sum, payment) => sum + payment.amount, 0);
    const remaining = Math.max(0, amount - paid);
    const state: ExpenseState =
      remaining === 0 ? 'SETTLED' : remaining < amount ? 'PARTIAL' : 'OWED';
    return { state, remaining, partyOwed: null };
  };

  const events = db.financeEvents
    .filter((item) => farmIds.includes(item.farmId))
    .map((item): ExpenseMockRow => {
      const machine = MACHINES.find((entry) => entry.id === item.machineId)?.name;
      const { kind } = item;
      const party = partyName(item.partyId);
      // The capital spend of a tara purchase names its receipt.
      const taraId = kind === 'CAPEX' ? taraReceiptOf(item) : null;
      // The expense a bought lot wrote is voided with it.
      const lotId = item.purchaseLotId;
      const fuelId =
        db.fuelMoves.find((move) => move.kind === 'PURCHASE' && `ev-fuel-${move.id}` === item.id)
          ?.id ?? null;
      return {
        id: item.id,
        kind,
        farmId: item.farmId,
        farmName: farmName(item.farmId),
        docNo: item.docNo,
        source:
          kind === 'INCOME'
            ? 'SALE'
            : item.docNo.startsWith('MW-')
              ? 'SALARY'
              : taraId || lotId || fuelId
                ? 'PURCHASE'
                : 'MANUAL',
        sourceId: taraId ?? lotId ?? fuelId,
        ...(taraId ? { sourceModule: 'tara' as const } : {}),
        ...(lotId ? { sourceModule: 'lot' as const } : {}),
        ...(fuelId ? { sourceModule: 'fuel' as const } : {}),
        businessDate: item.businessDate,
        categoryId: item.categoryId,
        categoryName: categoryName(item.categoryId),
        partyId: item.partyId,
        partyName: party,
        partyType: partyTypeOf(item.partyId),
        description:
          kind !== 'EXPENSE'
            ? // The party, note, object, number and void reason (`sermayeL`, P:8128).
              [
                party,
                item.note,
                item.lines?.[0]?.parcelId
                  ? blockText(item.lines[0].parcelId)
                  : objectGroupText(item),
                item.docNo,
                item.voidReason ? `ləğv: ${item.voidReason}` : null,
              ]
                .filter(Boolean)
                .join(' · ')
            : // The scope first, like `finScopeStr` (P:8112): the whole farm, or each kvartal line with its target.
              [
                item.lines
                  ? linesText(item.farmId, item.lines)
                  : `Ümumi bağ xərci — ${farmName(item.farmId)}`,
                machine ? `texnika: ${machine}` : null,
                item.note ? `qeyd: ${item.note}` : null,
              ]
                .filter(Boolean)
                .join(' · '),
        assignedByName: personName(item.assignedById),
        paidByName: personName(item.paidById),
        amount: item.amount,
        ...(item.status === 'VOID'
          ? settled('VOID')
          : item.payment === 'RETRO'
            ? settled('RETRO')
            : item.payment === 'PAID'
              ? settled('PAID')
              : // A credit record without a party (a tara purchase, Q593 a) is in no party's FIFO: its whole debt stays
                // on it, «veriləcək», until a party is written (owner Q631 a, BR-98); a salary names its employee.
                item.partyId === null && !item.docNo.startsWith('MW-')
                ? { state: 'OWED' as const, remaining: item.amount, partyOwed: null }
                : owedState(item.id, item.amount)),
        voidReason: item.voidReason,
        createdAt: item.createdAt,
      };
    });

  const purchases = db.purchases
    .filter((item) => farmIds.includes(item.farmId))
    .map((item): ExpenseMockRow => {
      const material = materialOf(item.materialId);
      const amount = item.amount ?? 0;
      const isCapex = item.kind === 'CAPEX';
      return {
        id: item.id,
        kind: item.kind,
        farmId: item.farmId,
        farmName: farmName(item.farmId),
        docNo: item.docNo,
        source: 'PURCHASE',
        sourceId: item.id,
        businessDate: item.businessDate,
        // A Sərmayə purchase is listed under its own «… — anbar alışı» name (P:8130), filterable by that name.
        categoryId: isCapex ? `mat-${item.materialId}` : `fc-${item.farmId}-material-purchase`,
        categoryName: isCapex
          ? `${material?.name ?? 'material'} — anbar alışı`
          : categoryName(`fc-${item.farmId}-material-purchase`),
        partyId: item.partyId,
        partyName: partyName(item.partyId),
        partyType: partyTypeOf(item.partyId),
        description: [
          [
            // A Sərmayə purchase has the material in its category already (P:8131).
            isCapex
              ? `${decimal(item.quantityMilli, 1000)} ${material?.unit ?? ''}`
              : `${material?.name ?? 'material'} — ${decimal(item.quantityMilli, 1000)} ${material?.unit ?? ''}`,
            typeof item.unitPrice === 'number' ? `${decimal(item.unitPrice, 100)} ₼` : null,
          ]
            .filter(Boolean)
            .join(' × '),
          isCapex && item.voidReason ? `ləğv: ${item.voidReason}` : null,
        ]
          .filter(Boolean)
          .join(' · '),
        assignedByName: personName(item.assignedById),
        paidByName: personName(item.paidById),
        amount,
        ...(item.status === 'VOID'
          ? settled('VOID')
          : item.isRetro
            ? settled('RETRO')
            : item.payMethod === 'CREDIT'
              ? owedState(item.id, amount)
              : settled('PAID')),
        voidReason: item.voidReason,
        createdAt: item.createdAt,
      };
    });

  const labour = db.workEntries
    .filter(
      (entry) =>
        farmIds.includes(entry.farmId) &&
        (entry.status === 'COMPLETED' || entry.status === 'PARTIAL') &&
        entry.wageStatus !== null &&
        (entry.wageShare ?? 0) > 0,
    )
    .map((entry): ExpenseMockRow => {
      const category = WORKER_CATEGORIES.find((item) => item.id === entry.crew[0]?.categoryId);
      const amount = entry.wageShare ?? 0;
      // Set-up labour ticked «Sərmayə» at completion is capitalised, not a Məsrəf.
      const labourCategory = `fc-${entry.farmId}-${entry.isCapex ? 'orchard-planting-labour' : 'labour'}`;
      return {
        id: entry.id,
        kind: entry.isCapex ? 'CAPEX' : 'EXPENSE',
        farmId: entry.farmId,
        farmName: farmName(entry.farmId),
        // The wage's own finance doc when the line has one (AN-145), else the line's number as before.
        docNo: entry.wageDocNo ?? entry.docNo,
        source: 'FIELD_WORK',
        sourceId: entry.id,
        businessDate: wageDateOf(entry.id, entry),
        categoryId: labourCategory,
        categoryName: categoryName(labourCategory),
        partyId: category?.id ?? null,
        // The crew text the prototype books as the party (P:14185, P:15190; wage detail gate G-6).
        partyName: category ? crewText(entry) : null,
        partyType: category ? 'WORKER' : null,
        // Like the prototype's list rows (P:8217-8222, P:8237): a Məsrəf names its kvartal line and the note, a Sərmayə
        // the party, the note, the kvartal and its doc (crew-pay gate G-3).
        description: entry.isCapex
          ? [category?.name, wageNote(entry), blockText(entry.parcelId), entry.wageDocNo]
              .filter(Boolean)
              .join(' · ')
          : `${linesText(entry.farmId, [
              {
                parcelId: entry.parcelId,
                varietyId: entry.varietyIds.length === 1 ? (entry.varietyIds[0] ?? null) : null,
                rowRanges: rangesText(entry.rowRanges),
                amount,
              },
            ])} · qeyd: ${wageNote(entry)}`,
        // «Tapşırıq verən» is the one picked at completion (`confirmTapsiran`, P:15189; driver gate G-3).
        assignedByName: entry.assignedById ? personName(entry.assignedById) : null,
        paidByName: personName(entry.paidById),
        amount,
        ...(entry.wageStatus === 'PAID' ? settled('PAID') : owedState(entry.id, amount)),
        voidReason: null,
        createdAt: STAMP,
      };
    });

  // The driver's pay of a line: its own Məsrəf record, party the driver (P:15196-15200; wage detail gate G-6).
  const driverPay = db.workEntries
    .filter(
      (entry) =>
        farmIds.includes(entry.farmId) &&
        (entry.status === 'COMPLETED' || entry.status === 'PARTIAL') &&
        Boolean(entry.driverPay?.financeDocNo) &&
        (entry.driverPay?.amount ?? 0) > 0,
    )
    .map((entry): ExpenseMockRow => {
      const amount = entry.driverPay?.amount ?? 0;
      const id = driverRecordId(entry);
      const labourCategory = `fc-${entry.farmId}-labour`;
      return {
        id,
        kind: 'EXPENSE',
        farmId: entry.farmId,
        farmName: farmName(entry.farmId),
        docNo: entry.driverPay?.financeDocNo ?? entry.docNo,
        source: 'FIELD_WORK',
        sourceId: entry.id,
        businessDate: wageDateOf(id, entry),
        categoryId: labourCategory,
        categoryName: categoryName(labourCategory),
        partyId: entry.driverId,
        partyName: entry.driverName,
        partyType: 'WORKER',
        // The line's sort and rows like the crew record (P:15198; driver gate G-4).
        description: `${linesText(entry.farmId, wageLines(entry, amount))} · qeyd: ${driverNote(entry)}`,
        // «Tapşırıq verən» is the one picked at completion (`confirmTapsiran`, P:15198; gate G-3).
        assignedByName: entry.assignedById ? personName(entry.assignedById) : null,
        paidByName: null,
        amount,
        // Owed until a payment names it (`paid:false`, P:15199): the driver is no balance party yet (gate G-1).
        ...driverState(id, amount),
        voidReason: null,
        createdAt: STAMP,
      };
    });

  // A second wage record of a line, cancelled (seed `voidedWage`, prototype Sİ-092 MS-105 «ləğv»): listed as void.
  const voidedLabour = labour.flatMap((row): ExpenseMockRow[] => {
    const entry = db.workEntries.find((item) => item.id === row.sourceId);
    const voided = entry?.voidedWage;
    return entry && voided
      ? [
          {
            ...row,
            id: `${row.id}-void`,
            docNo: voided.docNo,
            // A record of its own: a date fix of the live wage (AN-108) leaves it on the work day.
            businessDate: entry.businessDate,
            ...settled('VOID'),
            voidReason: voided.voidReason,
          },
        ]
      : [];
  });

  return [...events, ...purchases, ...labour, ...voidedLabour, ...driverPay];
}

/** A wage record is written by the user who completed the line (P:15187); the seed's lines by the Sahib (gate G-1). */
const wageRecorder = (entry: WorkEntry) =>
  db.wageAuthors.get(entry.id) ?? USERS.find((user) => user.id === 'u-owner')?.name ?? null;

/**
 * The live finance records of every work line of the farms, by line id (entry «KİM» cells, AN-162, inferred): wage
 * first, then the driver's (P:15263, P:15269-15270); a void record is left out (owner Q129 a). Unmasked; the field-work
 * read masks.
 */
export function workEntryFinanceRecords(
  farmIds: string[],
): Map<string, WorkEntry['financeRecords']> {
  const links = new Map<string, WorkEntry['financeRecords']>();
  for (const row of expenseRows(farmIds)) {
    const entry =
      row.source === 'FIELD_WORK' && row.state !== 'VOID'
        ? db.workEntries.find((item) => item.id === row.sourceId)
        : undefined;
    if (!entry) continue;
    const paid = row.state === 'PAID' || row.state === 'SETTLED';
    links.set(entry.id, [
      ...(links.get(entry.id) ?? []),
      {
        docNo: row.docNo ?? entry.docNo,
        kind: row.id === driverRecordId(entry) ? 'DRIVER' : 'WAGE',
        amount: row.amount,
        party: row.partyName,
        paid,
        // «ödəyən»: the payer, else who wrote the record (P:15270 `odeyen || who`).
        paidByName: paid ? (row.paidByName ?? wageRecorder(entry)) : null,
        assignedByName: row.assignedByName,
      },
    ]);
  }
  return links;
}

/** A row the payment modal can pay now: still owed, and its payee still owes on balance (P:9011). */
const isPayable = (row: ExpenseMockRow) =>
  row.kind !== 'INCOME' &&
  (row.state === 'OWED' || row.state === 'PARTIAL') &&
  row.remaining > 0 &&
  row.partyOwed !== null;
const newestFirst = (a: ExpenseMockRow, b: ExpenseMockRow) =>
  b.businessDate.localeCompare(a.businessDate) || b.createdAt.localeCompare(a.createdAt);

/** List filters (AN-93): text over party, number, description, category and amount; state; categories; days. */
function expenseMatch(query: URLSearchParams) {
  const q = query.get('q')?.trim().toLocaleLowerCase('az') ?? '';
  const state = query.get('state');
  const status = query.get('status');
  const payment = query.get('payment');
  const categories = query.get('categoryId')?.split(',').filter(Boolean) ?? [];
  const from = query.get('from');
  const to = query.get('to');
  return (row: ExpenseMockRow) => {
    // openapi `status` / `payment` (BW8j3): «Ləğv», «Köhnə qeyd».
    if (status && (row.state === 'VOID') !== (status === 'VOID')) return false;
    if (payment && eventDto(row).payment !== payment) return false;
    // «ödənilib» is booked paid or closed by payments alike (P:9003).
    if (state && row.state !== state && !(state === 'PAID' && row.state === 'SETTLED'))
      return false;
    if (categories.length > 0 && !categories.includes(row.categoryId)) return false;
    if (from && row.businessDate < from) return false;
    if (to && row.businessDate > to) return false;
    if (!q) return true;
    // The amount the table shows: what is left of a partly paid Məsrəf (P:9009); Sərmayə shows the whole (P:10776).
    const shown = row.state === 'PARTIAL' && row.kind === 'EXPENSE' ? row.remaining : row.amount;
    return [row.partyName, row.docNo, row.description, row.categoryName, decimal(shown, 100)]
      .join(' ')
      .toLocaleLowerCase('az')
      .includes(q);
  };
}

/** Sale fields of a `kind INCOME` row (PSl:25, AN-93, AN-98): names (inferred). */
const saleRow = (row: ExpenseMockRow) => {
  const event = db.financeEvents.find((item) => item.id === row.id);
  const gram = event?.quantityGram ?? null;
  return {
    ...row,
    product: event?.product ?? null,
    covered: row.state === 'PARTIAL' || row.state === 'SETTLED' ? row.amount - row.remaining : 0,
    quantityGram: gram,
    unitPrice: gram ? Math.round((row.amount * 1000) / gram) : null,
    isExport: event?.isExport ?? false,
    payment: event?.payment ?? 'PAID',
    note: event?.note ?? null,
  };
};
type SaleMockRow = ReturnType<typeof saleRow>;

const SALE_SORT: Record<string, (row: SaleMockRow) => string | number> = {
  party: (row) => row.partyName ?? '',
  date: (row) => row.businessDate,
  product: (row) => row.product ?? '',
  qty: (row) => row.quantityGram ?? 0,
  price: (row) => row.unitPrice ?? 0,
  channel: (row) => Number(row.isExport),
  pay: (row) => row.payment,
  amount: (row) => row.amount,
};

/** Sales filters (AN-93): text over product, note, party, number and amount; channel, payment, status, days. */
function saleMatch(query: URLSearchParams) {
  const q = query.get('q')?.trim().toLocaleLowerCase('az') ?? '';
  const channel = query.get('channel');
  const payment = query.get('payment');
  const status = query.get('status');
  const from = query.get('from');
  const to = query.get('to');
  return (row: SaleMockRow) => {
    // Other income is in the list too, with no sale type.
    if (channel && (row.product === null || row.isExport !== (channel === 'EXPORT'))) return false;
    if (payment && row.payment !== payment) return false;
    if (status && (row.state === 'VOID') !== (status === 'VOID')) return false;
    if (from && row.businessDate < from) return false;
    if (to && row.businessDate > to) return false;
    if (!q) return true;
    return [row.product, row.note, row.partyName, row.docNo, decimal(row.amount, 100)]
      .join(' ')
      .toLocaleLowerCase('az')
      .includes(q);
  };
}

const incomeRows = (farmIds: string[]) =>
  expenseRows(farmIds)
    .filter((row) => row.kind === 'INCOME')
    .map(saleRow);
/** Sales (with a product) of the farms. */
const salesOf = (farmIds: string[]) => incomeRows(farmIds).filter((row) => row.product !== null);
/** Income without a product (`finAct`, P:10030): live records only. */
const otherIncomeOf = (farmIds: string[]) =>
  incomeRows(farmIds).filter((row) => row.product === null && row.state !== 'VOID');

/**
 * A row as openapi `FinEventResponseDTO` (BW8j3) and the extras the screens read when present (owner rule «frontend
 * logic first», Q494 a): the state with what is left and the payee's balance (BR-63, AN-93), the stored texts (BR-22),
 * a sale's covered part and product text. The auto rows carry their source (`materials`, `field-work`).
 */
function eventDto(row: ExpenseMockRow) {
  const event = db.financeEvents.find((item) => item.id === row.id);
  const purchase =
    row.source === 'PURCHASE' ? db.purchases.find((item) => item.id === row.sourceId) : undefined;
  const entry =
    row.source === 'FIELD_WORK'
      ? db.workEntries.find((item) => item.id === row.sourceId)
      : undefined;
  const sale = row.kind === 'INCOME' ? saleRow(row) : null;
  const payment =
    event?.payment ??
    (purchase
      ? purchase.isRetro
        ? 'RETRO'
        : purchase.payMethod === 'CREDIT'
          ? 'OWED'
          : 'PAID'
      : entry?.wageStatus === 'PAID'
        ? 'PAID'
        : 'OWED');
  const isIncomeFrom = (id: string | null | undefined) =>
    row.kind === 'INCOME' ? (id ?? null) : null;
  return {
    id: row.id,
    createdAt: row.createdAt,
    updatedAt: event?.updatedAt ?? row.createdAt,
    farmId: row.farmId,
    docNo: row.docNo ?? '',
    kind: row.kind,
    businessDate: row.businessDate,
    categoryId: row.categoryId,
    partyId: row.partyId,
    amount: row.amount,
    payment,
    sourceModule:
      row.sourceModule ??
      (row.source === 'PURCHASE' ? 'materials' : row.source === 'FIELD_WORK' ? 'field-work' : null),
    sourceId: row.sourceId,
    assignedById: event?.assignedById ?? purchase?.assignedById ?? entry?.assignedById ?? null,
    paidById:
      row.kind === 'INCOME'
        ? null
        : (event?.paidById ?? purchase?.paidById ?? entry?.paidById ?? null),
    paidByUser: false,
    receivedById: isIncomeFrom(event?.paidById),
    receivedByUser: false,
    varietyId: null,
    seasonId: null,
    employeeId: null,
    salaryMonth: null,
    productName: null,
    quantityGram: event?.quantityGram ?? null,
    price: sale?.unitPrice ?? null,
    channelId: null,
    saleType: sale?.product ? (event?.isExport ? 'EXPORT' : 'LOCAL') : null,
    destCountry: event?.isExport ? (event.dest?.country ?? null) : null,
    destMarket: event?.isExport ? (event.dest?.market ?? null) : null,
    dueDate: event?.dueDate ?? purchase?.dueDate ?? null,
    phiFlag: null,
    note: event?.note ?? null,
    status: row.state === 'VOID' ? 'VOID' : 'CONFIRMED',
    voidReason: row.voidReason,
    machineId: event?.machineId ?? null,
    lines: [],
    // The extras (BR-63, BR-22).
    source: row.source,
    state: row.state,
    remaining: row.remaining,
    partyOwed: row.partyOwed,
    partyType: row.partyType,
    categoryName: row.categoryName,
    partyName: row.partyName,
    description: row.description,
    descriptionEn: null,
    assignedByName: row.assignedByName,
    paidByName: row.paidByName,
    product: sale?.product ?? null,
    ...(sale ? { covered: sale.covered } : {}),
    formerNames: formerNamesOf(row),
  };
}

/**
 * The names the record was written with that differ from today's, party first, then the category (AM3, audit F-7,
 * P:8199; mock-only, AN-381, BR-152). The sale's product is kept as typed text in the mock already.
 */
function formerNamesOf(row: ExpenseMockRow) {
  const written = db.writtenNames.get(row.id);
  if (!written) return [];
  const pairs: [id: string | null, today: string | null][] = [
    [row.partyId, row.partyName],
    [row.categoryId, row.categoryName],
  ];
  const names = pairs.flatMap(([id, today]) => {
    const old = id === null ? undefined : written.get(id);
    return old !== undefined && old !== today ? [old] : [];
  });
  return [...new Set(names)];
}

/** A stored record as `FinEventResponseDTO` with its extras: the answer of a write or a void (BW8j4). */
function recordDto(record: FinanceEvent) {
  const rows =
    record.kind === 'INCOME' ? incomeRows([record.farmId]) : expenseRows([record.farmId]);
  const row = rows.find((item) => item.id === record.id);
  if (!row) throw new Error(`mock: no list row for ${record.id}`);
  return eventDto(row);
}

/** The bare `FinEventResponseDTO` of a write, a void or the detail; only the lists carry the names, state and rest. */
function bareDto(dto: ReturnType<typeof eventDto>) {
  const {
    source: _source,
    state: _state,
    remaining: _remaining,
    partyOwed: _partyOwed,
    partyType: _partyType,
    categoryName: _categoryName,
    partyName: _partyName,
    description: _description,
    descriptionEn: _descriptionEn,
    assignedByName: _assignedByName,
    paidByName: _paidByName,
    product: _product,
    covered: _covered,
    formerNames: _formerNames,
    ...bare
  } = dto;
  return bare;
}

/**
 * One page of records (openapi `page`, `limit` 1 .. 100) and the list figures beside the window (BR-62 / BR-63): the
 * group's card sum, the rows matching the filters in both Məsrəf groups, every row of the kind before the filters.
 */
function recordPage(
  rows: ExpenseMockRow[],
  request: Request,
  figures: { groupTotal: number; matchedTotal: number; scopeTotal: number },
) {
  const query = params(request);
  const pageNumber = Math.max(1, Number(query.get('page') ?? 1));
  const limit = Math.min(100, Math.max(1, Number(query.get('limit') ?? 20)));
  const start = (pageNumber - 1) * limit;
  return HttpResponse.json({
    data: masked(request, rows.slice(start, start + limit).map(eventDto)),
    meta: {
      page: pageNumber,
      limit,
      total: rows.length,
      totalCapped: false,
      sum: masked(request, figures),
    },
  });
}

/** Harvest facts minus sales per farm and variety, like `stockRows` (P:14218); void sales stay out. */
/** Per orchard · variety; with `views` (the Maya) only the facts dated in the season each row shows (P:14392-14398). */
function productBalance(farmIds: string[], views?: MayaViews) {
  const counts = (farmId: string, varietyId: string, date: string) => {
    if (!views) return true;
    const productId = VARIETIES.find((item) => item.id === varietyId)?.productId;
    return productId !== undefined && inView(views, farmId, productId, date);
  };
  const rows = new Map<
    string,
    { farmId: string; varietyId: string; harvested: number; sold: number }
  >();
  const line = (farmId: string, varietyId: string) => {
    const key = `${farmId}|${varietyId}`;
    const found = rows.get(key) ?? { farmId, varietyId, harvested: 0, sold: 0 };
    rows.set(key, found);
    return found;
  };
  for (const entry of db.workEntries) {
    if (!farmIds.includes(entry.farmId) || entry.status !== 'COMPLETED') continue;
    for (const fact of entry.harvest) {
      if (!counts(entry.farmId, fact.varietyId, entry.businessDate)) continue;
      line(entry.farmId, fact.varietyId).harvested += fact.quantityGram;
    }
  }
  for (const item of db.financeEvents) {
    if (item.kind !== 'INCOME' || item.status === 'VOID' || !item.product) continue;
    if (!farmIds.includes(item.farmId)) continue;
    const variety = VARIETIES.find(
      (entry) => entry.farmId === item.farmId && item.product?.endsWith(entry.name),
    );
    if (variety && counts(item.farmId, variety.id, item.businessDate)) {
      line(item.farmId, variety.id).sold += item.quantityGram ?? 0;
    }
  }
  return [...rows.values()]
    .map((row) => ({
      farmId: row.farmId,
      farmName: farmName(row.farmId),
      varietyId: row.varietyId,
      varietyName: VARIETIES.find((entry) => entry.id === row.varietyId)?.name ?? '',
      harvestedGram: row.harvested,
      soldGram: row.sold,
      remainingGram: row.harvested - row.sold,
    }))
    .toSorted((a, b) =>
      `${a.farmName}${a.varietyName}`.localeCompare(`${b.farmName}${b.varietyName}`),
    );
}

const productNameOf = (varietyId: string) => {
  const variety = VARIETIES.find((item) => item.id === varietyId);
  const product = PRODUCTS.find((item) => item.id === variety?.productId)?.name ?? '';
  return `${product} — ${variety?.name ?? ''}`;
};

/** The harvest batches this sale takes, oldest first, that broke a PHI (P:15460-15468); FIFO over the sold weight. */
function phiOfSale(farmId: string, varietyId: string, quantityGram: number) {
  const name = VARIETIES.find((item) => item.id === varietyId)?.name ?? '';
  const soldGram = productBalance([farmId]).find((row) => row.varietyName === name)?.soldGram ?? 0;
  let at = 0;
  const batches = db.workEntries
    .filter((entry) => entry.farmId === farmId && entry.status === 'COMPLETED')
    .toSorted((a, b) => a.businessDate.localeCompare(b.businessDate))
    .flatMap((entry) =>
      entry.harvest
        .filter((fact) => fact.varietyId === varietyId)
        .map((fact) => {
          const fromGram = at;
          at += fact.quantityGram;
          return { entry, fromGram, toGram: at };
        }),
    );
  const toGram = soldGram + quantityGram;
  const hits = batches.filter(
    ({ entry, fromGram, toGram: end }) =>
      entry.phi && !entry.phi.resolved && soldGram < end && toGram > fromGram,
  );
  if (hits.length === 0) return null;
  return {
    fromGram: soldGram,
    toGram,
    varietyName: name,
    entries: hits.map(({ entry, fromGram, toGram: end }) => ({
      docNo: entry.docNo,
      businessDate: entry.businessDate,
      fromGram,
      toGram: end,
      materialName: entry.phi?.materialName ?? '',
      safeFrom: entry.phi?.safeFrom ?? '',
      // AN-383: the flag's own spray day and PHI days (the check's days, else spray → safe day).
      sprayedOn: entry.phi?.sprayedOn ?? null,
      phiDays: entry.phi
        ? (entry.phi.phiDays ??
          Math.round(
            (Date.parse(`${entry.phi.safeFrom}T00:00:00Z`) -
              Date.parse(`${entry.phi.sprayedOn}T00:00:00Z`)) /
              86_400_000,
          ))
        : null,
    })),
  };
}

/**
 * Kg of a sort in the farm's open own (not purchase) lots of the product (P:15528, P:12144-12148). The prototype counts the
 * lot remainder (line kg less lot sales, P:15577-15578): subtract the sales' `lotTake` here when 17r-4 brings it.
 */
function openOwnLotGram(farmId: string, product: string, varietyName: string) {
  return saleLots(farmId, product, varietyName)
    .filter((item) => !item.lot.isPurchase)
    .reduce((sum, item) => sum + item.remainingGram, 0);
}

/** Kg of a lot's sort taken by live sales (`_lotTaken`, P:12285-12287). */
function lotTakenGram(lotId: string, varietyName: string) {
  return db.financeEvents
    .filter((item) => item.kind === 'INCOME' && item.status !== 'VOID')
    .flatMap((item) => item.lotTake ?? [])
    .filter((take) => take.lotId === lotId && take.varietyName === varietyName)
    .reduce((sum, take) => sum + take.quantityGram, 0);
}

/** Open lots of the farm with a line of this sort, newest created first (`userLots` order, P:12283), with its rest. */
function saleLots(farmId: string, product: string, varietyName: string) {
  return db.storageLots
    .filter((lot) => lot.farmId === farmId && lot.status === 'OPEN' && lot.product === product)
    .flatMap((lot) => {
      const gram = lot.lines
        .filter((line) => line.varietyName === varietyName)
        .reduce((sum, line) => sum + line.quantityGram, 0);
      return lot.lines.some((line) => line.varietyName === varietyName)
        ? [{ lot, remainingGram: gram - lotTakenGram(lot.id, varietyName) }]
        : [];
    })
    .toSorted(
      (a, b) =>
        b.lot.createdAt.localeCompare(a.lot.createdAt) || b.lot.docNo.localeCompare(a.lot.docNo),
    );
}

/**
 * The lot block of a sale (R-43, AN-111, P:15566-15625): the case, the lots to pick, and the checks of the given lines.
 * A grown sort with an open purchase lot asks own-or-lot; else any open lot is optional.
 */
const MAX_LOT_OPTIONS = 100;
function saleLotBlock(data: IncomePreviewData, product: string, varietyName: string) {
  // Only lots with a rest are offered; without one the block is null, unless a line is already typed.
  const lots = saleLots(data.farmId, product, varietyName).filter((item) => item.remainingGram > 0);
  const isForced = !!data.lotVariety;
  const hasLots = isForced ? lots.some((item) => item.lot.isPurchase) : lots.length > 0;
  if (!hasLots && !data.lotTake?.length) return null;
  const mode: 'OPTIONAL' | 'CHOICE' | 'FORCED' = isForced
    ? 'FORCED'
    : lots.some((item) => item.lot.isPurchase)
      ? 'CHOICE'
      : 'OPTIONAL';
  const takes = data.lotTake ?? [];
  const sumGram = takes.reduce((sum, take) => sum + take.quantityGram, 0);
  const quantityGram = data.quantityGram ?? 0;
  return {
    mode,
    optionsMore: lots.length > MAX_LOT_OPTIONS,
    options: lots.slice(0, MAX_LOT_OPTIONS).map(({ lot, remainingGram }) => ({
      lotId: lot.id,
      docNo: lot.docNo,
      businessDate: lot.businessDate,
      place:
        lot.location.kind === 'OWN'
          ? { kind: 'OWN' as const, name: farmName(lot.farmId) }
          : { kind: 'EXTERNAL' as const, name: lot.location.partyName },
      isPurchase: lot.isPurchase,
      remainingGram,
    })),
    lines: takes.map((take) => ({
      isOver:
        take.quantityGram > (lots.find((item) => item.lot.id === take.lotId)?.remainingGram ?? 0),
    })),
    sumGram,
    isSumOver: sumGram > quantityGram,
    // The rest comes from the farm's stock (blue «Bölgü», optional case); a lot-only sort has none to give.
    restGram: !isForced && sumGram > 0 && sumGram < quantityGram ? quantityGram - sumGram : 0,
    shortGram: isForced && sumGram < quantityGram ? quantityGram - sumGram : 0,
  };
}

/**
 * The journal check of a sale (P:15664-15668, AN-168, inferred): the completed harvest of every sort of the product on
 * the farm against its sales so far plus this one; null unless the harvest is known and the sales pass it.
 */
function journalCheck(farmId: string, product: string, quantityGram: number) {
  const varietyIds = new Set(
    VARIETIES.filter(
      (item) =>
        item.farmId === farmId &&
        PRODUCTS.find((entry) => entry.id === item.productId)?.name === product,
    ).map((item) => item.id),
  );
  const harvestedGram = db.workEntries
    .filter((entry) => entry.farmId === farmId && entry.status === 'COMPLETED')
    .flatMap((entry) => entry.harvest)
    .filter((fact) => varietyIds.has(fact.varietyId))
    .reduce((sum, fact) => sum + fact.quantityGram, 0);
  const word = product.toLocaleLowerCase('az');
  const soldGram =
    quantityGram +
    db.financeEvents
      .filter(
        (item) =>
          item.kind === 'INCOME' &&
          item.status !== 'VOID' &&
          item.farmId === farmId &&
          !!item.product?.toLocaleLowerCase('az').includes(word),
      )
      .reduce((sum, item) => sum + (item.quantityGram ?? 0), 0);
  return harvestedGram > 0 && soldGram > harvestedGram ? { harvestedGram, soldGram } : null;
}

/** AN-96 for F1: the amount in SQL (PSl:25), the stock line, PHI, the due date and beh checks. */
/**
 * The sale's tara block (P:15561-15565, P:15688-15699): the active types of the sale's farm with their farm balance;
 * per line its balance, over it (lines of one type add up: no negative balance, 3.07-materials.md:243, where the
 * prototype checks each row alone) and a priced type. A non-returning line books nothing (owner Q453 b); its residual
 * value (BR-08, Q464 b) is the backend's batch value, which the mock has no batches for (Q465 a): the stand-in is qty ×
 * the type's catalogue price, null for a returning line or an unpriced type.
 */
function saleTara(data: IncomePreviewData) {
  const calc = taraCalc(db.taraMoves, db.taraTypes);
  const types = db.taraTypes.filter((type) => type.active && type.farmId === data.farmId);
  const balanceOf = (typeId: string) => calc.balanceOf(`f:${data.farmId}`, typeId);
  const taken = new Map<string, number>();
  return {
    types: types.map((type) => ({
      id: type.id,
      name: type.name,
      unit: type.unit,
      inFarmMilli: balanceOf(type.id),
    })),
    lines: (data.taraLines ?? []).map((line) => {
      const type = types.find((item) => item.id === line.typeId);
      const qty = Math.max(0, line.quantityMilli);
      if (!type) {
        return { balanceMilli: null, isOver: qty > 0, hasPrice: false, residualValueQepik: null };
      }
      const sum = (taken.get(type.id) ?? 0) + qty;
      taken.set(type.id, sum);
      const price = type.price ?? 0;
      return {
        balanceMilli: balanceOf(type.id),
        isOver: sum > balanceOf(type.id) + 4,
        hasPrice: price > 0,
        residualValueQepik: line.returns || price <= 0 ? null : Math.round((qty * price) / 1000),
      };
    }),
  };
}

function incomePreview(data: IncomePreviewData) {
  const { farmId, varietyId, quantityGram = 0, price = 0 } = data;
  const isSale = data.amount === undefined;
  const amount = isSale ? Math.floor((quantityGram * price + 500) / 1000) : (data.amount ?? 0);
  const today = todayIso();
  const variety = VARIETIES.find((item) => item.id === varietyId);
  const name = variety?.name;
  const product = PRODUCTS.find((item) => item.id === variety?.productId)?.name ?? '';
  const line = productBalance([farmId]).find((row) => row.varietyName === name);
  const remainingGram = line?.remainingGram ?? 0;
  // The own open lots of the sort (P:15526-15535, AN-122): purchase and closed lots stay out.
  const inLotsGram = varietyId ? openOwnLotGram(farmId, product, name ?? '') : 0;
  const lots = varietyId
    ? saleLotBlock(data, product, name ?? '')
    : data.lotVariety
      ? saleLotBlock(data, data.lotVariety.product, data.lotVariety.name)
      : null;
  // With the lot block on (P:15526-15535): the part outside the lots against the remainder, else the own-lot part too.
  const isLotOn = lots !== null && !!data.lotTake;
  const nonLotGram = isLotOn ? Math.max(0, quantityGram - lots.sumGram) : quantityGram;
  const ownLotGram = (data.lotTake ?? [])
    .filter((take) => db.storageLots.find((lot) => lot.id === take.lotId)?.isPurchase === false)
    .reduce((sum, take) => sum + take.quantityGram, 0);
  const isNonLotOver = nonLotGram > 0 && nonLotGram > remainingGram;
  const stock = varietyId
    ? {
        harvestedGram: line?.harvestedGram ?? 0,
        soldGram: line?.soldGram ?? 0,
        remainingGram,
        overGram: !isLotOn && isNonLotOver ? quantityGram - remainingGram : 0,
        nonLotGram,
        nonLotOverGram: isLotOn && isNonLotOver ? nonLotGram - remainingGram : 0,
        withLotsOverGram:
          isLotOn && !isNonLotOver && ownLotGram > 0 && nonLotGram + ownLotGram > remainingGram
            ? nonLotGram + ownLotGram - remainingGram
            : 0,
        inLotsGram,
        freeGram: Math.max(0, remainingGram - inLotsGram),
      }
    : null;
  const isOwed = data.payment === 'OWED';
  const isBeforeSale = isOwed && !!data.dueDate && data.dueDate < data.businessDate;
  const isLate = isOwed && !!data.dueDate && !isBeforeSale && data.dueDate < today;
  return {
    amount,
    cashBalance: kassaOf(farmId),
    stock,
    phi: varietyId && quantityGram > 0 ? phiOfSale(farmId, varietyId, quantityGram) : null,
    journal: varietyId && quantityGram > 0 ? journalCheck(farmId, product, quantityGram) : null,
    lots,
    tara: isSale ? saleTara(data) : null,
    dueBeforeSale: isBeforeSale,
    dueLateDays: isLate && data.dueDate ? Math.max(1, daysSince(data.dueDate, today)) : null,
    advanceOver: isOwed && (data.advance ?? 0) > 0 && amount > 0 && (data.advance ?? 0) >= amount,
  };
}

const textOf = (value: string | null | undefined) => value?.trim() ?? '';

/** `POST /v1/finance/sales` checks in the backend's order (S8:199): scope 403, fields 422, R-52 423. */
function incomeViolation(request: Request, data: IncomeData, isSale: boolean) {
  if (!inUserScope(request, data.farmId)) return outOfScope();
  if (data.businessDate > todayIso()) return futureDay();
  const party = db.parties.find((item) => item.id === data.partyId);
  if (data.partyId && (!party || !party.active || party.farmId !== data.farmId)) {
    return fieldError('partyId', '3.10.5-fk');
  }
  if (data.payment === 'OWED' && !data.partyId) return fieldError('partyId');
  if (isSale) {
    if ([data.varietyId, textOf(data.productName), data.lotVariety].filter(Boolean).length !== 1) {
      return fieldError('varietyId', 'PSl:25');
    }
    if ((data.quantityGram ?? 0) <= 0) return fieldError('quantityGram');
    if ((data.price ?? 0) <= 0) return fieldError('price');
    if (data.isExport && textOf(data.dest?.country).length < 2) {
      return fieldError('destCountry', 'R-44');
    }
  } else {
    const category = FINANCE_CATEGORIES.find(
      (item) => item.id === data.categoryId && item.farmId === data.farmId,
    );
    if (category?.kind !== 'INCOME') return fieldError('categoryId', 'R-06');
    if ((data.amount ?? 0) <= 0) return fieldError('amount');
  }
  const preview = incomePreview(data);
  if (isSale && preview.amount <= 0) return fieldError('quantityGram', '3.8.5-sale');
  if (data.payment === 'OWED') {
    if (!data.dueDate || preview.dueBeforeSale) return fieldError('dueDate', 'R-28');
    if (preview.dueLateDays !== null && textOf(data.dueLateReason).length < 5) {
      return fieldError('dueLateReason', 'QS-057');
    }
    if (preview.advanceOver) return fieldError('advance', 'R-37');
  }
  if (preview.phi && textOf(data.phiReason).length < 5) return fieldError('phiReason', 'AN-98');
  // Tara lines (P:15565): every line a type of the farm, a count, within the farm balance (R-54, no negative balance).
  if (
    isSale &&
    preview.tara?.lines.some(
      (line, index) =>
        line.balanceMilli === null ||
        line.isOver ||
        (data.taraLines?.[index]?.quantityMilli ?? 0) <= 0,
    )
  ) {
    return fieldError('taraLines', 'R-54');
  }
  // The receipts go to the customer (P:15716): no customer, no tara.
  if (isSale && data.taraLines?.length && !party) return fieldError('partyId');
  if (lotViolation(data, preview.lots)) return fieldError('lotTakes', 'R-43');
  const later = db.storageLots.find(
    (lot) =>
      data.lotTake?.some((take) => take.lotId === lot.id) && lot.businessDate > data.businessDate,
  );
  if (later) {
    return apiError(422, 'VALIDATION', 'The lot was bought later', {
      rule: '3.8.5-lot-backdate',
      details: { field: 'lotTakes', lotOn: later.businessDate },
    });
  }
  const takesCash = data.payment === 'PAID' || (data.advance ?? 0) > 0;
  if (data.payment !== 'RETRO' && takesCash) {
    // R-53 «in» (AN-116): a person of the farm's cash list.
    const receiver = cashPersonRefusal(
      request,
      'receivedById',
      data.receivedById ?? '',
      data.farmId,
      'IN',
      false,
    );
    if (receiver) return receiver;
  }
  return isLocked(data.farmId, data.businessDate) ? locked([data.farmId], data.businessDate) : null;
}

/** R-43 (P:15566-15625): every line an open lot of the sort, once, 0 < kq ≤ its rest, Σ ≤ the sale; the choice answered. */
function lotViolation(data: IncomeData, lots: ReturnType<typeof saleLotBlock>) {
  const takes = data.lotTake ?? [];
  if (!lots) return takes.length > 0 || !!data.lotVariety;
  if (lots.mode === 'FORCED' && lots.shortGram > 0) return true;
  if (lots.mode === 'CHOICE' && !data.lotSource) return true;
  if (data.lotSource === 'LOT' && takes.length === 0) return true;
  if (data.lotSource === 'OWN' && takes.length > 0) return true;
  const ids = takes.map((take) => take.lotId);
  return (
    new Set(ids).size !== ids.length ||
    takes.some(
      (take) =>
        take.quantityGram <= 0 || !lots.options.some((option) => option.lotId === take.lotId),
    ) ||
    lots.lines.some((line) => line.isOver) ||
    lots.isSumOver
  );
}

/** Records the income; a beh is an automatic `ÖD-` naming this sale (R-37, AN-99). */
function recordIncome(request: Request, data: IncomeData, isSale: boolean) {
  const retry = db.financeEvents.find(
    (item) => item.id === db.createdByClient.get(data.clientUuid),
  );
  if (retry) return moneyOk(request, bareDto(recordDto(retry)), 201);
  const violation = incomeViolation(request, data, isSale);
  if (violation) return violation;
  const sequence = String(
    db.financeEvents.filter((item) => item.docNo.startsWith('GS-')).length + 1,
  ).padStart(3, '0');
  const record: FinanceEvent = {
    id: `ev-gs-${sequence}`,
    farmId: data.farmId,
    docNo: `GS-${sequence}`,
    kind: 'INCOME',
    categoryId: isSale ? `fc-${data.farmId}-crop-sales` : (data.categoryId ?? ''),
    partyId: data.partyId ?? null,
    amount: incomePreview(data).amount,
    payment: data.payment,
    businessDate: data.businessDate,
    machineId: null,
    lines: null,
    note: textOf(data.note) || null,
    lateReason: textOf(data.dueLateReason) || null,
    objectGroup: null,
    isExport: data.isExport ?? false,
    dest: data.dest ? { country: data.dest.country, market: data.dest.market ?? null } : null,
    phiReason: textOf(data.phiReason) || null,
    shipReminderDays: data.shipReminderDays ?? null,
    shipmentIds: null,
    lotIds: null,
    purchaseLotId: null,
    lotTake: data.lotTake?.length
      ? data.lotTake.map((take) => ({
          ...take,
          varietyName:
            data.lotVariety?.name ??
            VARIETIES.find((item) => item.id === data.varietyId)?.name ??
            '',
        }))
      : null,
    product: data.varietyId
      ? productNameOf(data.varietyId)
      : data.lotVariety
        ? `${data.lotVariety.product} — ${data.lotVariety.name}`
        : textOf(data.productName) || null,
    quantityGram: data.quantityGram ?? null,
    dueDate: data.dueDate ?? null,
    assignedById: null,
    paidById: data.payment === 'PAID' ? (data.receivedById ?? null) : null,
    status: 'CONFIRMED',
    voidReason: null,
    createdAt: new Date().toISOString(),
    createdById: userFromRequest(request)?.id ?? null,
  };
  db.financeEvents = [record, ...db.financeEvents];
  db.createdByClient.set(data.clientUuid, record.id);
  if (data.partyId && data.payment === 'OWED' && (data.advance ?? 0) > 0) {
    const receipt = recordPayment(
      request,
      { id: data.partyId, kind: 'PARTY', farmId: data.farmId },
      {
        farmId: data.farmId,
        direction: 'IN',
        amount: data.advance ?? 0,
        businessDate: data.businessDate,
        targets: [record.id],
        receivedById: data.receivedById ?? '',
        note: `Beh — ${record.docNo}`,
        clientUuid: `${data.clientUuid}-beh`,
      },
    );
    // One transaction: a refused beh leaves no sale behind.
    if (receipt.status >= 400) {
      db.financeEvents = db.financeEvents.filter((item) => item.id !== record.id);
      db.createdByClient.delete(data.clientUuid);
      return receipt;
    }
  }
  if (isSale && data.taraLines?.length) writeSaleTara(request, data, record);
  return moneyOk(request, bareDto(recordDto(record)), 201);
}

/**
 * The sale's tara (P:15711-15720), checked by `incomeViolation`: one receipt per line from the sale's farm to the
 * customer on the sale date, `gonder` when it returns, else `satis` «… · qayıtmır». No expense record: tara that leaves
 * with a sale reaches maya by depreciation and its residual value (owner Q453 b, Z-07 b, BR-54; not modelled, Q465 a).
 */
function writeSaleTara(request: Request, data: IncomeData, sale: FinanceEvent) {
  const party = partyName(sale.partyId) ?? '';
  (data.taraLines ?? []).forEach((line) => {
    const type = db.taraTypes.find((item) => item.id === line.typeId);
    if (!type) return;
    const { id } = writeTaraMove(request, {
      farmId: sale.farmId,
      kind: line.returns ? 'gonder' : 'satis',
      typeId: type.id,
      qtyMilli: line.quantityMilli,
      from: `f:${sale.farmId}`,
      to: `p:${party}`,
      depositQepik: null,
      date: sale.businessDate,
      note: `Satış yükü ilə — ${sale.docNo}${line.returns ? '' : ' · qayıtmır'}`,
    });
    db.taraMoves = db.taraMoves.map((move) =>
      move.id === id ? { ...move, saleId: sale.id } : move,
    );
  });
}

const perKgE4 = (cost: number, gram: number) =>
  gram > 0 ? Math.round((cost * 100_000) / gram) : null;
/** Margin ₼/kq × 10⁴ from a price in qəpik per kq and a cost in ₼/kq × 10⁴. */
const spread = (price: number | null, cost: number | null) =>
  price === null || cost === null ? null : price * 100 - cost;

/** Sales far over the harvest facts (P:14231). */
function denominatorOf(harvestedGram: number, soldGram: number) {
  const ratio = harvestedGram > 0 ? soldGram / harvestedGram : 0;
  return (harvestedGram === 0 && soldGram > 0) || ratio >= 2
    ? { harvestedGram, soldGram, ratio: Math.round(ratio * 10) / 10 }
    : null;
}

/** The forecast figures of P:12049-12053 over a kvartal's season cost. */
function forecastFigures(
  cost: number,
  harvestGram: number,
  expectedGram: number,
  price: number | null,
) {
  const revenue = price === null ? null : Math.round((expectedGram * price) / 1000);
  return {
    costPerKgE4: cost > 0 ? perKgE4(cost, expectedGram) : null,
    revenue,
    margin: revenue === null ? null : revenue - cost,
    harvestPercent: harvestGram > 0 ? Math.round((harvestGram / expectedGram) * 100) : null,
  };
}

/**
 * The month's monthly staff (AN-126, AN-245): the registry's salary and pay day; a leaver stays up to the month of
 * the leave day (owner §34 Q8, P:7913-7914), a person hired later is not in it yet (AN-109).
 */
const salaryStaff = (farmIds: string[], month: string) =>
  EMPLOYEES.filter(
    (person) =>
      isLive(person) &&
      farmIds.includes(person.farmId) &&
      person.payMode === 'MONTHLY' &&
      (person.active || (person.leftOn ?? '').slice(0, 7) >= month) &&
      (person.hiredOn ?? '').slice(0, 7) <= month,
  );
const isSalaryOf = (item: FinanceEvent, personId: string) =>
  item.docNo.startsWith('MW-') && item.status !== 'VOID' && item.partyId === personId;

const nextMonth = (month: string) => {
  const [year, number] = month.split('-').map(Number) as [number, number];
  return number === 12 ? `${year + 1}-01` : `${year}-${String(number + 1).padStart(2, '0')}`;
};

/**
 * «Bu gün» pending salary groups (`_salPending`, P:7906-7922): from the farm's start month up to the previous month,
 * the monthly staff without the month's record; due on the first pay day number of the month after (the mock's pay
 * day is «1-5», so the 1st); only groups due today or earlier (P:9261). Oldest month first.
 */
export function salaryGroups(farmIds: string[]) {
  const today = todayIso();
  // Oldest month first across farms (P:7921, gate G-8).
  return farmIds
    .flatMap((farmId) => {
      const out = [];
      for (
        // The orchard's start month, written once in «Tənzimləmələr» (`userSalStart`, AN-109, AN-273).
        let month = FARM_SETTINGS[farmId]?.salaryStart?.month;
        month && month < today.slice(0, 7);
        month = nextMonth(month)
      ) {
        const open = salaryRows([farmId], month).filter((row) => !row.record);
        const dueDate = `${nextMonth(month)}-01`;
        if (open.length === 0 || dueDate > today) continue;
        out.push({
          farmId,
          farmName: farmName(farmId),
          month,
          count: open.length,
          amount: open.reduce((sum, row) => sum + row.cardSalary, 0),
          dueDate,
          overdueDays: Math.round((Date.parse(today) - Date.parse(dueDate)) / 86_400_000),
        });
      }
      return out;
    })
    .toSorted((a, b) => a.month.localeCompare(b.month));
}

/** One farm's pending salary months, oldest first (the lock's `unbookedSalaryMonths`, BE: as `/salaries/pending`). */
export const pendingSalaryMonths = (farmId: string) =>
  salaryGroups([farmId]).map((group) => group.month);

/** A monthly employee still owed a pending month's salary (its row in a pending month has no record; bx1-c:84). */
export const isOwedSalary = (person: { id: string; farmId: string }) =>
  pendingSalaryMonths(person.farmId).some((month) =>
    salaryRows([person.farmId], month).some((row) => row.employeeId === person.id && !row.record),
  );

/** The salary rows of F10 (S8:215); the employee is a party of the ledger from the first salary on. */
function salaryRows(farmIds: string[], month: string) {
  const balances = balanceRows(farmIds);
  const records = expenseRows(farmIds);
  return salaryStaff(farmIds, month).map((person) => {
    const events = db.financeEvents.filter((item) => isSalaryOf(item, person.id));
    const event = events.find((item) => item.note?.startsWith(month));
    const row = records.find((item) => item.id === event?.id);
    const balance = balances.find((item) => item.partyId === person.id)?.amount ?? 0;
    return {
      employeeId: person.id,
      /** The backend's sign (`SalaryListItemResponseDTO.balance`): positive = the farm owes, negative = an advance. */
      owed: -balance,
      name: staffName(person),
      position: person.position,
      payday: person.payday,
      farmId: person.farmId,
      farmName: farmName(person.farmId),
      cardSalary: person.salary ?? 0,
      advance: Math.max(0, balance),
      record:
        event && row
          ? {
              eventId: event.id,
              docNo: event.docNo,
              amount: event.amount,
              cardAmount: event.amount === person.salary ? null : person.salary,
              reason: event.lateReason,
              state: row.state,
              remaining: row.remaining,
              businessDate: event.businessDate,
            }
          : null,
      previous: events
        .filter((item) => item.note && item.note.slice(0, 7) < month)
        .flatMap((item) => {
          const open = records.find((entry) => entry.id === item.id)?.remaining ?? 0;
          return open > 0
            ? [
                {
                  eventId: item.id,
                  docNo: item.docNo,
                  month: item.note?.slice(0, 7) ?? '',
                  remaining: open,
                },
              ]
            : [];
        }),
    };
  });
}

/**
 * A row of `GET /v1/finance/salaries` (openapi `SalaryListItemResponseDTO`) + the pending keys (BR-69b, AN-126): the stamp's
 * state, remainder and note, the open salaries of earlier months. `attendanceDays` / `workDays` are the month sheet's
 * came days and closed-work days of the person (`attendanceReport`, the backend's figures; Q604 b, OC gate G-1).
 */
function salaryRowDto(row: ReturnType<typeof salaryRows>[number], sheet: AttendanceSheet['staff']) {
  const person = EMPLOYEES.find((item) => item.id === row.employeeId);
  const days = sheet.find((item) => item.employeeId === row.employeeId);
  const { record } = row;
  return {
    employeeId: row.employeeId,
    farmId: row.farmId,
    name: person?.name ?? row.name,
    surname: person?.surname ?? null,
    position: row.position,
    salary: person?.salary ?? null,
    active: person?.active ?? true,
    leftOn: person?.leftOn ?? null,
    attendanceDays: days?.cameDays ?? 0,
    workDays: days?.days ?? 0,
    balance: row.owed,
    booked: record
      ? {
          eventId: record.eventId,
          docNo: record.docNo,
          amount: record.amount,
          retro: false,
          businessDate: record.businessDate,
          state: record.state,
          remaining: record.remaining,
          note: record.reason,
        }
      : null,
    previous: row.previous,
  };
}

/** F10 figures: `paidNow ≤ min(amount, max(0, balance + amount))` (S8:214). */
function salaryPreview(farmIds: string[], data: z.infer<typeof salaryPreviewBody>) {
  const staff = salaryRows(farmIds, data.month);
  const rows = data.rows.map((line) => {
    const advance = staff.find((row) => row.employeeId === line.employeeId)?.advance ?? 0;
    const used = Math.min(advance, line.amount);
    const maxPaidNow = line.amount - used;
    const typed = line.paidNow ?? line.amount - used;
    const paidNow = line.isPaid ? Math.min(typed, maxPaidNow) : 0;
    const advanceUsed = used;
    return {
      employeeId: line.employeeId,
      paidNow,
      maxPaidNow,
      advanceUsed,
      debt: line.amount - paidNow - advanceUsed,
      isOver: line.isPaid && typed > maxPaidNow,
      amount: line.amount,
    };
  });
  const sum = (key: 'amount' | 'paidNow' | 'advanceUsed' | 'debt') =>
    rows.reduce((total, row) => total + row[key], 0);
  const farms = [
    ...new Set(
      rows.flatMap((row) => staff.find((item) => item.employeeId === row.employeeId)?.farmId ?? []),
    ),
  ];
  return {
    rows: rows.map(({ amount: _amount, ...row }) => row),
    total: sum('amount'),
    paidNowTotal: sum('paidNow'),
    advanceTotal: sum('advanceUsed'),
    debtTotal: sum('debt'),
    kassas: farms.map((farmId) => {
      const paidNow = rows
        .filter(
          (row) => staff.find((item) => item.employeeId === row.employeeId)?.farmId === farmId,
        )
        .reduce((total, row) => total + row.paidNow, 0);
      const balance = kassaOf(farmId);
      return { farmId, farmName: farmName(farmId), balance, paidNow, isOver: paidNow > balance };
    }),
  };
}

/**
 * An employee's balance in their orchard (`employee_balances`, 3.10-registry.md:158; AN-245) in the backend's sign
 * (openapi:42908, FF-b-5): positive = the orchard owes them (salary «veriləcək»), negative = an advance they hold; 0
 * until the first salary record. The ledger rows carry the party sign, hence the flip.
 */
export const employeeBalance = (person: { id: string; farmId: string }) =>
  0 - (balanceRows([person.farmId]).find((row) => row.partyId === person.id)?.amount ?? 0);

/**
 * A day-labour category's wage balance in its orchard (S3 RS2, AN-256), the same sign (BR-78): positive = completed
 * day-wage lines not yet paid («veriləcək»); a non-zero balance blocks the delete (B3).
 */
export const categoryBalance = (category: { id: string; farmId: string }) =>
  0 - (balanceRows([category.farmId]).find((row) => row.partyId === category.id)?.amount ?? 0);

/** The employee as a ledger party. The registry has no such type: the cast stays in the mock (AN-126). */
function ensureEmployeeParty(person: (typeof EMPLOYEES)[number]) {
  if (db.parties.some((item) => item.id === person.id)) return;
  const stamp = new Date().toISOString();
  db.parties = [
    ...db.parties,
    {
      id: person.id,
      farmId: person.farmId,
      type: 'EMPLOYEE' as Party['type'],
      name: staffName(person),
      legalForm: null,
      category: null,
      phone: null,
      address: null,
      taxId: null,
      note: null,
      active: true,
      source: 'USER',
      balance: null,
      createdAt: stamp,
      updatedAt: stamp,
    },
  ];
}

/** Every kvartal of the orchards, archived ones too: an archived kvartal stays in the reports (P:7884, P:12106). */
const mayaParcels = (farmIds: string[]) =>
  db.parcels.filter((item) => farmIds.includes(item.farmId));
/** Live trees of a sort in a kvartal (`sortTreesIn` P:7618-7622): the plantings' trees less their losses. */
const sortTrees = (parcelId: string | null, varietyId: string) => {
  const parcel = db.parcels.find((item) => item.id === parcelId);
  if (!parcel) return 0;
  return db.plantings
    .filter((item) => item.parcelId === parcelId && item.varietyId === varietyId)
    .reduce((sum, item) => sum + withCounts(item, parcel, db.losses).liveCount, 0);
};
/** `splitBySorts` (P:7624): by the trees of each sort, two-decimal manat, the last sort takes the rest. */
const splitBySorts = (parcelId: string | null, varietyIds: string[], amount: number) => {
  const weights = varietyIds.map((id) => sortTrees(parcelId, id));
  const total = weights.reduce((a, b) => a + b, 0);
  let left = amount;
  return varietyIds.map((varietyId, index) => {
    const part =
      index === varietyIds.length - 1
        ? left
        : Math.round(
            total > 0 ? (amount * (weights[index] ?? 0)) / total : amount / varietyIds.length,
          );
    left -= part;
    return { varietyId, amount: part };
  });
};
/** The lines of a wage record: one target sort (with the rows), several split by trees, none shared (P:15191). */
const wageLines = (entry: WorkEntry, amount: number) =>
  entry.varietyIds.length > 1
    ? splitBySorts(entry.parcelId, entry.varietyIds, amount).map((part) => ({
        parcelId: entry.parcelId,
        varietyId: part.varietyId,
        rowRanges: null,
        amount: part.amount,
      }))
    : [
        {
          parcelId: entry.parcelId,
          varietyId: entry.varietyIds[0] ?? null,
          rowRanges: rangesText(entry.rowRanges),
          amount,
        },
      ];

/**
 * The automatic wage records of completed (and yarımçıq) lines as the Məsrəf records the prototype books (P:15187-15200):
 * the crew wage with the crew as party, and the driver's pay with the driver; their cost is in the maya like any record
 * (crew-pay gate R2-6, Maya wage gate G-1..G-7, AN-152). The crew lines go to the explain modal.
 */
const WAGE_EVENTS = new WeakMap<
  FinanceEvent,
  { party: string; crew: string[]; noDetail?: boolean; harvest?: boolean }
>();
const isHarvestWork = (entry: WorkEntry) =>
  TASK_TYPES.find((item) => item.id === entry.taskTypeId)?.systemKey === 'HARVEST';
const crewLinesOf = (entry: WorkEntry) => [
  ...entry.crew.map((line) => {
    const name = WORKER_CATEGORIES.find((item) => item.id === line.categoryId)?.name ?? 'İşçi';
    const rate = line.rate ?? 0;
    return `${name} — ${String(line.headcount)} nəfər × ${comma(rate / 100)} ₼/gün = ${comma((line.headcount * rate) / 100)} ₼`;
  }),
  ...(entry.staffIds.length
    ? [`İşçi — ${String(entry.staffIds.length)} nəfər · aylıq maaşlı`]
    : []),
];
const wageEvents = (farmIds: string[]) =>
  db.workEntries
    .filter(
      (entry) =>
        farmIds.includes(entry.farmId) &&
        (entry.status === 'COMPLETED' || entry.status === 'PARTIAL'),
    )
    .flatMap((entry) => {
      const records: FinanceEvent[] = [];
      // «Sərmayə» capitalises only the crew record; the driver's pay stays a Məsrəf (P:15188-15200; gate R2-1).
      const amount = entry.wageStatus !== null && !entry.isCapex ? (entry.wageShare ?? 0) : 0;
      if (amount > 0) {
        const record = financeEvent({
          id: entry.id,
          farmId: entry.farmId,
          docNo: entry.wageDocNo ?? entry.docNo,
          kind: 'EXPENSE',
          categoryId: `fc-${entry.farmId}-labour`,
          amount,
          payment: entry.wageStatus === 'PAID' ? 'PAID' : 'OWED',
          businessDate: wageDateOf(entry.id, entry),
          note: wageNote(entry),
          assignedById: entry.assignedById,
          paidById: entry.paidById,
          lines: wageLines(entry, amount),
        });
        WAGE_EVENTS.set(record, {
          party: crewText(entry),
          crew: crewLinesOf(entry),
          harvest: isHarvestWork(entry),
        });
        records.push(record);
      }
      const driver = entry.driverPay;
      if (driver?.financeDocNo && (driver.amount ?? 0) > 0) {
        const record = financeEvent({
          id: driverRecordId(entry),
          farmId: entry.farmId,
          docNo: driver.financeDocNo,
          kind: 'EXPENSE',
          categoryId: `fc-${entry.farmId}-labour`,
          amount: driver.amount ?? 0,
          payment: 'OWED',
          businessDate: wageDateOf(driverRecordId(entry), entry),
          assignedById: entry.assignedById,
          lines: wageLines(entry, driver.amount ?? 0),
        });
        // Its «verən» and the line's crew (P:15198, P:12565); no record detail behind it in the app yet (gate R2-2,
        // the driver-pay record row in `task_plan.md`).
        WAGE_EVENTS.set(record, {
          party: entry.driverName ?? '',
          crew: crewLinesOf(entry),
          harvest: isHarvestWork(entry),
        });
        records.push(record);
      }
      return records;
    });
// A shipment cost goes on its loads, not into the cost price: it would count twice (N5, P:11968).
const mayaCosts = (farmIds: string[]) => [
  ...db.financeEvents.filter(
    (item) =>
      item.kind === 'EXPENSE' &&
      item.status === 'CONFIRMED' &&
      !item.shipmentIds?.length &&
      !item.lotIds?.length &&
      !item.purchaseLotId &&
      farmIds.includes(item.farmId),
  ),
  ...wageEvents(farmIds),
];
/**
 * R-07g field cost (`_fldR`, P:12120): not «Qablaşdırma», «Logistika» or the wage of harvest work (the mock has no tara
 * depreciation and no carry-in).
 */
const isFieldCost = (item: FinanceEvent) =>
  !WAGE_EVENTS.get(item)?.harvest &&
  !['Qablaşdırma', 'Logistika'].includes(categoryName(item.categoryId));
/** Harvest per variety of a kvartal, the facts dated in the season its row shows (P:12094-12100). */
const parcelHarvest = (parcelId: string, views: MayaViews) => {
  const byVariety = new Map<string, number>();
  const parcel = db.parcels.find((item) => item.id === parcelId);
  if (!parcel) return byVariety;
  for (const entry of db.workEntries) {
    if (entry.status !== 'COMPLETED' || entry.parcelId !== parcelId) continue;
    if (!inView(views, parcel.farmId, parcel.productId, entry.businessDate)) continue;
    for (const fact of entry.harvest) {
      byVariety.set(fact.varietyId, (byVariety.get(fact.varietyId) ?? 0) + fact.quantityGram);
    }
  }
  return byVariety;
};

/**
 * AN-123 (inferred): the cost model of `CreateMayaFunctions` (S8:206) in small: a line on a variety is direct cost, a
 * kvartal line is shared over its varieties by harvest weight, a whole-farm record over the kvartals by area.
 */
function mayaOverview(farmIds: string[], views: MayaViews = new Map()) {
  const parcels = mayaParcels(farmIds);
  const costs = mayaCosts(farmIds);
  const areaOf = (farmId: string) =>
    parcels
      .filter((item) => item.farmId === farmId)
      .reduce((sum, item) => sum + parcelFigures(item).areaM2, 0);
  const farmPool = (farmId: string) =>
    costs
      .filter((item) => item.farmId === farmId && !item.lines)
      .reduce((sum, item) => sum + item.amount, 0);

  const parcelRows = parcels.flatMap((parcel) => {
    const counts = (date: string) => inView(views, parcel.farmId, parcel.productId, date);
    const harvest = parcelHarvest(parcel.id, views);
    const total = [...harvest.values()].reduce((a, b) => a + b, 0);
    const lines = costs.flatMap((item) =>
      (item.lines ?? [])
        .flatMap((line) => expandLine(item.farmId, item.businessDate, line))
        .filter((line) => line.parcelId === parcel.id && counts(item.businessDate))
        .map((line) => ({ line, item })),
    );
    const direct = new Map<string, number>();
    let pool = 0;
    for (const { line } of lines) {
      if (line.varietyId)
        direct.set(line.varietyId, (direct.get(line.varietyId) ?? 0) + line.amount);
      else pool += line.amount;
    }
    // The orchard pool by hectare over the kvartals whose product has a season on the record date (P:12121-12124).
    const area = areaOf(parcel.farmId);
    const pooled = costs.filter(
      (item) => item.farmId === parcel.farmId && !item.lines && counts(item.businessDate),
    );
    const poolShare = (item: FinanceEvent) => {
      const inSeason = parcels
        .filter(
          (other) =>
            other.farmId === parcel.farmId &&
            inSeasonOn(other.farmId, other.productId, item.businessDate),
        )
        .reduce((sum, other) => sum + parcelFigures(other).areaM2, 0);
      return inSeason > 0 ? (item.amount * parcelFigures(parcel).areaM2) / inSeason : 0;
    };
    if (area > 0) pool += Math.round(pooled.reduce((sum, item) => sum + poolShare(item), 0));
    // R-07g carry-out (P:12173-12178): with «yığım bitdi» on D in the viewed season, the field cost dated after D.
    const season = viewedSeason(views, parcel.farmId, parcel.productId);
    const doneOn = (varietyId: string) =>
      season ? harvestDoneOn(db.seasonMarks, season, varietyId) : null;
    const fieldAfter = (day: string) => {
      const after = lines.filter(({ item }) => item.businessDate > day && isFieldCost(item));
      return {
        direct: (varietyId: string) =>
          after
            .filter(({ line }) => line.varietyId === varietyId)
            .reduce((sum, { line }) => sum + line.amount, 0),
        pool:
          after
            .filter(({ line }) => !line.varietyId)
            .reduce((sum, { line }) => sum + line.amount, 0) +
          (area > 0
            ? pooled
                .filter((item) => item.businessDate > day && isFieldCost(item))
                .reduce((sum, item) => sum + poolShare(item), 0)
            : 0),
      };
    };
    const ids = [...new Set([...harvest.keys(), ...direct.keys()])];
    const varieties = ids.map((id) => {
      const gram = harvest.get(id) ?? 0;
      const share = total > 0 ? Math.round((pool * gram) / total) : 0;
      const own = direct.get(id) ?? 0;
      const day = doneOn(id);
      const field = day ? fieldAfter(day) : null;
      const deferred = field
        ? Math.min(
            own + share,
            Math.round(field.direct(id) + (total > 0 ? (field.pool * gram) / total : 0)),
          )
        : 0;
      return {
        id,
        name: VARIETIES.find((item) => item.id === id)?.name ?? '',
        harvestGram: gram,
        direct: own,
        share,
        total: own + share - deferred,
        deferred,
        costPerKgE4: perKgE4(own + share - deferred, gram),
      };
    });
    const gross = pool + [...direct.values()].reduce((a, b) => a + b, 0);
    if (gross === 0 && total === 0) return [];
    const cost = gross - varieties.reduce((sum, row) => sum + row.deferred, 0);
    const rates = varieties.flatMap((row) => row.costPerKgE4 ?? []);
    const saved = db.mayaForecasts.get(parcel.id);
    return [
      {
        parcelId: parcel.id,
        farmId: parcel.farmId,
        name: parcelText(parcel.id),
        productId: parcel.productId,
        productName: PRODUCTS.find((item) => item.id === parcel.productId)?.name ?? '',
        varietiesText: varieties.map((row) => row.name).join(', '),
        harvestGram: total,
        cost,
        costMinE4: rates.length ? Math.min(...rates) : null,
        costMaxE4: rates.length ? Math.max(...rates) : null,
        unassignedHarvestGram: 0,
        forecast: saved
          ? { ...saved, ...forecastFigures(cost, total, saved.expectedGram, saved.price) }
          : null,
        pool,
        varieties,
      },
    ];
  });

  const salePrice = (farmId: string, name: string) => {
    const sales = salesOf([farmId]).filter(
      (row) => row.state !== 'VOID' && row.product?.endsWith(name) && row.quantityGram,
    );
    const gram = sales.reduce((sum, row) => sum + (row.quantityGram ?? 0), 0);
    const amount = sales.reduce((sum, row) => sum + row.amount, 0);
    return gram > 0 ? Math.round((amount * 1000) / gram) : null;
  };
  const groups = new Map<string, typeof parcelRows>();
  for (const row of parcelRows.filter((item) => item.varieties.length > 0)) {
    const key = `${row.farmId}|${row.productId}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const fruits = [...groups.entries()].map(([key, rows]) => {
    const first = rows[0];
    const merged = new Map<string, { id: string; harvestGram: number; cost: number }>();
    for (const row of rows.flatMap((item) => item.varieties)) {
      const found = merged.get(row.name) ?? { id: row.id, harvestGram: 0, cost: 0 };
      merged.set(row.name, {
        id: found.id,
        harvestGram: found.harvestGram + row.harvestGram,
        cost: found.cost + row.total,
      });
    }
    // Only what entered a variety: the share of a kvartal without harvest stays out of the cost price (P:12017).
    const harvestGram = [...merged.values()].reduce((sum, item) => sum + item.harvestGram, 0);
    const cost = [...merged.values()].reduce((sum, item) => sum + item.cost, 0);
    const costPerKg = perKgE4(cost, harvestGram);
    const farmId = first?.farmId ?? '';
    const prices = [...merged.keys()].map((name) => ({
      name,
      price: salePrice(farmId, name),
      ...(merged.get(name) ?? { id: '', harvestGram: 0, cost: 0 }),
    }));
    const sold = salesOf([farmId]).filter(
      (row) => row.state !== 'VOID' && prices.some((item) => row.product?.endsWith(item.name)),
    );
    const soldGram = sold.reduce((sum, row) => sum + (row.quantityGram ?? 0), 0);
    const soldAmount = sold.reduce((sum, row) => sum + row.amount, 0);
    const fruitPrice = soldGram > 0 ? Math.round((soldAmount * 1000) / soldGram) : null;
    return {
      key,
      farmName: farmName(farmId),
      productName: first?.productName ?? '',
      harvestGram,
      cost,
      costPerKgE4: costPerKg,
      salePrice: fruitPrice,
      marginE4: spread(fruitPrice, costPerKg),
      varieties: prices.map((item) => {
        const rate = perKgE4(item.cost, item.harvestGram);
        const off = rate !== null && costPerKg ? (rate - costPerKg) / costPerKg : 0;
        return {
          id: item.id,
          name: item.name,
          harvestGram: item.harvestGram,
          cost: item.cost,
          costPerKgE4: rate,
          salePrice: item.price,
          marginE4: spread(item.price, rate),
          deviationPercent: Math.abs(off) > 0.2 ? Math.round(off * 100) : null,
        };
      }),
    };
  });
  const noHarvest = parcelRows.filter((row) => row.harvestGram === 0 && row.pool > 0);
  const forecastGroups = new Map<string, typeof parcelRows>();
  for (const row of parcelRows.filter((item) => item.forecast?.revenue)) {
    const key = `${row.farmId}|${row.productId}`;
    forecastGroups.set(key, [...(forecastGroups.get(key) ?? []), row]);
  }
  const balance = productBalance(farmIds, views);
  return {
    // The rows still current (P:12092): «qalan {n} sezon cari» once a row shows its archive.
    seasonCount: db.seasons.filter(
      (item) =>
        item.status === 'OPEN' &&
        farmIds.includes(item.farmId) &&
        !views.has(viewKey(item.farmId, item.productId)),
    ).length,
    // The archive chips in row order (P:12086-12088).
    archive: farmIds.flatMap((farmId) =>
      db.seasons
        .filter(
          (item) =>
            item.farmId === farmId && views.get(viewKey(farmId, item.productId)) === item.id,
        )
        .map((item) => ({
          seasonId: item.id,
          farmName: farmName(farmId),
          productName: PRODUCTS.find((product) => product.id === item.productId)?.name ?? '',
          startOn: item.startOn,
          endOn: item.endOn,
        }))
        .toSorted((a, b) => a.productName.localeCompare(b.productName, 'az')),
    ),
    attention: {
      denominator: denominatorOf(
        balance.reduce((sum, row) => sum + row.harvestedGram, 0),
        balance.reduce((sum, row) => sum + row.soldGram, 0),
      ),
      // No planting year in the mock's maya: no kvartal counts as young here.
      young: null,
      noHarvest: noHarvest.length
        ? {
            amount: noHarvest.reduce((sum, row) => sum + row.pool, 0),
            parcels: noHarvest.map((row) => row.name),
          }
        : null,
    },
    unpriced: null,
    forecastSales: [...forecastGroups.values()].flatMap((rows) => {
      const first = rows[0];
      if (!first) return [];
      const expected = rows.reduce((sum, row) => sum + (row.forecast?.revenue ?? 0), 0);
      const names = VARIETIES.filter((item) => item.productId === first.productId);
      const actual = salesOf([first.farmId])
        .filter(
          (row) => row.state !== 'VOID' && names.some((item) => row.product?.endsWith(item.name)),
        )
        .reduce((sum, row) => sum + row.amount, 0);
      return [
        {
          farmName: farmName(first.farmId),
          productName: first.productName,
          expected,
          actual,
          percent: Math.round((actual / expected) * 100),
        },
      ];
    }),
    fruits: fruits.toSorted((a, b) =>
      `${a.farmName}${a.productName}`.localeCompare(`${b.farmName}${b.productName}`),
    ),
    // `farmId` is the row's orchard (AN-192); the mock's own keys (`productId`, `pool`) ride along, the schema drops them.
    parcels: parcelRows,
    unallocated: farmIds.flatMap((farmId) => {
      const amount = farmPool(farmId);
      return amount > 0 && areaOf(farmId) === 0 ? [{ farmName: farmName(farmId), amount }] : [];
    }),
  };
}

type MayaSplitType = 'TARGETED' | 'SHARED' | 'FARM';

/** Every cost record split down to kvartal × variety by the rule of `mayaOverview`; amounts are exact, not rounded. */
function mayaLines(farmIds: string[], views: MayaViews) {
  const parcels = mayaParcels(farmIds);
  const counts = (event: FinanceEvent, parcel: (typeof parcels)[number]) =>
    inView(views, parcel.farmId, parcel.productId, event.businessDate);
  const overWeight = (
    event: FinanceEvent,
    parcel: (typeof parcels)[number],
    amount: number,
    type: MayaSplitType,
  ) => {
    if (!counts(event, parcel)) return [];
    const harvest = parcelHarvest(parcel.id, views);
    const total = [...harvest.values()].reduce((a, b) => a + b, 0);
    return [...harvest].map(([varietyId, gram]) => ({
      event,
      parcel,
      varietyId,
      type,
      exact: (amount * gram) / total,
    }));
  };
  return mayaCosts(farmIds).flatMap((event) => {
    const { lines } = event;
    if (!lines) {
      const own = parcels.filter((item) => item.farmId === event.farmId);
      const area = own.reduce((sum, item) => sum + parcelFigures(item).areaM2, 0);
      // No area to share it over: `unallocated` of the overview.
      if (area === 0) return [];
      return own.flatMap((parcel) =>
        overWeight(event, parcel, (event.amount * parcelFigures(parcel).areaM2) / area, 'FARM'),
      );
    }
    return lines
      .flatMap((stored) => expandLine(event.farmId, event.businessDate, stored))
      .flatMap((line) => {
        const parcel = parcels.find((item) => item.id === line.parcelId);
        if (!parcel || !counts(event, parcel)) return [];
        return line.varietyId
          ? [
              {
                event,
                parcel,
                varietyId: line.varietyId,
                type: 'TARGETED',
                exact: line.amount,
              },
            ]
          : overWeight(event, parcel, line.amount, 'SHARED');
      });
  });
}

/** Whole qəpik per line whose sum is the rounded total: the largest remainders take the rest (P:12460, R-05). */
function footed(values: number[]) {
  const floors = values.map(Math.floor);
  let left = Math.round(values.reduce((a, b) => a + b, 0)) - floors.reduce((a, b) => a + b, 0);
  const order = values
    .map((value, index) => ({ index, part: value - Math.floor(value) }))
    .toSorted((a, b) => b.part - a.part);
  for (const { index } of order) {
    if (left <= 0) break;
    floors[index] = (floors[index] ?? 0) + 1;
    left -= 1;
  }
  return floors;
}

type MayaLineRow = ReturnType<typeof mayaLines>[number];

/** The rows both Xərc-izahat reads start from (P:12443): everything but the category. */
function mayaFiltered(
  farmIds: string[],
  query: URLSearchParams,
  views: MayaViews = mayaViews(farmIds, query),
) {
  const parcelId = query.get('parcelId');
  const varietyId = query.get('varietyId');
  const type = query.get('type');
  const q = query.get('q')?.trim().toLowerCase();
  return mayaLines(farmIds, views).filter(
    (row) =>
      (!parcelId || row.parcel.id === parcelId) &&
      (!varietyId || row.varietyId === varietyId) &&
      (!type || row.type === type) &&
      (!q ||
        // The search reads the party, the doc and the description (P:12614; Maya wage gate G-4).
        `${WAGE_EVENTS.get(row.event)?.party ?? partyName(row.event.partyId) ?? ''} ${row.event.docNo} ${mayaDescription(row.event)}`
          .toLowerCase()
          .includes(q)),
  );
}

/** «{cat} (avto — iş haqqı)» for a wage record, «{cat} (maaş)» for a monthly salary (P:12563-12565). */
const mayaDescription = (event: FinanceEvent) =>
  WAGE_EVENTS.has(event)
    ? `${categoryName(event.categoryId)} (avto — iş haqqı)`
    : event.docNo.startsWith('MW-')
      ? `${categoryName(event.categoryId)} (maaş)`
      : categoryName(event.categoryId);

/** One row per record, newest first (P:12440, P:12445). */
function mayaRecords(lines: MayaLineRow[]) {
  const groups = new Map<string, MayaLineRow[]>();
  for (const line of lines) {
    groups.set(line.event.id, [...(groups.get(line.event.id) ?? []), line]);
  }
  return [...groups.values()]
    .flatMap((rows) => {
      const event = rows[0]?.event;
      if (!event) return [];
      const parts = footed(rows.map((row) => row.exact));
      return [
        {
          key: event.id,
          eventId: WAGE_EVENTS.get(event)?.noDetail ? null : event.id,
          businessDate: event.businessDate,
          docNo: event.docNo,
          description: mayaDescription(event),
          categoryId: event.categoryId,
          partyName: WAGE_EVENTS.get(event)?.party ?? partyName(event.partyId),
          assignedByName: personName(event.assignedById),
          paidByName: personName(event.paidById),
          fullAmount: event.amount,
          amount: parts.reduce((a, b) => a + b, 0),
          lines: rows.map((row, index) => ({
            farmId: row.parcel.farmId,
            parcelId: row.parcel.id,
            parcelName: parcelText(row.parcel.id),
            varietyId: row.varietyId,
            varietyName: VARIETIES.find((item) => item.id === row.varietyId)?.name ?? '',
            type: row.type,
            sharePercent:
              event.amount > 0 ? Math.round((row.exact / event.amount) * 1000) / 10 : 100,
            amount: parts[index] ?? 0,
            crew: WAGE_EVENTS.get(event)?.crew ?? [],
            materialText: null,
          })),
        },
      ];
    })
    .toSorted(
      (a, b) =>
        b.businessDate.localeCompare(a.businessDate) ||
        b.docNo.localeCompare(a.docNo, 'az', { numeric: true }),
    );
}

type MockSeason = (typeof db.seasons)[number];
/** The season a season-scoped read names (openapi `farmId` + `seasonId`), in the caller's scope; else none (404). */
function seasonOfRead(request: Request) {
  const query = params(request);
  const scoped = farmsOf(request);
  const farmId = query.get('farmId');
  return (
    db.seasons.find(
      (item) =>
        item.id === query.get('seasonId') &&
        item.farmId === farmId &&
        (scoped ?? []).some((farm) => farm.id === farmId),
    ) ?? null
  );
}
/** The model of `mayaOverview` on one season: its (farm, product) row shows exactly that season. */
const seasonView = (season: MockSeason): MayaViews =>
  new Map([[viewKey(season.farmId, season.productId), season.id]]);
/** One season's harvest minus sales by variety (`/finance/product-balance`; the sales-over-harvest alert). */
export const seasonProductBalance = (season: MockSeason) =>
  productBalance([season.farmId], seasonView(season)).filter(
    (row) => VARIETIES.find((item) => item.id === row.varietyId)?.productId === season.productId,
  );
const mayaSeasonDto = (season: MockSeason) => ({
  id: season.id,
  productId: season.productId,
  startOn: season.startOn,
  endOn: season.endOn,
  status: season.status,
});
const MAYA_BASIS = { TARGETED: 'VARIETY', SHARED: 'PARCEL', FARM: 'FARM' } as const;

/**
 * openapi `GET /v1/finance/maya` (`MayaResponseDTO`, BW8j5; moved from the plantings mock, draft §13 item 8): one
 * season's cells, fruit and varieties from the model of `mayaOverview`. Beside the DTO the keys the plantings sort table
 * reads when present (pending BR-64, AN-135): a variety's young harvest, its R-07g carry out and carry in.
 */
function seasonMaya(season: MockSeason, parcelId: string | null, varietyId: string | null) {
  const overview = mayaOverview([season.farmId], seasonView(season));
  const rows = overview.parcels.filter((row) => row.productId === season.productId);
  const fruit = overview.fruits.find(
    (item) => item.key === viewKey(season.farmId, season.productId),
  );
  const golden = SEASON_MAYA[season.id];
  const fruitRate = fruit?.costPerKgE4 ?? null;
  const lines = rows
    .flatMap((row) =>
      row.varieties.length
        ? row.varieties.map((variety) => ({
            parcelId: row.parcelId,
            varietyId: variety.id as string | null,
            young: false,
            harvestGram: variety.harvestGram,
            directAmount: variety.direct,
            sharedAmount: variety.share,
            carriedAmount: variety.deferred,
            totalAmount: variety.total,
            costPerKgE4: variety.costPerKgE4,
            unpriced: false,
          }))
        : [
            {
              parcelId: row.parcelId,
              varietyId: null,
              young: false,
              harvestGram: 0,
              directAmount: 0,
              sharedAmount: row.cost,
              carriedAmount: 0,
              totalAmount: row.cost,
              costPerKgE4: null,
              unpriced: false,
            },
          ],
    )
    .filter(
      (line) =>
        (!parcelId || line.parcelId === parcelId) && (!varietyId || line.varietyId === varietyId),
    );
  return {
    season: mayaSeasonDto(season),
    lines,
    fruit: {
      harvestGram: fruit?.harvestGram ?? 0,
      totalAmount: fruit?.cost ?? 0,
      costPerKgE4: fruitRate,
      unpriced: false,
      youngHarvestGram: golden?.totals.youngHarvestGram ?? 0,
    },
    varieties: (fruit?.varieties ?? []).map((variety) => {
      const off =
        variety.costPerKgE4 !== null && fruitRate
          ? (variety.costPerKgE4 - fruitRate) / fruitRate
          : null;
      const seed = golden?.varieties.find((item) => item.varietyId === variety.id);
      return {
        varietyId: variety.id,
        harvestGram: variety.harvestGram,
        totalAmount: variety.cost,
        costPerKgE4: variety.costPerKgE4,
        unpriced: false,
        deviationBp: off === null ? null : Math.round(off * 10_000),
        deviates: off !== null && Math.abs(off) > 0.2,
        youngHarvestGram: seed?.youngHarvestGram ?? 0,
        deferredAmount: rows
          .flatMap((row) => row.varieties)
          .filter((item) => item.id === variety.id)
          .reduce((sum, item) => sum + item.deferred, 0),
        carriedInAmount: seed?.carriedInQepik ?? 0,
      };
    }),
    youngCapitalAmount: 0,
    unassignedAmount: rows
      .filter((row) => row.harvestGram === 0 && row.pool > 0)
      .reduce((sum, row) => sum + row.pool, 0),
    incomplete: false,
  };
}

/** The maya without «Pul məbləğlərini görür»: the backend leaves these keys out (`finance-money-mask.interceptor.ts`). */
const MAYA_MONEY_KEYS = new Set([
  'directAmount',
  'sharedAmount',
  'carriedAmount',
  'totalAmount',
  'costPerKgE4',
  'unpriced',
  'deviationBp',
  'deviates',
  'deferredAmount',
  'carriedInAmount',
  'youngCapitalAmount',
  'unassignedAmount',
  'incomplete',
]);
const withoutMayaMoney = (maya: ReturnType<typeof seasonMaya>): unknown =>
  JSON.parse(
    JSON.stringify(maya, (key, value: unknown) => (MAYA_MONEY_KEYS.has(key) ? undefined : value)),
  );

/** Xərc-izahat lines of one season under the filters (the pending `type`, `q`, `categoryId` too, BR-64). */
function seasonLines(season: MockSeason, query: URLSearchParams, withCategory: boolean) {
  const categoryId = withCategory ? query.get('categoryId') : null;
  return mayaFiltered([season.farmId], query, seasonView(season)).filter(
    (row) =>
      row.parcel.productId === season.productId &&
      (!categoryId || row.event.categoryId === categoryId),
  );
}

/**
 * openapi `GET /v1/finance/maya/explain` (`MayaShareResponseDTO` page, BW8j5): one row per share, records newest
 * first; the mock's words are data alone (no English of their own). The head's figures are in `meta.sum`.
 */
function seasonShares(request: Request, season: MockSeason) {
  const query = params(request);
  const records = mayaRecords(seasonLines(season, query, true));
  const shares = records.flatMap((record) =>
    record.lines.map((line) => ({
      source: 'EVENT',
      eventId: record.eventId,
      workEntryId: null,
      materialId: null,
      docNo: record.docNo,
      businessDate: record.businessDate,
      categoryId: record.categoryId,
      basis: MAYA_BASIS[line.type as keyof typeof MAYA_BASIS],
      overNorm: false,
      unpriced: false,
      amount: line.amount,
      itemAmount: record.fullAmount,
      recordKey: record.key,
      recordAmount: record.amount,
      description: record.description,
      descriptionEn: null,
      partyName: record.partyName,
      assignedByName: record.assignedByName,
      paidByName: record.paidByName,
      farmId: line.farmId,
      parcelId: line.parcelId,
      parcelName: line.parcelName,
      varietyId: line.varietyId,
      sharePercent: line.sharePercent,
      crew: line.crew,
      crewEn: line.crew,
      materialText: line.materialText,
      carrySeasonId: null,
    })),
  );
  const pageNumber = Math.max(1, Number(query.get('page') ?? 1));
  const limit = Math.min(100, Math.max(1, Number(query.get('limit') ?? 20)));
  const start = (pageNumber - 1) * limit;
  // A variety without a kvartal: its cost on kvartals without its harvest (P:12518).
  const varietyId = query.get('varietyId');
  const cells =
    varietyId && !query.get('parcelId') ? seasonMaya(season, null, varietyId).lines : [];
  const harvested = cells.some((cell) => cell.harvestGram > 0);
  return HttpResponse.json({
    data: masked(request, shares.slice(start, start + limit)),
    meta: {
      requestId: 'mock',
      page: pageNumber,
      limit,
      total: shares.length,
      totalCapped: false,
      sum: masked(request, {
        recordCount: records.length,
        noHarvestCost: harvested
          ? cells
              .filter((cell) => cell.harvestGram === 0)
              .reduce((sum, cell) => sum + cell.totalAmount, 0)
          : 0,
      }),
    },
  });
}

/** openapi `GET /v1/finance/maya/categories` (BW8j5). */
function seasonCategories(season: MockSeason, query: URLSearchParams) {
  const lines = seasonLines(season, query, false);
  const total = lines.reduce((sum, row) => sum + row.exact, 0);
  const byCategory = new Map<string, number>();
  for (const row of lines) {
    const id = row.event.categoryId;
    byCategory.set(id, (byCategory.get(id) ?? 0) + row.exact);
  }
  return [...byCategory]
    .toSorted((a, b) => b[1] - a[1])
    .map(([categoryId, exact]) => ({
      source: 'EVENT',
      categoryId,
      amount: Math.round(exact),
      sharePercent: Math.round((exact / total) * 1000) / 10,
    }));
}

/** The season's sales of its product (a sale names «{meyvə} — {sort}», matched exactly), live and dated in it. */
function seasonSales(season: MockSeason) {
  const product = PRODUCTS.find((item) => item.id === season.productId)?.name ?? '';
  const views = seasonView(season);
  return salesOf([season.farmId]).filter(
    (row) =>
      row.state !== 'VOID' &&
      row.product?.split(' — ')[0] === product &&
      inView(views, season.farmId, season.productId, row.businessDate),
  );
}

/** openapi `GET /v1/finance/maya/forecast` (`SeasonForecastResponseDTO`, BW8j5): the season's kvartals with a forecast. */
function seasonForecast(season: MockSeason) {
  const overview = mayaOverview([season.farmId], seasonView(season));
  const parcels = db.parcels
    .filter(
      (item) =>
        item.farmId === season.farmId &&
        item.productId === season.productId &&
        db.mayaForecasts.has(item.id),
    )
    .map((parcel) => {
      const saved = db.mayaForecasts.get(parcel.id) ?? { expectedGram: 0, price: null };
      const row = overview.parcels.find((item) => item.parcelId === parcel.id);
      const cost = row?.cost ?? 0;
      const harvest = row?.harvestGram ?? 0;
      const figures = forecastFigures(cost, harvest, saved.expectedGram, saved.price);
      return {
        parcelId: parcel.id,
        expectedGram: saved.expectedGram,
        expectedPrice: saved.price,
        expectedRevenue: figures.revenue,
        seasonCost: cost,
        margin: figures.margin,
        harvestedGram: harvest,
        harvestedBp: Math.round((harvest / saved.expectedGram) * 10_000),
        forecastCostPerKgE4: perKgE4(cost, saved.expectedGram) ?? 0,
      };
    });
  const expectedRevenue = parcels.reduce((sum, row) => sum + (row.expectedRevenue ?? 0), 0);
  const actualRevenue = seasonSales(season).reduce((sum, row) => sum + row.amount, 0);
  return {
    parcels,
    expectedRevenue,
    actualRevenue,
    actualBp: expectedRevenue > 0 ? Math.round((actualRevenue / expectedRevenue) * 10_000) : null,
  };
}

/** openapi `GET /v1/finance/income-summary` with `seasonId` (`IncomeSummaryResponseDTO`, BW8j5). */
function seasonIncome(season: MockSeason) {
  const sales = seasonSales(season);
  const fruit = mayaOverview([season.farmId], seasonView(season)).fruits.find(
    (item) => item.key === viewKey(season.farmId, season.productId),
  );
  const varieties = VARIETIES.filter(
    (item) => item.farmId === season.farmId && item.productId === season.productId,
  ).flatMap((variety) => {
    const sold = sales.filter((row) => row.product?.split(' — ')[1] === variety.name);
    const soldGram = sold.reduce((sum, row) => sum + (row.quantityGram ?? 0), 0);
    const revenue = sold.reduce((sum, row) => sum + row.amount, 0);
    const maya = fruit?.varieties.find((item) => item.id === variety.id);
    const harvestGram = maya?.harvestGram ?? 0;
    const totalAmount = maya?.cost ?? 0;
    if (soldGram === 0 && harvestGram === 0) return [];
    const costOfSold = harvestGram > 0 ? Math.round((totalAmount * soldGram) / harvestGram) : null;
    return [
      {
        varietyId: variety.id,
        soldGram,
        revenue,
        averagePriceE4: soldGram > 0 ? Math.round((revenue * 100_000) / soldGram) : null,
        harvestGram,
        totalAmount,
        costPerKgE4: maya?.costPerKgE4 ?? null,
        costOfSold,
        margin: costOfSold === null ? null : revenue - costOfSold,
        denominatorSuspect: soldGram > harvestGram,
      },
    ];
  });
  const saleTypes = (['LOCAL', 'EXPORT'] as const)
    .map((saleType) => {
      const rows = sales.filter((row) => row.isExport === (saleType === 'EXPORT'));
      return {
        saleType,
        soldGram: rows.reduce((sum, row) => sum + (row.quantityGram ?? 0), 0),
        revenue: rows.reduce((sum, row) => sum + row.amount, 0),
        saleCount: rows.length,
      };
    })
    .filter((row) => row.saleCount > 0)
    .toSorted((a, b) => b.revenue - a.revenue);
  return {
    season: mayaSeasonDto(season),
    varieties,
    saleTypes,
    revenueAmount: varieties.reduce((sum, row) => sum + row.revenue, 0),
    soldGram: varieties.reduce((sum, row) => sum + row.soldGram, 0),
  };
}

/** The sale's share of a channel (P:10832): amount share in whole percents, weighted price, record count. */
function channelCard(key: 'LOCAL' | 'EXPORT', rows: SaleMockRow[], total: number) {
  const amount = rows.reduce((sum, row) => sum + row.amount, 0);
  const gram = rows.reduce((sum, row) => sum + (row.quantityGram ?? 0), 0);
  return {
    key,
    amount,
    count: rows.length,
    averagePrice: gram > 0 ? Math.round((amount * 1000) / gram) : null,
    sharePercent: total > 0 ? Math.round((amount / total) * 100) : 0,
  };
}

/**
 * The live farm-variety cost price, ₼/kq × 10⁴ (N5): a sale names «{meyvə} — {sort}» (productNameOf), matched exactly so
 * «Gala» never takes «Royal Gala».
 */
function varietyRates(farmIds: string[]) {
  return mayaOverview(farmIds).fruits.flatMap((fruit) =>
    fruit.varieties.map((variety) => ({
      farmId: fruit.key.split('|')[0],
      product: `${fruit.productName} — ${variety.name}`,
      rate: variety.costPerKgE4,
    })),
  );
}

/**
 * Linked expenses split by weight over the loads or lots they name (P:12120-12125, P:12304-12312): per target its
 * record, amount and share (one decimal, null when the record names only it).
 */
function linkedShares(
  idsOf: (item: FinanceEvent) => string[] | null,
  weightOf: (id: string) => number,
  lastTakesRest: boolean,
) {
  const linked = new Map<
    string,
    { event: FinanceEvent; amount: number; sharePercent: number | null }[]
  >();
  for (const item of db.financeEvents) {
    const ids = idsOf(item);
    if (item.kind !== 'EXPENSE' || item.status !== 'CONFIRMED' || !ids?.length) continue;
    const total = ids.reduce((sum, id) => sum + weightOf(id), 0);
    let given = 0;
    ids.forEach((id, index) => {
      const share = total > 0 ? weightOf(id) / total : 1 / ids.length;
      const amount =
        lastTakesRest && index === ids.length - 1
          ? item.amount - given
          : Math.round(item.amount * share);
      given += amount;
      linked.set(id, [
        ...(linked.get(id) ?? []),
        {
          event: item,
          amount,
          sharePercent: ids.length > 1 ? Math.round(share * 1000) / 10 : null,
        },
      ]);
    });
  }
  return linked;
}

/**
 * AN-111 (inferred): a lot's card (P:12127-12139, P:12254-12265). Production per variety at the live variety cost price
 * (a purchase at its price), linked expenses shared over the lots by weight, then inside a lot by variety weight
 * (R-41); the remainder is the lines minus what sales took (R-40; `lotTake` comes with 17r-4).
 */
export function storageLotCards(farmIds: string[], onlyId?: string) {
  const today = todayIso();
  const rates = varietyRates(farmIds);
  const lots = db.storageLots.filter(
    (lot) => farmIds.includes(lot.farmId) && (onlyId ? lot.id === onlyId : lot.status !== 'VOID'),
  );
  const registry = new Map(farmIds.map((farmId) => [farmId, expenseRows([farmId])]));
  const weightOf = (id: string) =>
    db.storageLots
      .find((lot) => lot.id === id)
      ?.lines.reduce((sum, line) => sum + line.quantityGram, 0) ?? 0;
  // The last lot takes the rest, so the shares foot to the record (R-05, P:12124).
  const linked = linkedShares((item) => item.lotIds, weightOf, true);
  return lots
    .toSorted(
      (a, b) => b.businessDate.localeCompare(a.businessDate) || b.docNo.localeCompare(a.docNo),
    )
    .map((lot) => {
      const gram = lot.lines.reduce((sum, line) => sum + line.quantityGram, 0);
      const expenses = (linked.get(lot.id) ?? []).toSorted((a, b) =>
        a.event.businessDate.localeCompare(b.event.businessDate),
      );
      const linkedCost = expenses.reduce((sum, line) => sum + line.amount, 0);
      let given = 0;
      const varieties = lot.lines.map((line, index) => {
        const rate = lot.isPurchase
          ? line.unitPrice === null
            ? null
            : line.unitPrice * 100
          : (rates.find(
              (item) =>
                item.farmId === lot.farmId &&
                item.product === `${lot.product} — ${line.varietyName}`,
            )?.rate ?? null);
        const production = rate === null ? null : Math.round((line.quantityGram * rate) / 100_000);
        // The last variety takes the rest, so the variety totals foot to the lot (R-05).
        const share =
          index === lot.lines.length - 1
            ? linkedCost - given
            : gram > 0
              ? Math.round((linkedCost * line.quantityGram) / gram)
              : 0;
        given += share;
        const soldGram = lotTakenGram(lot.id, line.varietyName);
        return {
          varietyName: line.varietyName,
          quantityGram: line.quantityGram,
          soldGram,
          remainingGram: line.quantityGram - soldGram,
          rateE4: rate,
          production,
          amount: production === null ? null : production + share,
          costPerKgE4: production === null ? null : perKgE4(production + share, line.quantityGram),
        };
      });
      const isComplete = varieties.every((item) => item.production !== null);
      const fullCost =
        varieties.reduce((sum, item) => sum + (item.production ?? 0), 0) + linkedCost;
      const ageDays = Math.max(0, daysSince(lot.businessDate, today));
      const purchase = db.financeEvents.find((item) => item.id === lot.purchaseEventId);
      const purchaseRow = purchase
        ? registry.get(lot.farmId)?.find((item) => item.id === purchase.id)
        : undefined;
      return {
        id: lot.id,
        docNo: lot.docNo,
        farmId: lot.farmId,
        farmName: farmName(lot.farmId),
        costCategoryId:
          FINANCE_CATEGORIES.find((item) => item.id === `fc-${lot.farmId}-logistics`)?.id ?? null,
        businessDate: lot.businessDate,
        product: lot.product,
        varieties: lot.lines.map((line) => line.varietyName),
        isPurchase: lot.isPurchase,
        location:
          lot.location.kind === 'OWN'
            ? { kind: 'OWN' as const, name: farmName(lot.farmId) }
            : { kind: 'EXTERNAL' as const, name: lot.location.partyName },
        quantityGram: gram,
        remainingGram: varieties.reduce((sum, item) => sum + item.remainingGram, 0),
        soldGram: varieties.reduce((sum, item) => sum + item.soldGram, 0),
        fullCost,
        isComplete,
        costPerKgE4: isComplete ? perKgE4(fullCost, gram) : null,
        // What the unsold remainder is worth at the varieties' lot cost (P:12274); a variety without one adds 0.
        remainderValue: varieties.reduce(
          (sum, item) =>
            sum +
            (item.remainingGram > 0 && item.amount !== null && item.quantityGram > 0
              ? Math.round((item.amount * item.remainingGram) / item.quantityGram)
              : 0),
          0,
        ),
        ageDays,
        warnDays: lot.warnDays,
        isOverdue: lot.status === 'OPEN' && ageDays > lot.warnDays,
        status: lot.status,
        note: lot.note,
        createdByName: lot.createdByName,
        createdAt: lot.createdAt,
        closed: lot.closed,
        reopened: lot.reopened,
        purchase:
          purchase && purchaseRow
            ? {
                docNo: purchase.docNo,
                partyName: partyName(purchase.partyId),
                amount: purchase.amount,
                // Only cash or nisyə: the lot form writes no «köhnə qeyd» purchase (P:12213).
                state: purchaseRow.state,
                remaining: purchaseRow.remaining,
                dueDate: purchase.dueDate,
              }
            : null,
        varietyRows: varieties,
        expenses: expenses.map((line) => ({
          kind: 'EXPENSE' as const,
          eventId: line.event.id,
          docNo: line.event.docNo,
          categoryName: categoryName(line.event.categoryId),
          partyName: partyName(line.event.partyId),
          businessDate: line.event.businessDate,
          payment: line.event.payment,
          recordAmount: line.event.amount,
          sharePercent: line.sharePercent,
          amount: line.amount,
          perKgE4: perKgE4(line.amount, gram) ?? 0,
        })),
      };
    });
}

/** The mock's load: the card figures and the sale facts the list and the pending card keys read (BR-61). */
type LoadCard = ShipmentFigures & {
  id: string;
  farmId: string;
  costCategoryId: string | null;
  docNo: string;
  partyName: string | null;
  quantityGram: number;
  unitPrice: number;
  revenue: number;
  isExport: boolean;
  destination: { country: string; market: string | null } | null;
  reminderDays: number;
  ageDays: number;
  isOverdue: boolean;
  closed: { closedAt: string; closedByName: string | null } | null;
};

/** One load per live sale with a weight (P:12302); the card and the record's `isShipment` both ask this. */
const isLoad = (sale: SaleMockRow) => sale.state !== 'VOID' && (sale.quantityGram ?? 0) > 0;

/** Days a load may stay open before the amber reminder (P:12337; the sale form's default, P:5783). */
const SHIP_REMINDER_DAYS = 30;

/**
 * AN-112 (inferred): one load per live sale with a weight (P:12302). Full cost = weight × the farm-variety cost price
 * (live, N5) + its linked expenses, an expense over several loads shared by weight (P:12309). No variety cost price =
 * incomplete: the known part stays, no net. A closed load keeps the figures of its closing (P:12339, P:16031); age and
 * reminder stay live. A lot sale costs its lots at their sort maya (F2-01); the season is the crop season of the earliest
 * live lot or the sale (P:12511). No tara line: the backend's shipment figures exclude tara (owner Q453 b).
 */
export function shipmentCards(farmIds: string[]) {
  const today = todayIso();
  const rates = varietyRates(farmIds);
  const weightOf = (id: string) => {
    const sale = db.financeEvents.find((item) => item.id === id && item.status === 'CONFIRMED');
    return sale?.quantityGram ?? 0;
  };
  // Each load rounds on its own, like the prototype (P:12311).
  const linked = linkedShares((item) => item.shipmentIds, weightOf, false);
  return salesOf(farmIds)
    .filter(isLoad)
    .toSorted(
      (a, b) =>
        b.businessDate.localeCompare(a.businessDate) || b.createdAt.localeCompare(a.createdAt),
    )
    .map((sale): LoadCard & { businessDate: string; product: string; seasonDate: string } => {
      const gram = sale.quantityGram ?? 0;
      const event = db.financeEvents.find((item) => item.id === sale.id);
      const closure = db.shipmentClosures.get(sale.id);
      const rate =
        rates.find((item) => item.farmId === sale.farmId && item.product === sale.product)?.rate ??
        null;
      const valueOf = (kq: number, perKg: number | null) =>
        perKg === null ? null : Math.round((kq * perKg) / 100_000);
      // A lot sale (P:12483-12504, F2-01): a row per take at its lot's sort maya (production + lot costs), the kg outside
      // the lots at the live sort maya; any row without a maya leaves the production unknown.
      const takes = event?.lotTake ?? [];
      const lotCards = takes.length ? storageLotCards([sale.farmId]) : [];
      const lotLines = takes.map((take) => {
        const lot = lotCards.find((item) => item.id === take.lotId);
        const row = lot?.varietyRows.find((item) => item.varietyName === take.varietyName);
        const lotRate = row?.costPerKgE4 ?? null;
        return {
          kind: 'LOT' as const,
          lotDocNo: lot?.docNo ?? null,
          quantityGram: take.quantityGram,
          rateE4: lotRate,
          // At the unrounded lot maya (amount ÷ kg, P:12487), not the shown 4-decimal rate.
          amount:
            row?.amount != null && row.quantityGram > 0
              ? Math.round((take.quantityGram * row.amount) / row.quantityGram)
              : null,
        };
      });
      const restGram = gram - takes.reduce((sum, take) => sum + take.quantityGram, 0);
      // The load's season (`_sz`, P:12511, P:7265): the start year of the crop season that holds its earliest live lot's
      // date, or else its sale date; the sale's year when no season holds that date.
      const firstLot = takes
        .flatMap((take) => db.storageLots.find((lot) => lot.id === take.lotId)?.businessDate ?? [])
        .toSorted()[0];
      const seasonOn = firstLot ?? sale.businessDate;
      const productId = PRODUCTS.find(
        (item) => item.farmId === sale.farmId && !!sale.product?.startsWith(`${item.name} — `),
      )?.id;
      const cropSeason = productId
        ? db.seasons.find(
            (item) =>
              item.farmId === sale.farmId &&
              item.productId === productId &&
              item.startOn <= seasonOn &&
              (item.endOn === null || seasonOn <= item.endOn),
          )
        : undefined;
      const seasonDate = cropSeason?.startOn ?? sale.businessDate;
      const stockLines =
        takes.length === 0
          ? [
              {
                kind: 'PRODUCTION' as const,
                rateE4: rate,
                amount: valueOf(gram, rate),
                isRest: false,
              },
            ]
          : restGram > 4
            ? [
                {
                  kind: 'PRODUCTION' as const,
                  rateE4: rate,
                  amount: valueOf(restGram, rate),
                  quantityGram: restGram,
                  isRest: true,
                },
              ]
            : [];
      const productionLines = [...lotLines, ...stockLines];
      const production = productionLines.some((line) => line.amount === null)
        ? null
        : productionLines.reduce((sum, line) => sum + (line.amount ?? 0), 0);
      const expenses = (linked.get(sale.id) ?? []).toSorted((a, b) =>
        a.event.businessDate.localeCompare(b.event.businessDate),
      );
      const fullCost = (production ?? 0) + expenses.reduce((sum, line) => sum + line.amount, 0);
      const net = production === null ? null : sale.amount - fullCost;
      const live: ShipmentFigures = {
        lines: [
          ...productionLines,
          ...expenses.map((line) => ({
            kind: 'EXPENSE' as const,
            eventId: line.event.id,
            docNo: line.event.docNo,
            categoryName: categoryName(line.event.categoryId),
            partyName: partyName(line.event.partyId),
            businessDate: line.event.businessDate,
            payment: line.event.payment,
            recordAmount: line.event.amount,
            sharePercent: line.sharePercent,
            amount: line.amount,
            perKgE4: perKgE4(line.amount, gram) ?? 0,
          })),
        ],
        fullCost,
        fullPerKgE4: net === null ? null : perKgE4(fullCost, gram),
        revenuePerKgE4: perKgE4(sale.amount, gram) ?? 0,
        net,
        netPerKgE4: net === null ? null : perKgE4(net, gram),
        marginPercent:
          net !== null && sale.amount > 0 ? Math.round((net / sale.amount) * 1000) / 10 : null,
      };
      // At least one day; none or 0 is the default (P:12337).
      const reminderDays = Math.max(1, event?.shipReminderDays || SHIP_REMINDER_DAYS);
      const ageDays = Math.max(0, daysSince(sale.businessDate, today));
      return {
        id: sale.id,
        farmId: sale.farmId,
        costCategoryId:
          FINANCE_CATEGORIES.find((item) => item.id === `fc-${sale.farmId}-logistics`)?.id ?? null,
        docNo: sale.docNo ?? '',
        businessDate: sale.businessDate,
        seasonDate,
        partyName: sale.partyName,
        product: sale.product ?? '',
        quantityGram: gram,
        unitPrice: sale.unitPrice ?? 0,
        revenue: sale.amount,
        isExport: sale.isExport,
        destination: event?.dest ?? null,
        ...(closure?.figures ?? live),
        reminderDays,
        ageDays,
        isOverdue: !closure && ageDays > reminderDays,
        closed: closure ? { closedAt: closure.closedAt, closedByName: closure.closedByName } : null,
      };
    });
}

/** The weight shares of an amount over the farm's loads (P:12309); unknown or other-farm ids are left out. */
function shipmentShares(farmId: string, ids: string[], amount: number) {
  if (ids.length === 0) return [];
  const cards = shipmentCards([farmId]).filter((card) => ids.includes(card.id));
  const total = cards.reduce((sum, card) => sum + card.quantityGram, 0);
  return cards.map((card) => {
    const share = total > 0 ? card.quantityGram / total : 1 / cards.length;
    return {
      id: card.id,
      docNo: card.docNo,
      businessDate: card.businessDate,
      partyName: card.partyName,
      quantityGram: card.quantityGram,
      sharePercent: Math.round(share * 1000) / 10,
      amount: Math.round(amount * share),
      isClosed: card.closed !== null,
    };
  });
}

/**
 * The weight shares of an amount over the farm's lots (P:15652-15657), the last taking the rest like the lot card
 * (P:12124); unknown or other-farm ids are left out.
 */
function lotShares(farmId: string, ids: string[], amount: number) {
  const lots = [...new Set(ids)].flatMap(
    (id) => db.storageLots.find((lot) => lot.id === id && lot.farmId === farmId) ?? [],
  );
  const gramOf = (lot: (typeof lots)[number]) =>
    lot.lines.reduce((sum, line) => sum + line.quantityGram, 0);
  const total = lots.reduce((sum, lot) => sum + gramOf(lot), 0);
  let given = 0;
  return lots.map((lot, index) => {
    const share = total > 0 ? gramOf(lot) / total : 1 / lots.length;
    const part = index === lots.length - 1 ? amount - given : Math.round(amount * share);
    given += part;
    return {
      id: lot.id,
      docNo: lot.docNo,
      businessDate: lot.businessDate,
      product: lot.product,
      quantityGram: gramOf(lot),
      sharePercent: Math.round(share * 1000) / 10,
      amount: part,
      isClosed: lot.status === 'CLOSED',
    };
  });
}

/**
 * The card of one load in the user's farms, of the farm named when one is (another farm's answers 404); null = not a
 * load (no weight, void, other income) or out of scope.
 */
function loadOf(request: Request, id: string, farmId = askedFarmId(request)) {
  const scoped = farmsOf(request);
  const card = scoped
    ? shipmentCards(scoped.map((farm) => farm.id)).find((item) => item.id === id)
    : undefined;
  return card && (!farmId || card.farmId === farmId) ? card : null;
}

/** The backend's load refusal (`3.8.5-shipment`): 409 closed / open / void, 422 a cost not known. */
const shipmentRefusal = (status: 409 | 422, message: string) =>
  apiError(status, status === 409 ? 'STALE_UPDATE' : 'VALIDATION', message, {
    rule: '3.8.5-shipment',
  });

/**
 * A sale the reminder watches (openapi `SetShipmentReminderRequestDTO`): not an old record (RETRO) and a sale of a
 * variety (a product-name sale has no cost). The mock leaves out the backend's third case (no lot, no season harvest).
 */
const isWatched = (event: FinanceEvent) =>
  event.payment !== 'RETRO' &&
  VARIETIES.some(
    (item) => item.farmId === event.farmId && productNameOf(item.id) === event.product,
  );

/**
 * openapi `ShipmentCardResponseDTO` of a load and the pending BR-61 keys the card reads when sent: the production cost
 * is the stock and lot rows (null while one is not known), the full cost the mock's known part with the linked costs.
 */
function loadCardDto(card: ReturnType<typeof shipmentCards>[number]) {
  const event = db.financeEvents.find((item) => item.id === card.id);
  const closure = db.shipmentClosures.get(card.id);
  const production = card.lines.filter((line) => line.kind === 'PRODUCTION' || line.kind === 'LOT');
  const isKnown = card.net !== null;
  return {
    saleId: card.id,
    docNo: card.docNo,
    businessDate: card.businessDate,
    weightGram: card.quantityGram,
    revenue: card.revenue,
    productionCost: production.some((line) => line.amount === null)
      ? null
      : production.reduce((sum, line) => sum + (line.amount ?? 0), 0),
    fullCost: card.fullCost,
    net: card.net,
    marginBp: card.marginPercent === null ? null : Math.round(card.marginPercent * 100),
    costKnown: isKnown,
    closed: closure !== undefined,
    closedAt: closure?.closedAt ?? null,
    closedBy: closure?.closedById ?? null,
    reminderDays: card.reminderDays,
    ageDays: card.ageDays,
    overdue: card.isOverdue && isKnown && event !== undefined && isWatched(event),
    lines: card.lines,
    fullPerKgE4: card.fullPerKgE4,
    revenuePerKgE4: card.revenuePerKgE4,
    netPerKgE4: card.netPerKgE4,
    costCategoryId: card.costCategoryId,
    closedByName: closure?.closedByName ?? null,
  };
}

/** The lot as the mock keeps it (names, AN-111); the wire names the product and sorts by catalogue id (BW8j6). */
type LotLineData = { varietyName: string; quantityGram: number; unitPrice?: number | null };
type LotPreviewData = {
  farmId: string;
  businessDate: string;
  isPurchase: boolean;
  product: string;
  lines: LotLineData[];
  payment?: 'PAID' | 'OWED' | null | undefined;
};
type LotData = Omit<LotPreviewData, 'payment'> & {
  location: { kind: 'OWN' | 'EXTERNAL'; partyName?: string | null | undefined };
  warnDays: number;
  note?: string | null | undefined;
  overReason?: string | null | undefined;
  purchase?:
    | {
        partyId: string;
        payment: 'PAID' | 'OWED';
        dueDate?: string | null | undefined;
        assignedById: string;
        paidById?: string | null | undefined;
      }
    | null
    | undefined;
  clientUuid: string;
};
const lotLineIds = z.object({
  varietyId: z.string(),
  quantityGram: z.number().int(),
  price: z.number().int().optional(),
});
/** Pending BR-08 `POST /v1/finance/storage-lots/preview`: own harvest or a purchase, by ids. */
const lotPreviewBody = z.object({
  farmId: z.string(),
  businessDate: z.string(),
  isPurchase: z.boolean(),
  productId: z.string(),
  lines: z.array(lotLineIds),
  payment: z.enum(['PAID', 'OWED']).nullish(),
});
const lotLocationBody = z.object({
  kind: z.enum(['OWN', 'EXTERNAL']),
  partyName: z.string().nullish(),
});
/** Pending BR-59 `POST /v1/finance/storage-lots`: an own-harvest lot by ids. */
const ownLotBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  businessDate: z.string(),
  productId: z.string(),
  lines: z.array(lotLineIds),
  location: lotLocationBody,
  warnDays: z.number().int(),
  note: z.string().optional(),
  overReason: z.string().optional(),
});
/** openapi `CreateLotRequestDTO` and the pending BR-59 keys (another party's place, own warning days). */
const purchaseLotBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  businessDate: z.string(),
  productId: z.string(),
  lines: z.array(lotLineIds.required({ price: true })),
  partyId: z.string(),
  payMethod: z.enum(['CASH', 'BANK_TRANSFER', 'CREDIT']),
  dueDate: z.string().optional(),
  assignedById: z.string(),
  paidById: z.string().optional(),
  note: z.string().max(500).optional(),
  location: lotLocationBody.optional(),
  warnDays: z.number().int().optional(),
});

/** The farm catalogue's product of a lot and its sort by name (the mock lots keep names, AN-111). */
const lotProductId = (farmId: string, product: string) =>
  PRODUCTS.find((item) => item.farmId === farmId && item.name === product)?.id ?? '';
const lotVarietyId = (farmId: string, productId: string, name: string) =>
  VARIETIES.find(
    (item) => item.farmId === farmId && item.productId === productId && item.name === name,
  )?.id ?? '';
/** The names a lot keeps of the wire ids; an id the farm does not hold is '' (refused by the checks). */
function lotNames(
  farmId: string,
  productId: string,
  lines: z.infer<typeof lotLineIds>[],
): Pick<LotPreviewData, 'product' | 'lines'> {
  const product = PRODUCTS.find((item) => item.id === productId && item.farmId === farmId);
  return {
    product: product?.name ?? '',
    lines: lines.map((line) => ({
      varietyName:
        VARIETIES.find((item) => item.id === line.varietyId && item.productId === productId)
          ?.name ?? '',
      quantityGram: line.quantityGram,
      unitPrice: line.price ?? null,
    })),
  };
}

/**
 * openapi `LotResponseDTO` of a purchase lot (BW8j6, owner Q567 a) and the lot card's pending keys (BR-59: place,
 * totals, cost, age, the closing, the purchase record's state, the linked costs). A line's amount is grams at its
 * price, half up; its sold grams are the live sales' takes.
 */
function purchaseLotDto(lot: StorageLot) {
  const [card] = storageLotCards([lot.farmId], lot.id);
  if (!card) throw new Error(`mock: no card for ${lot.id}`);
  const {
    product: _product,
    varieties: _varieties,
    farmName: _farm,
    isPurchase: _buy,
    ...pending
  } = card;
  const purchase = db.financeEvents.find((item) => item.id === lot.purchaseEventId);
  const productId = lotProductId(lot.farmId, lot.product);
  const lines = lot.lines.map((line, index) => ({
    id: `${lot.id}-${String(index + 1)}`,
    varietyId: lotVarietyId(lot.farmId, productId, line.varietyName),
    quantityGram: line.quantityGram,
    price: line.unitPrice ?? 0,
    amount: Math.round((line.quantityGram * (line.unitPrice ?? 0)) / 1000),
    soldGram: card.varietyRows[index]?.soldGram ?? 0,
    remainingGram: card.varietyRows[index]?.remainingGram ?? line.quantityGram,
  }));
  return {
    ...pending,
    id: lot.id,
    farmId: lot.farmId,
    docNo: lot.docNo,
    businessDate: lot.businessDate,
    source: 'PURCHASE' as const,
    productId,
    partyId: purchase?.partyId ?? '',
    payMethod: purchase?.payment === 'OWED' ? ('CREDIT' as const) : ('CASH' as const),
    dueDate: purchase?.dueDate ?? null,
    amount: purchase?.amount ?? lines.reduce((sum, line) => sum + line.amount, 0),
    note: lot.note,
    lines,
  };
}
/** Lots older than this many days get the amber date note (P:12195). */
const LOT_OLD_DAYS = 30;
/** A typed quantity over the free remainder needs a reason this long (QS-054, P:12204). */
const LOT_OVER_REASON = 5;

/**
 * The free remainders of a farm's varieties (P:12144-12148): harvested − sold (as the product balance counts them) −
 * the open own lots. Soft (R-19): over it only asks a reason; a purchase has none (trade goods are not the harvest).
 */
function lotFreeOf(farmId: string, product: string) {
  const balance = productBalance([farmId]);
  return (varietyName: string) => {
    const row = balance.find((item) => item.varietyName === varietyName);
    const inLots = openOwnLotGram(farmId, product, varietyName);
    const harvested = row?.harvestedGram ?? 0;
    return { harvestedGram: harvested, freeGram: harvested - (row?.soldGram ?? 0) - inLots };
  };
}

function lotPreview(data: LotPreviewData) {
  const freeOf = lotFreeOf(data.farmId, data.product);
  const lines = data.lines.map((line, index) => {
    if (data.isPurchase || !line.varietyName) {
      return { index, harvestedGram: null, freeGram: null, isOver: false };
    }
    const free = freeOf(line.varietyName);
    return { index, ...free, isOver: line.quantityGram > free.freeGram };
  });
  const amount = data.isPurchase
    ? data.lines.reduce(
        (sum, line) => sum + Math.round((line.quantityGram * (line.unitPrice ?? 0)) / 1000),
        0,
      )
    : 0;
  const cash = kassaOf(data.farmId);
  return {
    totalGram: data.lines.reduce((sum, line) => sum + line.quantityGram, 0),
    isOldDate: daysSince(data.businessDate, todayIso()) > LOT_OLD_DAYS,
    lines,
    isOver: lines.some((line) => line.isOver),
    purchase: data.isPurchase
      ? {
          amount,
          cashBalance: cash,
          overdraft:
            data.payment !== 'OWED' && amount > cash
              ? { balance: cash, shortfall: amount - cash }
              : null,
        }
      : null,
  };
}

/**
 * «Lotu yarat» (P:12207-12216): the checks of both sources and the lot; a purchase writes its record too (cash or
 * nisyə, R-01, R-52), an own lot moves no money. The first write of a `clientUuid` answers a retry.
 */
function createLot(request: Request, data: LotData): Response | StorageLot {
  const retry = db.storageLots.find((lot) => lot.id === db.createdByClient.get(data.clientUuid));
  if (retry) return retry;
  if (!inUserScope(request, data.farmId)) return outOfScope();
  if (data.businessDate > todayIso()) return futureDay();
  if (!data.product.trim()) return fieldError('productId');
  const names = data.lines.map((line) => line.varietyName.trim());
  if (
    names.length === 0 ||
    names.some((name) => !name) ||
    new Set(names).size !== names.length ||
    data.lines.some((line) => line.quantityGram <= 0)
  ) {
    return fieldError('lines', 'R-40');
  }
  if (data.warnDays < 1) return fieldError('warnDays');
  if (data.location.kind === 'EXTERNAL' && (data.location.partyName?.trim().length ?? 0) < 2) {
    return fieldError('location');
  }
  const preview = lotPreview({ ...data, payment: data.purchase?.payment ?? null });
  if (preview.isOver && (data.overReason?.trim().length ?? 0) < LOT_OVER_REASON) {
    return fieldError('overReason', 'QS-054');
  }
  const purchase = data.purchase;
  if (data.isPurchase) {
    if (!purchase || data.lines.some((line) => (line.unitPrice ?? 0) <= 0)) {
      return fieldError('purchase');
    }
    const seller = db.parties.find((party) => party.id === purchase.partyId);
    if (!seller || !seller.active || seller.farmId !== data.farmId) {
      return fieldError('partyId', '3.10.5-fk');
    }
    if (!isEmployee(purchase.assignedById, [data.farmId]))
      return fieldError('assignedById', 'R-26');
    if (purchase.payment === 'OWED' && !purchase.dueDate) return fieldError('dueDate');
    if (purchase.payment === 'PAID') {
      // A purchase paid from the box is refused to a writer who does not see its money.
      if (!seesMoney(request)) return outOfScope();
      const payer = cashPersonRefusal(
        request,
        'paidById',
        purchase.paidById ?? '',
        data.farmId,
        'OUT',
        false,
      );
      if (payer) return payer;
    }
    if (isLocked(data.farmId, data.businessDate)) return locked([data.farmId], data.businessDate);
    if (preview.purchase?.overdraft) {
      return apiError(409, 'OVERDRAFT', 'Purchase is over the farm cash balance', {
        rule: 'R-01',
        details: { balance: preview.purchase.cashBalance },
      });
    }
  }
  const sequence = String(db.storageLots.length + 1).padStart(3, '0');
  const user = userFromRequest(request);
  const lot: StorageLot = {
    id: `lot-${sequence}-${String(Date.now())}`,
    docNo: `LT-${sequence}`,
    farmId: data.farmId,
    businessDate: data.businessDate,
    product: data.product.trim(),
    lines: data.lines.map((line) => ({
      varietyName: line.varietyName.trim(),
      quantityGram: line.quantityGram,
      unitPrice: data.isPurchase ? (line.unitPrice ?? null) : null,
    })),
    isPurchase: data.isPurchase,
    location:
      data.location.kind === 'EXTERNAL'
        ? { kind: 'EXTERNAL', partyName: data.location.partyName?.trim() ?? '' }
        : { kind: 'OWN' },
    warnDays: data.warnDays,
    note: data.note?.trim() || null,
    overReason: preview.isOver ? (data.overReason?.trim() ?? null) : null,
    createdByName: user?.name ?? null,
    createdAt: new Date().toISOString(),
    status: 'OPEN',
    closed: null,
    reopened: [],
    purchaseEventId: null,
  };
  if (data.isPurchase && purchase) {
    const msNo = nextFinanceDocNo('MS').slice(3);
    const record: FinanceEvent = {
      id: `ev-ms-${msNo}`,
      farmId: data.farmId,
      docNo: `MS-${msNo}`,
      kind: 'EXPENSE',
      categoryId: `fc-${data.farmId}-trade-goods`,
      partyId: purchase.partyId,
      amount: preview.purchase?.amount ?? 0,
      payment: purchase.payment,
      businessDate: data.businessDate,
      machineId: null,
      lines: null,
      note: `${lot.docNo} · ${lot.lines
        .map(
          (line) =>
            `${line.varietyName} ${formatKgPlain(line.quantityGram)} kq × ${formatMoney(line.unitPrice ?? 0)}`,
        )
        .join(' + ')}`,
      lateReason: null,
      objectGroup: null,
      product: null,
      quantityGram: null,
      dueDate: purchase.payment === 'OWED' ? (purchase.dueDate ?? null) : null,
      isExport: false,
      dest: null,
      phiReason: null,
      shipReminderDays: null,
      shipmentIds: null,
      lotIds: null,
      purchaseLotId: lot.id,
      assignedById: purchase.assignedById,
      paidById: purchase.payment === 'PAID' ? (purchase.paidById ?? null) : null,
      status: 'CONFIRMED',
      voidReason: null,
      createdAt: new Date().toISOString(),
      createdById: userFromRequest(request)?.id ?? null,
    };
    db.financeEvents = [record, ...db.financeEvents];
    lot.purchaseEventId = record.id;
  }
  db.storageLots = [lot, ...db.storageLots];
  db.createdByClient.set(data.clientUuid, lot.id);
  return lot;
}

/** Whole kilograms for a record note («300 kq»). */
const formatKgPlain = (gram: number) => String(Math.round(gram / 1000));

const shipCloseBody = z.object({ farmId: z.string() });
const shipReminderBody = shipCloseBody.extend({ days: z.number().int() });
/** `VoidFinanceRequestDTO`; the pending lot reopen sends the same (BR-59). */
const shipReopenBody = shipCloseBody.extend({ reason: z.string() });

/**
 * A debt a live payment names waits for that payment's void (BE named-debt.helper.ts); one the payments cover only
 * oldest first may go, its share becomes an advance.
 */
const paymentBlock = (id: string) => {
  const [docNo] = db.payments
    .filter((payment) => payment.status !== 'VOID' && payment.targets.includes(id))
    .map((payment) => payment.docNo)
    .toSorted();
  return docNo
    ? apiError(423, 'LOCKED', 'A payment names this debt', {
        rule: '3.9.5-named',
        details: { paymentDocNo: docNo },
      })
    : null;
};

const OPENING_REASON = 3;
// openapi `CreateOpeningBalanceRequestDTO` (note optional, not nullable, at most 2000) and `VoidFinanceRequestDTO`.
const openingBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  partyId: z.string(),
  direction: z.enum(['RECEIVABLE', 'PAYABLE']),
  amount: z.number().int().positive(),
  businessDate: z.iso.date(),
  note: z.string().max(2000).optional(),
});
const openingCancelBody = z.object({ farmId: z.string(), reason: z.string().max(200) });
/** The answer: openapi `OpeningBalanceResponseDTO` (no `createdAt`); a deleted party keeps its name (BR-80). */
const openingRow = ({ createdAt: _createdAt, ...row }: OpeningBalance) => ({
  ...row,
  partyName: partyName(row.partyId) ?? db.deletedPartyNames.get(row.partyId),
});

/**
 * The date fix limits of a record (AN-108 extension, inferred), null when it takes none: every finance record that
 * is not void, auto wage rows and sales too (`fdCanEdit` P:16090, D-19); a purchase is not a finance record
 * (P:3465-3467). `lockedThrough` is the farm lock (R-52), `latestAllowed` the earliest live outgoing payment that names
 * the record (`fdMinPay` P:16095).
 */
function dateFixOf(row: ExpenseMockRow) {
  if (row.source === 'PURCHASE' || row.state === 'VOID') return null;
  const paidOn = db.payments
    .filter(
      (payment) =>
        payment.status !== 'VOID' &&
        payment.direction === 'OUT' &&
        payment.targets.includes(row.id),
    )
    .map((payment) => payment.businessDate)
    .toSorted();
  return {
    lockedThrough: FARM_SETTINGS[row.farmId]?.lockDate ?? null,
    latestAllowed: paidOn[0] ?? null,
  };
}

/** FN-4 `GET /v1/finance/events/{id}` (S8:55) for any Məsrəf row, auto rows included; field names AN-95 (inferred). */
function detailOf(request: Request, id: string) {
  const scoped = farmsOf(request);
  if (!scoped) return outOfScope();
  const row = expenseRows(scoped.map((farm) => farm.id)).find((item) => item.id === id);
  if (!row) return apiError(404, 'NOT_FOUND', 'No such record');
  const event = db.financeEvents.find((item) => item.id === row.id);
  const purchase = db.purchases.find((item) => item.id === row.sourceId);
  const entry = db.workEntries.find((item) => item.id === row.sourceId);
  const isDebt = row.state === 'OWED' || row.state === 'PARTIAL' || row.state === 'SETTLED';
  const targeted = db.payments.filter(
    (payment) => payment.status !== 'VOID' && payment.targets.includes(row.id),
  );
  // The beh of a nisyə sale is its automatic receipt «Beh — GS-n» (R-37); the prototype reads the same note (P:12773).
  const isBeh = (payment: Payment) => /beh/i.test(payment.note ?? '');
  const paid = isDebt ? row.amount - row.remaining : row.state === 'PAID' ? row.amount : 0;
  const advancePaid = Math.min(
    paid,
    targeted.filter(isBeh).reduce((sum, payment) => sum + payment.amount, 0),
  );
  const targetedPaid = Math.min(
    paid - advancePaid,
    targeted.filter((payment) => !isBeh(payment)).reduce((sum, payment) => sum + payment.amount, 0),
  );
  const dueDate = event?.dueDate ?? purchase?.dueDate ?? null;
  const today = todayIso();
  const machine = MACHINES.find((item) => item.id === event?.machineId)?.name ?? null;
  return moneyOk(request, {
    ...bareDto(eventDto(row)),
    title:
      row.source === 'PURCHASE' && purchase
        ? (materialOf(purchase.materialId)?.name ?? '')
        : (event?.product ?? row.categoryName),
    paidVia:
      purchase && (purchase.payMethod === 'CASH' || purchase.payMethod === 'BANK_TRANSFER')
        ? purchase.payMethod
        : null,
    machineName: machine,
    // A wage record keeps the work line's note «Avto — Sİ-n …» (P:15192, P:16061).
    note: entry
      ? row.id === driverRecordId(entry)
        ? driverNote(entry)
        : wageNote(entry)
      : (event?.note ?? null),
    dueDate,
    overdueDays:
      isDebt && row.remaining > 0 && dueDate !== null && dueDate < today
        ? daysSince(dueDate, today)
        : null,
    paid,
    targetedPaid,
    advancePaid,
    generalPaid: isDebt ? paid - targetedPaid - advancePaid : 0,
    remaining: row.remaining,
    payments: targeted.map((payment) => ({
      id: payment.id,
      docNo: payment.docNo,
      businessDate: payment.businessDate,
      amount: payment.amount,
      farmName: farmName(payment.farmId),
      assignedByName: personName(payment.assignedById),
      executedByName: personName(payment.executedById),
      note: payment.note,
      isAdvance: isBeh(payment),
    })),
    // BR-98: the record takes its party once (owner Q631 a, Q639 a).
    partyFix: takesParty(event),
    // «Lotdan götürülüb» (P:12782, AN-111): the lots the sale took.
    lotTakes: (event?.lotTake ?? []).map((take) => ({
      docNo: db.storageLots.find((lot) => lot.id === take.lotId)?.docNo ?? '',
      sortName: take.varietyName,
      quantityGram: take.quantityGram,
    })),
    // A wage record is written by the user who completed the line (P:15187); the seed's lines by the Sahib, like the
    // finance seed (wage detail gate G-1).
    createdByName: entry
      ? wageRecorder(entry)
      : (USERS.find((user) => user.id === event?.createdById)?.name ?? null),
    createdAt: event?.createdAt ?? purchase?.createdAt ?? row.businessDate,
    workers: [
      ...(entry?.crew ?? []).map((line) => ({
        name: WORKER_CATEGORIES.find((item) => item.id === line.categoryId)?.name ?? '',
        headcount: line.headcount,
        rate: line.rate,
        gender: line.gender,
        monthly: false,
      })),
      // The line's monthly staff, one group «İşçi — {n} nəfər · aylıq maaşlı» (P:16076).
      ...(entry?.staffIds.length
        ? [
            {
              name: 'İşçi',
              headcount: entry.staffIds.length,
              rate: null,
              gender: null,
              monthly: true,
            },
          ]
        : []),
    ],
    workSource: entry
      ? {
          docNo: entry.docNo,
          taskName: entry.taskName,
          // The line's block «Alma bağı · 1-ci kvartal» (`w.block`, P:16078).
          parcelLabel: blockText(entry.parcelId),
        }
      : null,
    // A live sale with a weight is a load: its card is `/finance/shipments/{id}` (AN-112).
    isShipment: row.kind === 'INCOME' && row.state !== 'VOID' && (event?.quantityGram ?? 0) > 0,
    dateFix: dateFixOf(row),
  });
}

// AN-115 (inferred): the finance files of the export drawer, built from the same rows the screens read (S3 FC3).
/** `mny` with a comma (P:7850, P:14267): whole manat as is, else two decimals, no grouping: 12550 -> «125,50». */
const csvAmount = (qepik: number) =>
  qepik % 100 === 0 ? String(qepik / 100) : (qepik / 100).toFixed(2).replace('.', ',');
const CSV_KIND = { EXPENSE: 'Məsrəf', CAPEX: 'Sərmayə', INCOME: 'Gəlir' } as const;
/** The kassa operation as the app names it (the prototype writes its raw `op` code, P:14273). */
const CSV_CASH_OP: Record<CashOperation['op'], string> = {
  OPENING: 'Açılış qalığı',
  CASH_IN: 'Mədaxil (digər)',
  CASH_OUT: 'Məxaric (digər)',
  OWNER_WITHDRAWAL: 'Sahibkar çıxışı',
  TRANSFER: 'Bağlararası köçürmə',
  COUNT: 'Kassa sayımı',
};
/** A sale's payment as the Gəlir table shows it (`finance.income.pay`; the prototype writes its raw `pay`). */
const CSV_SALE_PAY = { PAID: 'ödənilib', OWED: 'nisyə', RETRO: 'köhnə qeyd' } as const;

/** What a void record was booked as: its own payment, so the column reads as the prototype's `_xSt` (P:14266). */
function voidedState(row: ExpenseMockRow): ExpenseState {
  const event = db.financeEvents.find((item) => item.id === row.id);
  if (event) return event.payment === 'OWED' ? 'OWED' : event.payment;
  const purchase = db.purchases.find((item) => item.id === row.sourceId);
  if (purchase)
    return purchase.isRetro ? 'RETRO' : purchase.payMethod === 'CREDIT' ? 'OWED' : 'PAID';
  return 'OWED';
}
/** «Ödəniş» of a Məsrəf / Sərmayə row from the FIFO allocation (`_xSt`, P:14266, AN-93). */
function csvPayState(row: ExpenseMockRow) {
  const state = row.state === 'VOID' ? voidedState(row) : row.state;
  if (state === 'RETRO') return 'köhnə qeyd';
  if (state === 'PARTIAL') return `qismən (qalıq ${csvAmount(row.remaining)})`;
  return state === 'OWED' ? 'veriləcək' : 'ödənildi';
}

/** «Qeyd» of a Məsrəf / Sərmayə row: the record's note, a purchase its «{qty unit} × {price} ₼» (P:14273-14274). */
function csvNote(row: ExpenseMockRow) {
  if (row.source === 'PURCHASE') {
    const purchase = db.purchases.find((item) => item.id === row.sourceId);
    const material = materialOf(purchase?.materialId ?? '');
    return purchase
      ? `${decimal(purchase.quantityMilli, 1000)} ${material?.unit ?? ''} × ${csvAmount(purchase.unitPrice ?? 0)} ₼`
      : '';
  }
  if (row.source === 'FIELD_WORK') {
    const entry = db.workEntries.find((item) => item.id === row.sourceId);
    if (!entry) return '';
    return row.id === driverRecordId(entry) ? driverNote(entry) : wageNote(entry);
  }
  return db.financeEvents.find((item) => item.id === row.id)?.note ?? '';
}

/**
 * BR-89 (AN-25, mocked): the finance records the header search reads (`this.finList()`, P:14340): Gəlir, Məsrəf, Sərmayə
 * and Kassa rows of the farms, void ones too, newest first. `what` (matched) is the category, or the product of a sale;
 * `categoryName` (shown, P:14340 `r.party || r.cat`) is the category, null on a product sale.
 */
export function financeSearchRows(farmIds: string[]) {
  const records = expenseRows(farmIds).map((row) => {
    const product = row.kind === 'INCOME' ? saleRow(row).product : null;
    return {
      id: row.id,
      farmId: row.farmId,
      docNo: row.docNo,
      partyName: row.partyName,
      what: product ?? row.categoryName,
      categoryName: product ? null : row.categoryName,
      entryKind: row.kind,
      amount: row.amount,
      businessDate: row.businessDate,
    };
  });
  const cash = db.cashOperations
    .filter((op) => farmIds.includes(op.farmId))
    .map((op) => ({
      id: op.id,
      farmId: op.farmId,
      docNo: op.docNo,
      partyName: op.counterparty,
      what: null,
      categoryName: null,
      entryKind: 'CASH' as const,
      amount: Math.abs(op.amount),
      businessDate: op.businessDate,
    }));
  return [...records, ...cash].toSorted(
    (a, b) =>
      b.businessDate.localeCompare(a.businessDate) ||
      (b.docNo ?? '').localeCompare(a.docNo ?? '', 'az', { numeric: true }),
  );
}

/**
 * `fin` (P:14265-14278): every finance record of the farms incl. void (Gəlir, Məsrəf, Sərmayə, Kassa, Anbar transferi),
 * every purchase «Anbar alışı · {type}», every payment receipt incl. void «Ödəniş — alınan / verilən»; newest first.
 */
export function financeCsvRows(farmIds: string[]): string[][] {
  const rows: { day: string; cells: string[] }[] = [];
  for (const row of expenseRows(farmIds)) {
    const status = row.state === 'VOID' ? 'ləğv' : 'aktiv';
    if (row.kind === 'INCOME') {
      const sale = saleRow(row);
      rows.push({
        day: row.businessDate,
        cells: [
          row.docNo ?? '',
          CSV_KIND.INCOME,
          formatDate(row.businessDate),
          row.farmName,
          sale.product ?? row.categoryName,
          row.partyName ?? '',
          csvAmount(row.amount),
          CSV_SALE_PAY[sale.payment],
          status,
          sale.note ?? '',
        ],
      });
      continue;
    }
    const purchase = row.source === 'PURCHASE';
    rows.push({
      day: row.businessDate,
      cells: [
        row.docNo ?? '',
        purchase ? `Anbar alışı · ${CSV_KIND[row.kind]}` : CSV_KIND[row.kind],
        formatDate(row.businessDate),
        row.farmName,
        purchase
          ? (materialOf(db.purchases.find((item) => item.id === row.sourceId)?.materialId ?? '')
              ?.name ?? '')
          : row.categoryName,
        row.partyName ?? '',
        csvAmount(row.amount),
        csvPayState(row),
        status,
        csvNote(row),
      ],
    });
  }
  for (const item of db.cashOperations.filter((op) => farmIds.includes(op.farmId))) {
    rows.push({
      day: item.businessDate,
      cells: [
        item.docNo,
        'Kassa',
        formatDate(item.businessDate),
        farmName(item.farmId),
        CSV_CASH_OP[item.op],
        item.counterparty ?? '',
        csvAmount(Math.abs(item.amount)),
        '—',
        item.status === 'VOID' ? 'ləğv' : 'aktiv',
        item.note ?? '',
      ],
    });
  }
  // A valued materials transfer is the sending farm's «Anbar transferi» (kind `anbar`, P:15474): no kassa move.
  for (const item of db.transfers.filter(
    (row) => farmIds.includes(row.fromFarmId) && (row.value ?? 0) > 0,
  )) {
    const material = materialOf(item.materialId);
    rows.push({
      day: item.businessDate,
      cells: [
        item.docNo,
        'Anbar transferi',
        formatDate(item.businessDate),
        farmName(item.fromFarmId),
        'Köçürmə',
        '',
        csvAmount(item.value ?? 0),
        '—',
        'aktiv',
        `${decimal(item.quantityMilli, 1000)} ${material?.unit ?? ''} ${material?.name ?? ''}`,
      ],
    });
  }
  const docOf = (id: string) => expenseRows(farmIds).find((row) => row.id === id)?.docNo ?? id;
  for (const item of db.payments.filter((payment) => farmIds.includes(payment.farmId))) {
    rows.push({
      day: item.businessDate,
      cells: [
        item.docNo,
        item.direction === 'IN' ? 'Ödəniş — alınan' : 'Ödəniş — verilən',
        formatDate(item.businessDate),
        farmName(item.farmId),
        item.targets.length > 0
          ? `qeyd ${item.targets.map(docOf).join(', ')}`
          : 'ümumi (köhnədən yeniyə)',
        payeeName(item),
        csvAmount(item.amount),
        '—',
        item.status === 'VOID' ? 'ləğv' : 'aktiv',
        item.note ?? '',
      ],
    });
  }
  return [
    [
      'Sənəd',
      'Növ',
      'Tarix',
      'Bağ',
      'Kateqoriya/Məhsul',
      'Tərəf',
      'Məbləğ (₼)',
      'Ödəniş',
      'Status',
      'Qeyd',
    ],
    // A stable sort: one day keeps the records, then purchases, then payments (P:14277).
    ...rows.toSorted((a, b) => b.day.localeCompare(a.day)).map((row) => row.cells),
  ];
}

/**
 * `maya` (P:14250): one row per kvartal · sort of the Maya table with the strings the screen shows; under «Bütün
 * bağlar» each row starts with its orchard (owner Q374 a: kvartal names repeat across orchards).
 */
export function mayaCsvRows(farmIds: string[], withFarm: boolean): string[][] {
  const head = ['Kvartal', 'Sort', 'Yığım', 'Hədəfli xərc', 'Ortaq pay', 'Cəmi', 'Maya'];
  const parcels = mayaOverview(farmIds).parcels.toSorted(
    (a, b) =>
      (withFarm ? farmName(a.farmId).localeCompare(farmName(b.farmId), 'az') : 0) ||
      a.name.localeCompare(b.name, 'az', { numeric: true }),
  );
  const body = parcels.flatMap((parcel) =>
    parcel.varieties.map((row) => [
      ...(withFarm ? [farmName(parcel.farmId)] : []),
      parcel.name,
      row.name,
      formatKg(row.harvestGram),
      formatManat(row.direct),
      formatManat(row.share),
      row.deferred > 0
        ? `${formatManat(row.total)} · −${formatManat(row.deferred)} növbəti sezona`
        : formatManat(row.total),
      row.costPerKgE4 === null ? '— yığım yoxdur' : formatPerKg(row.costPerKgE4),
    ]),
  );
  return [[...(withFarm ? ['Bağ'] : []), ...head], ...body];
}

const CSV_SPLIT: Record<string, string> = {
  TARGETED: 'hədəfli',
  SHARED: 'ortaq — çəki payı',
  FARM: 'ümumi bağ — çəki payı',
} satisfies Record<MayaSplitType, string>;

/**
 * `mayaiz` (P:14251): every split line of Xərc-izahat, not the screen filter; the share with a decimal comma, the
 * record total as the screen; under «Bütün bağlar» each row starts with its orchard (owner Q374 a).
 */
export function mayaExplainCsvRows(farmIds: string[], withFarm: boolean): string[][] {
  const head = [
    'Tarix',
    'Sənəd',
    'Kvartal',
    'Sort',
    'Tip',
    'Təsvir',
    'Tərəf',
    'Verən/Ödəyən',
    'Pay (₼)',
    'Qeydin cəmi',
  ];
  const records = mayaRecords(mayaFiltered(farmIds, new URLSearchParams()));
  const body = records.flatMap((record) =>
    record.lines.map((line) => [
      ...(withFarm ? [farmName(line.farmId)] : []),
      formatDate(record.businessDate),
      record.docNo,
      line.parcelName,
      line.varietyName,
      // `tipFull` (P:12549): the tip and its percent, unless targeted or the whole record.
      line.type !== 'TARGETED' && line.sharePercent < 99.95
        ? `${CSV_SPLIT[line.type] ?? ''} ${String(line.sharePercent).replace('.', ',')}%`
        : (CSV_SPLIT[line.type] ?? ''),
      record.description,
      record.partyName ?? '—',
      record.assignedByName || record.paidByName
        ? [
            `verən: ${record.assignedByName ?? '—'}`,
            record.paidByName ? `ödəyən: ${record.paidByName}` : null,
          ]
            .filter(Boolean)
            .join(' · ')
        : '',
      decimal(line.amount, 100),
      formatMoney(record.fullAmount),
    ]),
  );
  return [[...(withFarm ? ['Bağ'] : []), ...head], ...body];
}

export const financeHandlers = [
  // openapi `GET /v1/finance/opening-balances`: one farm's records, void ones too, newest first, paged.
  http.get(`${v1}/finance/opening-balances`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmId = askedFarmId(request) ?? '';
    if (!inUserScope(request, farmId)) return outOfScope();
    const params = new URL(request.url).searchParams;
    const rows = db.openingBalances
      .filter(
        (row) =>
          row.farmId === farmId &&
          (!params.has('partyId') || row.partyId === params.get('partyId')) &&
          (!params.has('status') || row.status === params.get('status')),
      )
      .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
    return paged(
      rows.map((row) => masked(request, openingRow(row))),
      request,
    );
  }),

  // openapi `POST /v1/finance/opening-balances` (BE opening-balance.service.ts:45-107).
  http.post(`${v1}/finance/opening-balances`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = openingBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { data } = body;
    const retry = db.openingBalances.find(
      (row) => row.id === db.createdByClient.get(data.clientUuid),
    );
    if (retry) return moneyOk(request, openingRow(retry), 201);
    if (!inUserScope(request, data.farmId)) return outOfScope();
    if (data.businessDate > todayIso()) return fieldError('businessDate', '3.0.9-3');
    // A live, active party of the farm, of any type (openapi `partyId`).
    const party = db.parties.find(
      (item) => item.id === data.partyId && item.farmId === data.farmId && item.active,
    );
    if (!party) return fieldError('partyId', '3.10.5-fk');
    if (isLocked(data.farmId, data.businessDate)) return locked([data.farmId], data.businessDate);
    const twin = db.openingBalances.find(
      (row) =>
        row.status === 'CONFIRMED' &&
        row.farmId === data.farmId &&
        row.partyId === data.partyId &&
        row.direction === data.direction,
    );
    if (twin) {
      return apiError(422, 'VALIDATION', 'The party already has a live opening balance', {
        rule: '3.9.5-opening-balance',
        details: { field: 'direction', openingId: twin.id },
      });
    }
    const row: OpeningBalance = {
      id: `ob-${String(db.openingBalances.length + 1)}`,
      farmId: data.farmId,
      partyId: data.partyId,
      direction: data.direction,
      amount: data.amount,
      businessDate: data.businessDate,
      note: data.note?.trim() || null,
      status: 'CONFIRMED',
      voidReason: null,
      createdAt: new Date().toISOString(),
    };
    db.openingBalances = [...db.openingBalances, row];
    db.createdByClient.set(data.clientUuid, row.id);
    return moneyOk(request, openingRow(row), 201);
  }),

  // openapi `POST /v1/finance/opening-balances/{id}/cancel` (BE opening-balance.service.ts:117-148): the row's farm
  // (another farm 404), the lock (423), void already 409, a deleted party 422 `3.8.5-party`.
  http.post(`${v1}/finance/opening-balances/:id/cancel`, async ({ request, params: path }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    // Maliyyə «Silə bilər» (owner Q580 a; BG1b G-31).
    const off = deleteRefusal(request, 'finance.DELETE');
    if (off) return off;
    const body = openingCancelBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const reason = body.data.reason.trim();
    if (reason.length < OPENING_REASON) return fieldError('reason');
    const row = db.openingBalances.find(
      (item) => item.id === path.id && item.farmId === body.data.farmId,
    );
    if (!row || !inUserScope(request, row.farmId)) return apiError(404, 'NOT_FOUND', 'No opening');
    if (isLocked(row.farmId, row.businessDate)) return locked([row.farmId], row.businessDate);
    if (row.status === 'VOID') return apiError(409, 'STALE_UPDATE', 'Already void');
    if (!db.parties.some((party) => party.id === row.partyId)) {
      return apiError(422, 'VALIDATION', 'The party is deleted', {
        rule: '3.8.5-party',
        details: { field: 'partyId' },
      });
    }
    const voided: OpeningBalance = { ...row, status: 'VOID', voidReason: reason };
    db.openingBalances = db.openingBalances.map((item) => (item.id === row.id ? voided : item));
    return moneyOk(request, openingRow(voided));
  }),

  http.get(`${v1}/finance/events/:id`, async ({ request, params: path }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    return detailOf(request, String(path.id));
  }),
  // AN-108 extension (inferred): the record date fix. Old and new date under R-52 (423), not after the earliest
  // outgoing payment that names the record (422 rule `date-after-payment`, `fdMinPay` P:16095); amount, party and category
  // stay. The backend writes the audit row «Maliyyə · tarix dəyişdi · {doc}: {old} → {new}» (P:16102); the mock has no
  // audit store.
  http.patch(`${v1}/finance/events/:id/business-date`, async ({ request, params: path }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const row = expenseRows(scoped.map((farm) => farm.id)).find((item) => item.id === path.id);
    if (!row) return apiError(404, 'NOT_FOUND', 'No such record');
    const body = businessDateBody.safeParse(await request.json());
    if (!body.success)
      return fieldError(
        body.error.issues[0]?.path[0] === 'lateReason' ? 'lateReason' : 'businessDate',
      );
    // A record of another farm than the one named is not found (FF-g-6).
    if (body.data.farmId !== undefined && body.data.farmId !== row.farmId) {
      return apiError(404, 'NOT_FOUND', 'No such record');
    }
    const limits = dateFixOf(row);
    if (!limits) {
      return apiError(422, 'VALIDATION', 'This record takes no date fix', { rule: 'no-date-fix' });
    }
    const { businessDate } = body.data;
    // A paid record's day moves the kassa: not by a caller without the money.
    if (row.state === 'PAID' && !seesMoney(request)) return outOfScope();
    if (businessDate === row.businessDate) return detailOf(request, row.id);
    if (isLocked(row.farmId, row.businessDate)) return locked([row.farmId], row.businessDate);
    if (isLocked(row.farmId, businessDate)) return locked([row.farmId], businessDate);
    if (limits.latestAllowed !== null && businessDate > limits.latestAllowed) {
      return apiError(422, 'VALIDATION', 'The new date is after a payment of the record', {
        rule: 'date-after-payment',
        details: { field: 'businessDate', paymentDate: limits.latestAllowed },
      });
    }
    // R-07f: the old or the new day is in a closed season, and the record is in its cost price.
    const dated = db.financeEvents.find((item) => item.id === row.id);
    const parts = dated?.lines?.map(({ parcelId, objectGroup, amount }) => ({
      parcelId,
      objectGroup,
      amount,
    }));
    if (
      row.kind === 'EXPENSE' &&
      !dated?.shipmentIds &&
      !dated?.lotIds &&
      !body.data.lateReason &&
      [row.businessDate, businessDate].some((day) => lateSeasons(row.farmId, day, parts).length > 0)
    )
      return fieldError('lateReason', 'R-07f');
    if (row.source === 'FIELD_WORK') db.wageDates.set(row.id, businessDate);
    else {
      db.financeEvents = db.financeEvents.map((item) =>
        item.id === row.id ? { ...item, businessDate } : item,
      );
    }
    return detailOf(request, row.id);
  }),
  // BR-98 (owner Q631 a, Q639 a): the party of a credit record written without one, once. The record's farm (404 for
  // another), its stamp (409), the rule (422 `party-fix`), its date under R-52 (423), a live, active customer or
  // supplier of the farm (422 3.10.5-fk on `partyId`). A settlement write: an archived farm takes it (decision 6a).
  http.patch(`${v1}/finance/events/:id/party`, async ({ request, params: path }) => {
    const body = partyFixBody.safeParse(await request.json());
    const denied = await guard(request, WRITERS, {
      module: 'finance',
      ...(body.data ? { farmId: body.data.farmId } : {}),
    });
    if (denied) return denied;
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const event = db.financeEvents.find((item) => item.id === path.id);
    if (!event || event.farmId !== body.data.farmId || !inUserScope(request, event.farmId)) {
      return apiError(404, 'NOT_FOUND', 'No such record');
    }
    if ((event.updatedAt ?? event.createdAt) !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'The record was changed by someone else');
    }
    if (!takesParty(event)) {
      return apiError(422, 'VALIDATION', 'This record takes no party', { rule: 'party-fix' });
    }
    if (isLocked(event.farmId, event.businessDate))
      return locked([event.farmId], event.businessDate);
    const party = db.parties.find(
      (item) =>
        item.id === body.data.partyId &&
        item.farmId === event.farmId &&
        item.active &&
        (item.type === 'SUPPLIER' || item.type === 'CUSTOMER'),
    );
    if (!party) return fieldError('partyId', '3.10.5-fk');
    const updatedAt = new Date(
      Math.max(Date.now(), Date.parse(event.updatedAt ?? event.createdAt) + 1),
    ).toISOString();
    db.financeEvents = db.financeEvents.map((item) =>
      item.id === event.id ? { ...item, partyId: party.id, updatedAt } : item,
    );
    return detailOf(request, event.id);
  }),
  // AN-96 (inferred path): the line Σ, the kassa and overdraft, the late-season gate and the line row checks.
  http.post(`${v1}/finance/events/preview`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = expensePreviewBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId, businessDate, payment, amount, lines } = body.data;
    if (!inUserScope(request, farmId)) return outOfScope();
    if (payment === 'PAID' && !seesMoney(request)) return outOfScope();
    const total = lines?.length ? lineTotal(lines) : (amount ?? 0);
    return moneyOk(request, {
      total,
      cashBalance: kassaOf(farmId),
      overdraft: payment === 'PAID' ? cashGate(farmId, total, businessDate) : null,
      // A load or lot cost does not enter the cost price, so no season is late for it (P:15659).
      lateSeasons:
        body.data.shipmentIds?.length || body.data.lotIds?.length
          ? []
          : lateSeasons(farmId, businessDate, lines),
      lineErrors: (lines ?? []).flatMap((line, index) => lineError(line, index, farmId) ?? []),
      shipments: shipmentShares(farmId, body.data.shipmentIds ?? [], total),
      lots: lotShares(farmId, body.data.lotIds ?? [], total),
    });
  }),

  // FN-4 (PFn:78): a farm-level or split expense, or a Sərmayə; a paid one leaves the kassa.
  http.post(`${v1}/finance/events`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = expenseBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const retry = db.financeEvents.find(
      (item) => item.id === db.createdByClient.get(body.data.clientUuid),
    );
    if (retry) return moneyOk(request, bareDto(recordDto(retry)), 201);
    // A split may leave `amount` out: the server sums its lines (owner Q561 re-decided b, pending BR-79); both given
    // must match (R-05, `expenseViolation`).
    const amount = body.data.amount ?? (body.data.lines?.length ? lineTotal(body.data.lines) : 0);
    const data = { ...body.data, amount };
    const violation = expenseViolation(request, data);
    if (violation) return violation;
    // `MS-` and `SR-` numbers run on from the seed and the wage docs (one series per kind, crew-pay gate R2-4).
    const series = data.kind === 'CAPEX' ? 'SR' : 'MS';
    const sequence = nextFinanceDocNo(series).slice(3);
    const record: FinanceEvent = {
      id: `ev-${series.toLowerCase()}-${sequence}`,
      farmId: data.farmId,
      docNo: `${series}-${sequence}`,
      kind: data.kind,
      categoryId: data.categoryId,
      partyId: data.partyId ?? null,
      amount: data.amount,
      payment: data.payment,
      businessDate: data.businessDate,
      machineId: data.machineId ?? null,
      lines: data.lines?.length
        ? data.lines.map((line) => ({
            parcelId: line.objectGroup ? null : (line.parcelId ?? null),
            objectGroup: line.objectGroup ?? null,
            varietyId: line.varietyId ?? null,
            rowRanges: rangesText(line.rowRanges ?? null),
            amount: line.amount,
          }))
        : null,
      note: data.note?.trim() || null,
      lateReason: data.lateReason?.trim() || null,
      objectGroup: data.objectGroup ?? null,
      isExport: false,
      dest: null,
      phiReason: null,
      shipReminderDays: null,
      shipmentIds: data.shipmentIds?.length ? data.shipmentIds : null,
      lotIds: data.lotIds?.length ? data.lotIds : null,
      purchaseLotId: null,
      product: null,
      quantityGram: null,
      dueDate: null,
      assignedById: data.assignedById ?? null,
      paidById: data.paidById ?? null,
      status: 'CONFIRMED',
      voidReason: null,
      createdAt: new Date().toISOString(),
      createdById: userFromRequest(request)?.id ?? null,
    };
    db.financeEvents = [record, ...db.financeEvents];
    db.createdByClient.set(data.clientUuid, record.id);
    return moneyOk(request, bareDto(recordDto(record)), 201);
  }),

  // AM2 (audit M-18, AN-379; NOT IN BACKEND YET, BR-150): a cash sale void's cash check, as the cancel answers it.
  http.get(`${v1}/finance/events/:id/void-check`, async ({ request, params: path }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const off = deleteRefusal(request, 'finance.DELETE');
    if (off) return off;
    const event = db.financeEvents.find((item) => item.id === path.id);
    if (
      !event ||
      event.farmId !== params(request).get('farmId') ||
      !inUserScope(request, event.farmId)
    ) {
      return apiError(404, 'NOT_FOUND', 'No such record');
    }
    return ok({ block: event.status === 'VOID' ? null : eventShortfall(event) });
  }),
  // FN-5 `POST /v1/finance/events/{id}/cancel` (S8:57): typed-in and salary events; auto rows 422 (void the source).
  // Order 409 → 423 → 422 (S8:199). openapi `VoidFinanceRequestDTO {farmId, reason}`: the record's own farm (D-j2).
  http.post(`${v1}/finance/events/:id/cancel`, async ({ request, params: path }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    // Maliyyə «Silə bilər» (owner Q580 a; BG1b G-31).
    const off = deleteRefusal(request, 'finance.DELETE');
    if (off) return off;
    const body = voidBody.safeParse(await request.json());
    if (!body.success)
      return fieldError(body.error.issues[0]?.path[0] === 'farmId' ? 'farmId' : 'reason');
    const event = db.financeEvents.find((item) => item.id === path.id);
    if (!event || event.farmId !== body.data.farmId || !inUserScope(request, event.farmId)) {
      return apiError(404, 'NOT_FOUND', 'No such record');
    }
    if (body.data.reason.trim().length < 3) return fieldError('reason');
    if (event.status === 'VOID') return apiError(409, 'STALE_UPDATE', 'Already void');
    // A bought lot's expense goes with its lot (`/finance/lots/{id}/cancel`).
    if (event.purchaseLotId || event.id.startsWith('ev-fuel-'))
      return apiError(422, 'VALIDATION', 'Void the source', { rule: '3.8.5-source' });
    // Money that came in is taken back out of the kassa: not by a caller without the money.
    if (event.kind === 'INCOME' && event.payment === 'PAID' && !seesMoney(request))
      return outOfScope();
    // OQ2 §49 Y9: a closed shipment's sale is voided only after the Sahib reopens it (BEf:fin-event.service.ts:246).
    if (event.kind === 'INCOME' && db.shipmentClosures.has(event.id)) {
      return apiError(409, 'STALE_UPDATE', 'The shipment is closed', { rule: '3.8.5-shipment' });
    }
    // A closed lot it sold from or is a cost of, and a closed load it is a cost of: reopened first.
    const closedLot = db.storageLots.find(
      (lot) =>
        lot.status === 'CLOSED' &&
        (event.lotIds?.includes(lot.id) || event.lotTake?.some((take) => take.lotId === lot.id)),
    );
    if (closedLot) {
      return apiError(409, 'STALE_UPDATE', 'The lot is closed', {
        rule: 'lot-closed',
        details: { lotId: closedLot.id, docNo: closedLot.docNo },
      });
    }
    const closedLoad = event.shipmentIds?.find((id) => db.shipmentClosures.has(id));
    if (closedLoad) {
      return apiError(409, 'STALE_UPDATE', 'The load is closed', {
        rule: 'ship-closed',
        details: {
          saleId: closedLoad,
          docNo: db.financeEvents.find((item) => item.id === closedLoad)?.docNo ?? '',
        },
      });
    }
    // Taking back cash income must not push a day of the kassa below zero (C14, P:16078; Z-06).
    const short = eventShortfall(event);
    if (short) return shortfallError(short);
    const named = paymentBlock(event.id);
    if (named) return named;
    if (isLocked(event.farmId, event.businessDate))
      return locked([event.farmId], event.businessDate);
    // Owner Q628 a: a sale and its tara are one document (BR-53): the void takes its TA- moves back in the same write,
    // refused when that would leave a place below zero (the tara «mənfi yazı BLOK», 3.07-materials.md:248), e.g. the
    // customer already gave the boxes back.
    const kept = db.taraMoves.filter((move) => move.saleId !== event.id);
    if (kept.length < db.taraMoves.length) {
      const calc = taraCalc(kept, db.taraTypes);
      const short = db.taraMoves
        .filter((move) => move.saleId === event.id)
        .find((move) =>
          [move.from, move.to].some((place) => place && calc.balanceOf(place, move.typeId) < 0),
        );
      if (short) {
        const place = [short.from, short.to].find(
          (item) => item && calc.balanceOf(item, short.typeId) < 0,
        );
        return apiError(409, 'STOCK_INSUFFICIENT', 'The sale tara has moved since', {
          rule: '3.7.5-tara-stock',
          details: {
            field: 'taraLines',
            typeId: short.typeId,
            partyId: event.partyId,
            shortMilli: place ? -calc.balanceOf(place, short.typeId) : 0,
          },
        });
      }
      recountAfter(
        db.taraMoves,
        db.taraMoves.filter((move) => move.saleId === event.id),
      );
    }
    db.taraMoves = kept;
    db.financeEvents = db.financeEvents.map((item) =>
      item.id === event.id
        ? { ...item, status: 'VOID' as const, voidReason: body.data.reason.trim() }
        : item,
    );
    return moneyOk(
      request,
      bareDto(recordDto(db.financeEvents.find((item) => item.id === event.id) ?? event)),
    );
  }),
  // MS §4.1 `POST /v1/purchases/{id}/void` (PMt:41), offered from the Məsrəf rows (Q45 a); mocked here for its
  // finance guard. Sahib and Menecer (materials write). openapi `VoidPurchaseRequestDTO {farmId, reason}` (D-j2).
  http.post(`${v1}/purchases/:id/void`, async ({ request, params: path }) => {
    const denied = await guard(request, ['OWNER', 'MANAGER']);
    if (denied) return denied;
    // Materiallar «Silə bilər» (owner Q580 a; BG1b G-31).
    const off = deleteRefusal(request, 'materials.DELETE');
    if (off) return off;
    const body = voidBody.safeParse(await request.json());
    if (!body.success)
      return fieldError(body.error.issues[0]?.path[0] === 'farmId' ? 'farmId' : 'reason');
    const purchase = db.purchases.find((item) => item.id === path.id);
    if (
      !purchase ||
      purchase.farmId !== body.data.farmId ||
      !inUserScope(request, purchase.farmId)
    ) {
      return apiError(404, 'NOT_FOUND', 'No such purchase');
    }
    if (body.data.reason.trim().length < 3) return fieldError('reason');
    if (purchase.status === 'VOID') return apiError(409, 'STALE_UPDATE', 'Already void');
    // R-13: a batch with movements besides its receipt (field work, disposal, stocktake) cannot go back.
    const batch = db.stockBatches.find((item) => item.id === purchase.batchId);
    if (batch && batch.inStockMilli !== purchase.quantityMilli) {
      return apiError(423, 'LOCKED', 'Batch has movements', { rule: 'R-13' });
    }
    const named = paymentBlock(purchase.id);
    if (named) return named;
    if (isLocked(purchase.farmId, purchase.businessDate))
      return locked([purchase.farmId], purchase.businessDate);
    // The batch the purchase received leaves the stock with it (PMt:41).
    db.stockBatches = db.stockBatches.filter((batch) => batch.id !== purchase.batchId);
    const { isRetro, advance, ...voided } = {
      ...purchase,
      status: 'VOID' as const,
      voidReason: body.data.reason.trim(),
      voidedAt: new Date().toISOString(),
    };
    db.purchases = db.purchases.map((item) =>
      item.id === purchase.id ? { ...voided, isRetro, ...(advance ? { advance } : {}) } : item,
    );
    // openapi `PurchaseResponseDTO` (as the materials mock's `purchaseView`, BW8h2).
    return ok({
      ...voided,
      updatedAt: voided.voidedAt,
      retro: isRetro,
      paidByUser: false,
      advance: advance ?? null,
    });
  }),

  // openapi `GET /v1/finance/events` (FN-4, BW8j3): a page of `FinEventResponseDTO` with the auto rows, the declared
  // filters `kind, payment, status, categoryId, from, to` (a comma `categoryId` under «Bütün bağlar», owner Q559
  // re-decided b) and the pending `group`, `state`, `q`, the sales' `channel`, `sort`, `order` (Q558 b, Q559 b, BR-63).
  http.get(`${v1}/finance/events`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const query = params(request);
    const group = query.get('group') ?? 'ALL';
    const kind = query.get('kind') ?? 'EXPENSE';
    const farmIds = scoped.map((farm) => farm.id);
    if (kind === 'INCOME') {
      const all = incomeRows(farmIds);
      const found = all.filter(saleMatch(query));
      const sort = SALE_SORT[query.get('sort') ?? ''];
      const sign = query.get('order') === 'asc' ? 1 : -1;
      const sorted = sort
        ? found.toSorted((a, b) => {
            const [left, right] = [sort(a), sort(b)];
            return (left < right ? -1 : left > right ? 1 : 0) * sign;
          })
        : found.toSorted(newestFirst);
      return recordPage(sorted, request, {
        matchedTotal: sorted.length,
        scopeTotal: all.length,
        groupTotal: all
          .filter((row) => row.state !== 'VOID')
          .reduce((sum, row) => sum + row.amount, 0),
      });
    }
    const rows = expenseRows(farmIds).filter((row) => row.kind === kind);
    const matched = rows.filter(expenseMatch(query));
    const shown =
      group === 'PAYABLE'
        ? matched.filter(isPayable).toSorted((a, b) => a.businessDate.localeCompare(b.businessDate))
        : matched.filter((row) => group !== 'REST' || !isPayable(row)).toSorted(newestFirst);
    return recordPage(shown, request, {
      matchedTotal: matched.length,
      scopeTotal: rows.length,
      // «Ödəniləsilər»: what is left on the shown rows; the list card: every live row of the farms (P:9030-9033).
      groupTotal:
        group === 'PAYABLE'
          ? shown.reduce((sum, row) => sum + row.remaining, 0)
          : rows.filter((row) => row.state !== 'VOID').reduce((sum, row) => sum + row.amount, 0),
    });
  }),
  // «Xidmət / Digər gəlir» (owner Q560 a, pending BR-65, AN-97): income without a product, one page.
  http.get(`${v1}/finance/other-income`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const rows = otherIncomeOf(scoped.map((farm) => farm.id)).toSorted(newestFirst);
    return HttpResponse.json({
      data: masked(request, rows.map(eventDto)),
      meta: {
        page: 1,
        limit: Math.max(1, rows.length),
        total: rows.length,
        totalCapped: false,
        sum: masked(request, {
          groupTotal: rows.reduce((sum, row) => sum + row.amount, 0),
          matchedTotal: rows.length,
          scopeTotal: rows.length,
        }),
      },
    });
  }),
  // AN-96 (inferred path): what F1 shows live.
  http.post(`${v1}/finance/sales/preview`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = incomePreviewBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    if (!inUserScope(request, body.data.farmId)) return outOfScope();
    if (body.data.businessDate > todayIso()) return futureDay();
    // A lot-only sort comes by its catalogue id like the sale (BW8j6); the mock's lot block reads it by name.
    const lotVariety = lotOnlyVariety(body.data.farmId, body.data.varietyId);
    const { varietyId: _varietyId, ...rest } = body.data;
    return moneyOk(request, incomePreview(lotVariety ? { ...rest, lotVariety } : body.data));
  }),
  // SL-3 (S8:205, PSl:29): openapi `CreateSaleRequestDTO` + the pending beh, reminder and tara lines (BW8j4); answers
  // `FinEventResponseDTO`.
  http.post(`${v1}/finance/sales`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = saleBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    return recordIncome(request, saleData(body.data), true);
  }),
  // AN-97 (inferred path): income without a product.
  http.post(`${v1}/finance/other-income`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = incomeBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    if (body.data.taraMove === undefined || db.createdByClient.has(body.data.clientUuid)) {
      return recordIncome(request, body.data, false);
    }
    // The receipt and the income are one write: both checks first, then both records (P:15713-15725).
    const move = taraMoveBody.safeParse(body.data.taraMove);
    if (!move.success || move.data.kind !== 'qaldi') {
      return apiError(422, 'VALIDATION', 'Invalid tara receipt');
    }
    const refusal = taraMoveRefusal(request, move.data);
    if (refusal) return refusal;
    const answer = recordIncome(request, body.data, false);
    if (answer.status === 201) writeTaraMove(request, move.data);
    return answer;
  }),
  // openapi `GET /v1/finance/maya` (BW8j5): one season's figures; the plantings sort table reads it too.
  http.get(`${v1}/finance/maya`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const season = seasonOfRead(request);
    if (!season) return apiError(404, 'NOT_FOUND', 'Season not found');
    const query = params(request);
    const maya = seasonMaya(season, query.get('parcelId'), query.get('varietyId'));
    return ok(seesMoney(request) ? maya : withoutMayaMoney(maya));
  }),
  // openapi `MayaOverviewResponseDTO` (BR-64): the overview the season blocks cannot give.
  http.get(`${v1}/finance/maya/overview`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const farmIds = scoped.map((farm) => farm.id);
    const { fruits, parcels, attention, unpriced, unallocated } = mayaOverview(
      farmIds,
      mayaViews(farmIds, new URL(request.url).searchParams),
    );
    return moneyOk(request, {
      fruits: fruits.map(({ key, salePrice, marginE4, varieties }) => ({
        key,
        salePrice,
        marginE4,
        varieties: varieties.map((row) => ({
          id: row.id,
          salePrice: row.salePrice,
          marginE4: row.marginE4,
        })),
      })),
      fruitsMore: false,
      parcels: parcels.map((row) => ({
        parcelId: row.parcelId,
        name: row.name,
        harvestGram: row.harvestGram,
        cost: row.cost,
        costMinE4: row.costMinE4,
        costMaxE4: row.costMaxE4,
        unassignedHarvestGram: row.unassignedHarvestGram,
      })),
      parcelsMore: false,
      attention,
      unpriced,
      unallocated,
    });
  }),
  // openapi `ForecastPreviewResponseDTO` (AN-125): the figures of unsaved tons and price.
  http.post(`${v1}/finance/maya/forecast/preview`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const body = forecastBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { parcelId, expectedGram, price } = body.data;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const row = mayaOverview(scoped.map((farm) => farm.id)).parcels.find(
      (item) => item.parcelId === parcelId,
    );
    if (!row) return apiError(404, 'NOT_FOUND', 'No such kvartal');
    return moneyOk(request, forecastFigures(row.cost, row.harvestGram, expectedGram ?? 0, price));
  }),
  // openapi `GET /v1/finance/maya/forecast` (BW8j5).
  http.get(`${v1}/finance/maya/forecast`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const season = seasonOfRead(request);
    if (!season) return apiError(404, 'NOT_FOUND', 'Season not found');
    return moneyOk(request, seasonForecast(season));
  }),
  // openapi `PUT /v1/finance/maya/forecast` (BW8j5): an omitted figure keeps the stored one; null tons clear both.
  http.put(`${v1}/finance/maya/forecast`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = forecastPut.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId, seasonId, parcelId, expectedGram, expectedPrice } = body.data;
    if (!inUserScope(request, farmId)) return outOfScope();
    const season = db.seasons.find((item) => item.id === seasonId && item.farmId === farmId);
    const parcel = db.parcels.find((item) => item.id === parcelId && item.farmId === farmId);
    if (!season || !parcel) return apiError(404, 'NOT_FOUND', 'No such season or kvartal');
    if (season.status !== 'OPEN' || parcel.productId !== season.productId) {
      return apiError(422, 'VALIDATION', 'Not a kvartal of this open season', {
        rule: '3.8.5-forecast',
      });
    }
    const stored = db.mayaForecasts.get(parcelId);
    const gram = expectedGram === undefined ? (stored?.expectedGram ?? null) : expectedGram;
    const price =
      gram === null ? null : expectedPrice === undefined ? (stored?.price ?? null) : expectedPrice;
    if (gram) db.mayaForecasts.set(parcelId, { expectedGram: gram, price });
    else db.mayaForecasts.delete(parcelId);
    return moneyOk(request, {
      seasonId,
      parcelId,
      expectedGram: gram || null,
      expectedPrice: gram ? price : null,
    });
  }),
  // openapi `GET /v1/finance/maya/explain` (BW8j5) with the type / search / category filters.
  http.get(`${v1}/finance/maya/explain`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const season = seasonOfRead(request);
    if (!season) return apiError(404, 'NOT_FOUND', 'Season not found');
    return shortSearch(request) ?? seasonShares(request, season);
  }),
  // openapi `GET /v1/finance/maya/categories` (BW8j5), «PUL HARA GEDİB».
  http.get(`${v1}/finance/maya/categories`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const season = seasonOfRead(request);
    if (!season) return apiError(404, 'NOT_FOUND', 'Season not found');
    return shortSearch(request) ?? moneyOk(request, seasonCategories(season, params(request)));
  }),
  // W4b `GET /v1/finance/income-summary` (S8:208) as «Satış xülasəsi» reads it; totals, cards and the warning AN-100.
  http.get(`${v1}/finance/income-summary`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    // openapi with `seasonId` (BW8j5); without it the farm totals across seasons (pending BR-64, AN-100).
    if (params(request).has('seasonId')) {
      const season = seasonOfRead(request);
      return season
        ? moneyOk(request, seasonIncome(season))
        : apiError(404, 'NOT_FOUND', 'Season not found');
    }
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const farmIds = scoped.map((farm) => farm.id);
    const sales = salesOf(farmIds).filter((row) => row.state !== 'VOID');
    const salesTotal = sales.reduce((sum, row) => sum + row.amount, 0);
    const quantityGram = sales.reduce((sum, row) => sum + (row.quantityGram ?? 0), 0);
    const balance = productBalance(farmIds);
    const harvestedGram = balance.reduce((sum, row) => sum + row.harvestedGram, 0);
    const soldGram = balance.reduce((sum, row) => sum + row.soldGram, 0);
    // The live maya per orchard × fruit (owner Q54 a 2026-11-08, Q71 a 2026-11-09; Decisions.md:32 «bağ×meyvə çəkili
    // orta»; the prototype blends every fruit, P:12700-12705): the Maya tab's orchard × fruit rows, each on its own sold
    // weight (a sale belongs to its fruit by the product name «Alma — Gala»). The sales of a
    // fruit with no harvest fact have no maya: out of the maya of sold and the margin, named apart (owner Q70 a).
    const overview = mayaOverview(farmIds);
    const fruitRows = overview.fruits
      .filter((fruit) => fruit.harvestGram > 0)
      .flatMap((fruit) => {
        const farmId = fruit.key.split('|')[0];
        // A sale belongs to its fruit («Alma — Gala» is apple even if Gala has no harvest; gate round 2 R2-1); a sale
        // written as a bare variety name falls back to the fruit's harvested varieties.
        const names = fruit.varieties.map((variety) => variety.name);
        const sold = sales.filter(
          (row) =>
            row.farmId === farmId &&
            (row.product?.split(' — ')[0] === fruit.productName ||
              names.some((name) => row.product === name)),
        );
        const soldGram = sold.reduce((sum, row) => sum + (row.quantityGram ?? 0), 0);
        if (soldGram === 0) return [];
        return [
          {
            farmName: farmIds.length > 1 ? fruit.farmName : null,
            productName: fruit.productName,
            costPerKgE4: perKgE4(fruit.cost, fruit.harvestGram) ?? 0,
            quantityGram: soldGram,
          },
        ];
      })
      .toSorted(
        (a, b) =>
          (a.farmName ?? '').localeCompare(b.farmName ?? '', 'az') ||
          a.productName.localeCompare(b.productName, 'az'),
      );
    // Owner Q616 b / BR-179 (DOC2-2026-12.md:1891-1895): the head's cost of sold and margin are the sums of the season
    // read's own variety rows (`seasonIncome`, the variety table) over the scope's open seasons, with its season window
    // and variety match (AGV OC2-4). A sold variety with null `costOfSold` (no harvest), a bare variety name or a sale
    // outside the open season is in no costed row: named in `uncosted` by its variety (owner Q70 a, AGV OC2-3).
    const costedIds = new Set<string>();
    let cost: number | null = null;
    let costedAmount = 0;
    for (const season of db.seasons) {
      if (season.status !== 'OPEN' || !farmIds.includes(season.farmId)) continue;
      const seasonSold = seasonSales(season);
      for (const row of seasonIncome(season).varieties) {
        if (row.costOfSold === null || row.soldGram === 0) continue;
        const name = VARIETIES.find((item) => item.id === row.varietyId)?.name;
        for (const sale of seasonSold)
          if (sale.product?.split(' \u2014 ')[1] === name) costedIds.add(sale.id);
        cost = (cost ?? 0) + row.costOfSold;
        costedAmount += row.revenue;
      }
    }
    const rest = sales.filter((row) => !costedIds.has(row.id));
    const uncosted = rest.length
      ? {
          // «Bütün bağlar» names the orchard too, as the clauses (owner Q71 a); a bare name is its own variety.
          products: [
            ...new Set(
              rest.map((row) => {
                const [fruit = '', variety] = (row.product ?? '').split(' — ');
                const name = variety ?? fruit;
                return farmIds.length > 1 ? `${farmName(row.farmId)} · ${name}` : name;
              }),
            ),
          ].toSorted((a, b) => a.localeCompare(b, 'az')),
          quantityGram: rest.reduce((sum, row) => sum + (row.quantityGram ?? 0), 0),
          amount: rest.reduce((sum, row) => sum + row.amount, 0),
        }
      : null;
    const local = sales.filter((row) => !row.isExport);
    const exported = sales.filter((row) => row.isExport);
    return moneyOk(request, {
      salesTotal,
      quantityGram,
      averagePrice: quantityGram > 0 ? Math.round((salesTotal * 1000) / quantityGram) : null,
      cost,
      margin: cost === null ? null : costedAmount - cost,
      costPerKgE4: fruitRows.length === 1 ? (fruitRows[0]?.costPerKgE4 ?? null) : null,
      costPerKgByFruit: fruitRows.map((row) => ({
        farmName: row.farmName,
        productName: row.productName,
        costPerKgE4: row.costPerKgE4,
        quantityGram: row.quantityGram,
      })),
      uncosted,
      channels: [
        ...(local.length ? [channelCard('LOCAL', local, salesTotal)] : []),
        ...(exported.length ? [channelCard('EXPORT', exported, salesTotal)] : []),
      ].toSorted((a, b) => b.amount - a.amount),
      denominator: denominatorOf(harvestedGram, soldGram),
      // «Ziyan — bu il» (P:13620-13621): this year's Ziyan rows, info only (out of profit).
      writeOffs: (() => {
        const year = todayIso().slice(0, 4);
        const rows = writeOffRows(farmIds).filter((row) => row.businessDate.startsWith(year));
        return rows.length === 0
          ? null
          : { amount: rows.reduce((sum, row) => sum + (row.value ?? 0), 0), count: rows.length };
      })(),
    });
  }),
  // openapi `GET /v1/finance/product-balance` (BW8j5): one season, by variety id.
  http.get(`${v1}/finance/product-balance`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const season = seasonOfRead(request);
    if (!season) return apiError(404, 'NOT_FOUND', 'Season not found');
    return ok({
      season: mayaSeasonDto(season),
      varieties: seasonProductBalance(season).map((row) => ({
        varietyId: row.varietyId,
        harvestGram: row.harvestedGram,
        soldGram: row.soldGram,
        balanceGram: row.remainingGram,
      })),
    });
  }),
  // AN-94, AN-113 (inferred path): the Sərmayə cards and the category filter of its rows (P:10792).
  http.get(`${v1}/finance/capex-summary`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const rows = expenseRows(scoped.map((farm) => farm.id)).filter((row) => row.kind === 'CAPEX');
    const total = rows
      .filter((row) => row.state !== 'VOID')
      .reduce((sum, row) => sum + row.amount, 0);
    const initialCapital = scoped.reduce(
      (sum, farm) => sum + (db.initialCapital.get(farm.id) ?? 0),
      0,
    );
    return moneyOk(request, {
      total,
      initialCapital,
      grandTotal: total + initialCapital,
      categoriesMore: false,
      categories: [...new Set(rows.map((row) => row.categoryName))]
        .toSorted((a, b) => a.localeCompare(b, 'az'))
        .map((name) => ({
          name,
          nameEn: null,
          ids: [
            ...new Set(
              rows.filter((row) => row.categoryName === name).map((row) => row.categoryId),
            ),
          ].join(','),
        })),
    });
  }),
  // AN-94 (inferred path): «Ümumi məsrəf» of a calendar year or of every year, and the years with records.
  http.get(`${v1}/finance/summary`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    if (!seesMoney(request)) return outOfScope();
    const year = params(request).get('year') ?? 'all';
    const live = expenseRows(scoped.map((farm) => farm.id)).filter(
      (row) => row.kind === 'EXPENSE' && row.state !== 'VOID',
    );
    const current = todayIso().slice(0, 4);
    return ok({
      total: live
        .filter((row) => year === 'all' || row.businessDate.startsWith(year))
        .reduce((sum, row) => sum + row.amount, 0),
      years: [...new Set([current, ...live.map((row) => row.businessDate.slice(0, 4))])].toSorted(
        (a, b) => b.localeCompare(a),
      ),
    });
  }),
  // openapi `GET /v1/finance/salaries?farmId&month` (BW8j7): the month's payroll page, `SalaryListItemResponseDTO`, the
  // counts in `meta.sum`; SALARIES READ: Sahib and Mühasib (BE rbac-matrix).
  // `farmId=all` serves every held farm (pending BR-05, owner Q446 a).
  http.get(`${v1}/finance/salaries`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const scoped = heldFarmsOf(request);
    if (!scoped) return outOfScope();
    const query = params(request);
    const month = query.get('month') ?? '';
    if (!MONTH_PATTERN.test(month)) return fieldError('month');
    const farmIds = scoped.map((farm) => farm.id);
    const rows = salaryRows(farmIds, month);
    const sheet = attendanceReport(farmIds, month, db.workEntries, db.attendanceDays, false).staff;
    const calculated = rows.filter((row) => row.record).length;
    const pageNumber = Math.max(1, Number(query.get('page') ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.get('limit') ?? 20)));
    const start = (pageNumber - 1) * limit;
    return HttpResponse.json({
      data: masked(
        request,
        rows.slice(start, start + limit).map((row) => salaryRowDto(row, sheet)),
      ),
      meta: {
        page: pageNumber,
        limit,
        total: rows.length,
        totalCapped: false,
        sum: { calculatedCount: calculated, pendingCount: rows.length - calculated },
      },
    });
  }),
  // AN-126 (pending, BR-08): the figures of F10.
  http.post(`${v1}/finance/salaries/preview`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const scoped = heldFarmsOf(request);
    if (!scoped) return outOfScope();
    if (!seesMoney(request)) return outOfScope();
    const body = salaryPreviewBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId } = body.data;
    if (farmId !== undefined && !scoped.some((farm) => farm.id === farmId)) return outOfScope();
    return ok(salaryPreview(farmId ? [farmId] : scoped.map((farm) => farm.id), body.data));
  }),
  // openapi `POST /v1/finance/salaries/calculate` (BW8j7, BE salary.service.ts book): one `MW-` per row on the month's
  // last day (today for the month under way, with `earlyReason`); `paidNow` leaves today as a payment naming it. The
  // backend's order: the reasons, the period lock, the persons (R-26, R-53), the rows (card amount unless a note,
  // `paidNow` ≤ what is owed after an advance), the stamp (409 DUPLICATE), the cash (409 OVERDRAFT). R-07f
  // (`lateReason` for a closed season) is not modelled.
  http.post(`${v1}/finance/salaries/calculate`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = salaryBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { data } = body;
    // 3.0.5: the same key answers what it booked.
    const stored = db.createdByClient.get(data.clientUuid);
    if (stored?.startsWith('{')) return moneyOk(request, JSON.parse(stored) as SalaryBooking, 201);
    if (!inUserScope(request, data.farmId)) return outOfScope();
    const sees = seesMoney(request);
    // Money out of the box is not a blind writer's (BE salary.service.ts:192).
    if (!sees && data.rows.some((row) => (row.paidNow ?? 0) > 0)) return outOfScope();
    const today = todayIso();
    if (data.month >= today.slice(0, 7) && data.earlyReason === undefined) {
      return apiError(422, 'VALIDATION', 'The month is not over: say why it is booked now', {
        rule: '3.8.5-salary',
        details: { field: 'earlyReason', today },
      });
    }
    const [year = 0, monthNumber = 0] = data.month.split('-').map(Number);
    const lastDay = new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10);
    const businessDate = lastDay <= today ? lastDay : today;
    const paying = data.rows.some((row) => (row.paidNow ?? 0) > 0);
    // R-52: the salaries' day, and today when part is paid now.
    for (const date of paying ? [businessDate, today] : [businessDate]) {
      if (isLocked(data.farmId, date)) return locked([data.farmId], date);
    }
    // R-26: who ordered names every record that is not an old one; who paid, money that leaves, and only then.
    const ordering = data.rows.some((row) => row.retro !== true);
    for (const [field, needed] of [
      ['assignedById', ordering],
      ['paidById', paying],
    ] as const) {
      if ((data[field] !== undefined) !== needed) return fieldError(field, 'R-26');
    }
    if (data.assignedById !== undefined && !isEmployee(data.assignedById, [data.farmId])) {
      return fieldError('assignedById', 'R-26');
    }
    if (paying) {
      const refused = cashPersonRefusal(
        request,
        'paidById',
        data.paidById ?? '',
        data.farmId,
        'OUT',
        false,
      );
      if (refused) return refused;
    }
    const staff = salaryRows([data.farmId], data.month);
    const planned = [];
    for (const [index, row] of data.rows.entries()) {
      const field = (key: string) => `rows[${String(index)}].${key}`;
      const listed = staff.find((item) => item.employeeId === row.employeeId);
      const person = EMPLOYEES.find((item) => item.id === row.employeeId);
      if (!listed || !person || person.salary === null) {
        return apiError(422, 'VALIDATION', 'Not a monthly employee of the month', {
          rule: '3.8.5-payroll',
          details: { field: field('employeeId') },
        });
      }
      const amount = row.amount ?? person.salary;
      if (amount > 100_000_000) {
        return apiError(422, 'VALIDATION', 'More than a monthly salary may be', {
          rule: '3.8.5-salary',
          details: { field: field('amount'), max: 100_000_000 },
        });
      }
      // A blind writer says why of any amount typed: the refusal would tell the hidden salary (BE salary.service.ts:276).
      const isTyped = sees ? amount !== person.salary : row.amount !== undefined;
      if (isTyped && (row.note ?? '').length < 3) {
        return apiError(422, 'VALIDATION', 'An amount other than the card salary says why', {
          rule: '3.8.5-salary',
          details: { field: field('note'), ...(sees ? { salary: person.salary } : {}) },
        });
      }
      if (row.retro === true && row.paidNow !== undefined) {
        return apiError(422, 'VALIDATION', 'An old record moves no cash', {
          rule: '3.8.5-salary',
          details: { field: field('paidNow') },
        });
      }
      const paidNow = row.paidNow ?? 0;
      const payable = Math.max(0, Math.min(amount, listed.owed + amount));
      if (paidNow > payable) {
        return apiError(422, 'VALIDATION', 'More than the farm owes the employee', {
          rule: '3.8.5-salary',
          details: { field: field('paidNow'), payable },
        });
      }
      planned.push({ row, person, listed, amount, paidNow });
    }
    const stamped = planned.filter((item) => item.listed.record);
    if (stamped.length > 0) {
      return apiError(409, 'DUPLICATE', 'The month is already booked for these employees', {
        details: {
          month: data.month,
          employeeIds: stamped.map((item) => item.row.employeeId),
          docNos: stamped.map((item) => item.listed.record?.docNo),
        },
      });
    }
    const paid = planned.reduce((sum, item) => sum + item.paidNow, 0);
    const balance = kassaOf(data.farmId);
    if (paid > balance) {
      return apiError(409, 'OVERDRAFT', 'Over the farm cash balance', {
        rule: 'R-01',
        details: { balance, farmId: data.farmId },
      });
    }
    // One transaction: a refused payment leaves no salary behind.
    const before = { events: db.financeEvents, payments: db.payments };
    const rows: SalaryBooking['rows'] = [];
    for (const { row, person, amount, paidNow } of planned) {
      ensureEmployeeParty(person);
      const sequence = String(
        db.financeEvents.filter((item) => item.docNo.startsWith('MW-')).length + 1,
      ).padStart(3, '0');
      const retro = row.retro === true;
      const record: FinanceEvent = {
        id: `ev-mw-${sequence}`,
        farmId: person.farmId,
        docNo: `MW-${sequence}`,
        kind: 'EXPENSE',
        categoryId: `fc-${person.farmId}-labour`,
        partyId: person.id,
        amount,
        payment: 'OWED',
        businessDate,
        machineId: null,
        lines: null,
        // The mock keys the month on the note; the row's own note is kept as the record's reason.
        note: `${data.month} aylıq maaşı`,
        lateReason: row.note ?? null,
        objectGroup: null,
        isExport: false,
        dest: null,
        phiReason: null,
        shipReminderDays: null,
        shipmentIds: null,
        lotIds: null,
        purchaseLotId: null,
        product: null,
        quantityGram: null,
        dueDate: null,
        assignedById: retro ? null : (data.assignedById ?? null),
        paidById: null,
        status: 'CONFIRMED',
        voidReason: null,
        createdAt: new Date().toISOString(),
        createdById: userFromRequest(request)?.id ?? null,
      };
      db.financeEvents = [record, ...db.financeEvents];
      let payment: Payment | undefined;
      if (paidNow > 0) {
        const key = `${data.clientUuid}-${row.employeeId}`;
        const answer = recordPayment(
          request,
          { id: person.id, kind: 'PARTY', farmId: person.farmId },
          {
            farmId: person.farmId,
            direction: 'OUT',
            amount: paidNow,
            businessDate: today,
            targets: [record.id],
            paidById: data.paidById ?? '',
            assignedById: data.assignedById ?? '',
            note: `${data.month} maaşı`,
            clientUuid: key,
          },
        );
        if (answer.status >= 400) {
          db.financeEvents = before.events;
          db.payments = before.payments;
          return answer;
        }
        payment = db.payments.find((item) => item.id === db.createdByClient.get(key));
      }
      rows.push({
        employeeId: row.employeeId,
        eventId: record.id,
        docNo: record.docNo,
        amount,
        retro,
        paidNow,
        paymentId: payment?.id ?? null,
        paymentDocNo: payment?.docNo ?? null,
      });
    }
    const booking: SalaryBooking = { month: data.month, businessDate, rows };
    db.createdByClient.set(data.clientUuid, JSON.stringify(booking));
    return ok(booking, 201);
  }),
  // openapi `GET /v1/accounts/cash` (no query): `CashBalanceResponseDTO` of every farm the user covers.
  http.get(`${v1}/accounts/cash`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = heldFarmsOf(request) ?? [];
    return moneyOk(
      request,
      scoped.map((farm) => ({
        farmId: farm.id,
        balance: kassaOf(farm.id),
        lastCount: lastCount(farm.id),
      })),
    );
  }),

  // openapi `GET /v1/dashboard/summary` (DASHBOARD READ: every finance reader, BE rbac-matrix.ts): the cash boxes
  // summed is the kassa tab's «Ümumi kassa qalığı» (owner Q550 a). Receivable / payable as the DTO defines them: the
  // parties of `/balances` and the employees of `/balances/employees` summed by sign, the wages of `/balances/wages`,
  // the nisyə of `/balances/nisye` inside the parties (BW8j2). Income, expense and capex are the mock's simple sums.
  http.get(`${v1}/dashboard/summary`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const farmIds = scoped.map((farm) => farm.id);
    const cashByFarm = farmIds.map((farmId) => ({ farmId, balance: kassaOf(farmId) }));
    const cash = cashByFarm.reduce((sum, farm) => sum + farm.balance, 0);
    const parties = partyBalanceRows(farmIds);
    const staff = employeeBalanceRows(farmIds);
    const total = (amounts: number[]) => amounts.reduce((sum, item) => sum + item, 0);
    // The mock's sign: + they owe the farm, − the farm owes.
    const receivable = {
      parties: total(parties.filter((row) => row.amount > 0).map((row) => row.amount)),
      ofWhichNisye: total(
        parties
          .filter((row) => row.partyType === 'CUSTOMER' && row.amount > 0)
          .flatMap((row) => row.items)
          .filter((item) => (item.kind === 'SALE' || item.kind === 'OPENING') && item.remaining > 0)
          .map((item) => item.remaining),
      ),
      employeeAdvances: total(staff.filter((row) => row.amount > 0).map((row) => row.amount)),
    };
    const payable = {
      parties: -total(parties.filter((row) => row.amount < 0).map((row) => row.amount)),
      employees: -total(staff.filter((row) => row.amount < 0).map((row) => row.amount)),
      wages: -total(
        wageRows(farmIds, todayIso())
          .flatMap((row) => row.items)
          .filter((item) => item.kind === 'WAGE' && item.remaining < 0)
          .map((item) => item.remaining),
      ),
      // Q674 b (BR-157): the open party-less credit debt, as Kassa «Verəcək — kənar» counts it (Q648 b).
      noParty: total(farmIds.map(noPartyOwed)),
    };
    const owed = receivable.parties + receivable.employeeAdvances;
    const owing = payable.parties + payable.employees + payable.wages + payable.noParty;
    const year = Number(todayIso().slice(0, 4));
    const confirmed = db.financeEvents.filter(
      (item) => item.status !== 'VOID' && farmIds.includes(item.farmId),
    );
    const sumOf = (kind: string, inYear: boolean) =>
      confirmed
        .filter(
          (item) => item.kind === kind && (!inYear || item.businessDate.startsWith(String(year))),
        )
        .reduce((sum, item) => sum + item.amount, 0);
    const income = sumOf('INCOME', true);
    const expense = sumOf('EXPENSE', true);
    return ok({
      cash,
      cashByFarm,
      receivable: { total: owed, ...receivable },
      payable: { total: owing, ...payable },
      expected: cash + owed - owing,
      year,
      income,
      expense,
      profit: income - expense,
      capexAllYears: sumOf('CAPEX', false),
    });
  }),

  // AN-105 (inferred path): the ÖD strip sum, the cashbook's filters, live receipts only (P:9360).
  http.get(`${v1}/accounts/cashbook/summary`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const query = params(request);
    const kind = query.get('kind');
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const rows = cashbookFiltered(
      scoped.map((farm) => farm.id),
      kind,
      query.get('q') ?? '',
    ).filter((item) => item.status !== 'VOID' && item.source === 'PAYMENT');
    return ok({
      amount: rows.reduce((sum, item) => sum + (item.amount ?? 0), 0),
      count: rows.length,
    });
  }),

  // openapi: `farmId`, `page`, `limit`, `from`, `to`, `q` (2 .. 100 letters); `kind` is pending (Q551 b, BR-63). The
  // rows are `CashbookLineResponseDTO` + the pending extras; `farmId` on each row is the BR-05 extra of `farmId=all`.
  http.get(`${v1}/accounts/cashbook`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const query = params(request);
    const kind = query.get('kind');
    if (kind && !cashbookKindSchema.safeParse(kind).success) {
      return apiError(422, 'VALIDATION', 'Unknown kind');
    }
    const q = query.get('q');
    if (q !== null && (q.length < 2 || q.length > 100)) return fieldError('q');
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const rows = cashbookFiltered(
      scoped.map((farm) => farm.id),
      kind,
      q ?? '',
    ).map(({ createdAt: _createdAt, ...item }) => item);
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
  http.get(`${v1}/balances/summary`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    if (!seesMoney(request)) return outOfScope();
    const rows = balanceRows(scoped.map((farm) => farm.id));
    const receivables = rows.filter((item) => item.amount > 0);
    const payables = rows.filter((item) => item.amount < 0);
    const duePay = dueRows(rows, -1);
    const dueCollect = dueRows(rows, 1);
    const interFarm = interFarmOf(scoped.map((farm) => farm.id));
    const sumOf = (pairs: { amount: number }[]) =>
      pairs.reduce((sum, pair) => sum + pair.amount, 0);
    // OD-g-6 = Q648 b: the open party-less credit debts (BR-98) count in «Verəcək — kənar» and come apart for the line,
    // per orchard with one (Q684 b, BR-158).
    const noPartyByFarm = scoped
      .map((farm) => ({
        farmId: farm.id,
        amount: noPartyOwed(farm.id),
        lastDate: noPartyLastDate(farm.id),
      }))
      .filter((item) => item.amount > 0);
    const noParty = sumOf(noPartyByFarm);
    return ok({
      today: {
        payable: duePay.reduce((sum, row) => sum + row.amount, 0),
        receivable: dueCollect.reduce((sum, row) => sum + row.amount, 0),
        payableCount: duePay.length,
        receivableCount: dueCollect.length,
      },
      receivableExternal: receivables.reduce((sum, item) => sum + item.amount, 0),
      payableExternal: noParty - payables.reduce((sum, item) => sum + item.amount, 0),
      payableNoParty: noParty,
      payableNoPartyLastDate:
        noPartyByFarm
          .flatMap((item) => item.lastDate ?? [])
          .toSorted()
          .at(-1) ?? null,
      payableNoPartyByFarm: noPartyByFarm,
      receivableInterFarm: sumOf(interFarm.receivable),
      payableInterFarm: sumOf(interFarm.payable),
      receivableAging: AGE_BUCKETS.map((bucket) => ({
        bucket,
        amount: receivables
          .filter((item) => item.ageBucket === bucket)
          .reduce((sum, item) => sum + item.amount, 0),
      })),
    });
  }),

  // openapi `GET /v1/balances?farmId&side` (BW8j2): `PartyBalanceListItemResponseDTO` pages by name, the registry parties
  // only, `balance` positive = the farm owes; `aging` on what a party owes. Pending extras (shown when present):
  // `farmId` (BR-05), `lastMovementDate`, `openCount` (AN-104), and the days late of a payable (BR-62).
  http.get(`${v1}/balances`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const query = params(request);
    const side = query.get('side');
    // The side is the sign of a balance a blind reader does not see (BE balance.service.ts:100).
    const sees = seesMoney(request);
    if (side !== null && !sees) return fieldError('side', '3.9.5-side');
    const today = todayIso();
    const rows = partyBalanceRows(scoped.map((farm) => farm.id))
      .filter((item) =>
        side === 'PAYABLE' ? item.amount < 0 : side === 'RECEIVABLE' ? item.amount > 0 : true,
      )
      .toSorted((a, b) => a.partyName.localeCompare(b.partyName, 'az'))
      .map((item) => {
        const sign = Math.sign(item.amount);
        const open = item.items.filter((entry) => entry.remaining * sign > 0);
        return {
          partyId: item.partyId,
          name: item.partyName,
          type: item.partyType,
          balance: -item.amount,
          aging: item.amount > 0 ? agingOf(open, today) : null,
          ...(sees && {
            overdueDays: item.overdueDays,
            dueToday: open.some((entry) => entry.dueDate === today),
          }),
          farmId: item.farmId,
          lastMovementDate: item.lastMovementDate,
          openCount: open.filter((entry) => entry.kind !== 'OPENING' && entry.kind !== 'ADVANCE')
            .length,
        };
      });
    return pageOfRows(masked(request, rows) as unknown[], query);
  }),

  // openapi `GET /v1/balances/employees` (BW8j2): monthly employees with a non-zero balance, positive = salary owed,
  // negative = an advance they hold (owner §34 Q6 a). `farmId` is the BR-05 extra.
  http.get(`${v1}/balances/employees`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    if (!seesMoney(request)) return outOfScope();
    const farmIds = scoped.map((farm) => farm.id);
    const rows = employeeBalanceRows(farmIds).map(({ person, amount }) => ({
      employeeId: person.id,
      name: person.name,
      surname: person.surname ?? null,
      active: person.active,
      balance: -amount,
      farmId: person.farmId,
    }));
    return pageOfRows(rows, params(request));
  }),

  // openapi `GET /v1/balances/employees/{employeeId}`: its owed salaries with what payments cover.
  http.get(`${v1}/balances/employees/:employeeId`, async ({ request, params: path }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    if (!seesMoney(request)) return outOfScope();
    const farmId = askedFarmId(request);
    const person = EMPLOYEES.find((item) => item.id === path.employeeId && item.farmId === farmId);
    if (!person || !farmId || !inUserScope(request, farmId)) {
      return apiError(404, 'NOT_FOUND', 'No such employee');
    }
    const found = balanceRows([farmId]).find((item) => item.partyId === person.id);
    return ok({
      employeeId: person.id,
      farmId,
      name: person.name,
      surname: person.surname ?? null,
      active: person.active,
      balance: -(found?.amount ?? 0),
      salaries: (found?.items ?? [])
        .filter((item) => item.kind === 'EVENT' && item.amount < 0)
        .map((item) => ({
          id: item.id,
          docNo: item.docNo ?? '',
          businessDate: item.businessDate,
          salaryMonth: null,
          amount: -item.amount,
          covered: item.remaining - item.amount,
          open: -item.remaining,
        })),
      salariesMore: false,
    });
  }),

  // openapi `GET /v1/balances/wages` (BW8j2): every open wage event oldest first, `WageDebtResponseDTO` + the pending
  // `categoryId`, `description` (BR-78): what `POST /v1/payments/wages` names.
  http.get(`${v1}/balances/wages`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    if (!seesMoney(request)) return outOfScope();
    const today = todayIso();
    const categoryId = params(request).get('categoryId');
    const rows = wageRows(
      scoped.map((farm) => farm.id),
      today,
    )
      .filter((crew) => (categoryId ?? crew.partyId) === crew.partyId)
      .flatMap((crew) =>
        crew.items
          .filter((item) => item.kind === 'WAGE' && item.remaining < 0)
          .map((item) => {
            const dueOn = item.dueDate ?? item.businessDate;
            return {
              eventId: item.id,
              docNo: item.docNo ?? '',
              businessDate: item.businessDate,
              amount: -item.amount,
              open: -item.remaining,
              dueOn,
              overdueDays: dueOn <= today ? daysSince(dueOn, today) : null,
              categoryId: crew.partyId,
              description: item.description,
            };
          }),
      )
      .toSorted((a, b) => a.businessDate.localeCompare(b.businessDate));
    return pageOfRows(rows, params(request));
  }),

  // openapi `GET /v1/balances/wages/categories` (BR-78): the crews' open wages per day-labour category, `balance`
  // positive = the farm owes, with the schedule's next pay day (AN-103).
  http.get(`${v1}/balances/wages/categories`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    if (!seesMoney(request)) return outOfScope();
    return ok(
      wageRows(
        scoped.map((farm) => farm.id),
        todayIso(),
      ).map((crew) => ({
        categoryId: crew.partyId,
        name: crew.partyName,
        balance: -crew.amount,
        overdueDays: crew.overdueDays,
        lastMovementDate: crew.lastMovementDate,
        // openapi `WageCategoryScheduleDTO`: none on its own days (BE crew-balance.service.ts:66).
        schedule: WORKER_CATEGORIES.find((item) => item.id === crew.partyId)?.schedule
          ? null
          : crew.schedule,
        payPeriod: crew.payPeriod,
        openCount: crew.items.filter((item) => item.kind === 'WAGE' && item.remaining < 0).length,
        farmId: crew.farmId,
      })),
    );
  }),

  // openapi `GET /v1/balances/nisye` (BW8j2): the credits still owed to the farm, record by record, oldest first.
  http.get(`${v1}/balances/nisye`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    if (!seesMoney(request)) return outOfScope();
    return pageOfRows(nisyeRows(scoped.map((farm) => farm.id)), params(request));
  }),

  // openapi `GET /v1/finance/payroll-today` (T-8.3d, BW8j2): the crews' wages due by today, one group a farm and
  // schedule, and the monthly employees' salaries due; `farmId` a farm or `all`.
  http.get(`${v1}/finance/payroll-today`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    if (!seesMoney(request)) return outOfScope();
    const farmIds = scoped.map((farm) => farm.id);
    const today = todayIso();
    const groups = new Map<
      string,
      { farmId: string; categoryId: string | null; due: { open: number; dueOn: string }[] }
    >();
    for (const crew of wageRows(farmIds, today)) {
      const category = WORKER_CATEGORIES.find((item) => item.id === crew.partyId);
      // A category's own schedule, or its own period (Q707 a), makes its own group.
      const categoryId = category?.schedule || category?.payPeriod ? crew.partyId : null;
      const key = `${crew.farmId}|${categoryId ?? ''}`;
      const group = groups.get(key) ?? { farmId: crew.farmId, categoryId, due: [] };
      group.due.push(...wageDue(crew, today));
      if (group.due.length > 0) groups.set(key, group);
    }
    const wages = [...groups.values()]
      .map((group) => {
        const oldestDueOn = group.due.map((item) => item.dueOn).toSorted()[0] ?? today;
        const category = WORKER_CATEGORIES.find((item) => item.id === group.categoryId);
        return {
          farmId: group.farmId,
          scheduleCategoryId: group.categoryId,
          schedule: category
            ? apiPayScheduleOf(category)
            : {
                period: settingOf(group.farmId, 'payPeriod'),
                weekday: settingOf(group.farmId, 'payDay'),
              },
          count: group.due.length,
          open: group.due.reduce((sum, item) => sum + item.open, 0),
          oldestDueOn,
          overdueDays: daysSince(oldestDueOn, today),
          today: group.due.some((item) => item.dueOn === today),
        };
      })
      .toSorted((a, b) => b.open - a.open);
    const employees = employeeBalanceRows(farmIds)
      .filter(({ amount }) => amount < 0)
      .flatMap(({ person, amount, items }) => {
        const due = items.filter(
          (item) =>
            item.kind === 'EVENT' &&
            item.remaining < 0 &&
            (item.dueDate ?? item.businessDate) <= today,
        );
        if (due.length === 0) return [];
        const oldestDueOn =
          due.map((item) => item.dueDate ?? item.businessDate).toSorted()[0] ?? today;
        // NOT IN BACKEND YET (AN-377, BR-148; P:9257): the salary months due, oldest first, and the other records.
        const months = due
          .flatMap((item) => {
            const event = db.financeEvents.find((entry) => entry.id === item.id);
            return event && isSalaryOf(event, person.id) && event.note
              ? [event.note.slice(0, 7)]
              : [];
          })
          .toSorted();
        return [
          {
            farmId: person.farmId,
            employeeId: person.id,
            name: person.name,
            surname: person.surname ?? null,
            open: Math.min(-due.reduce((sum, item) => sum + item.remaining, 0), -amount),
            oldestDueOn,
            overdueDays: daysSince(oldestDueOn, today),
            months,
            otherCount: due.length - months.length,
          },
        ];
      })
      .toSorted((a, b) => b.open - a.open);
    return ok({
      wages,
      wagesMore: false,
      employees,
      employeesMore: false,
      totals: {
        wagesOpen: wages.reduce((sum, item) => sum + item.open, 0),
        wageCount: wages.reduce((sum, item) => sum + item.count, 0),
        employeesOpen: employees.reduce((sum, item) => sum + item.open, 0),
        employeeCount: employees.length,
      },
    });
  }),

  // openapi `GET /v1/balances/today` (owner Q596 b, BR-62): the registry parties' debts due today or earlier, one row per
  // party and farm (the crews and employees are `/finance/payroll-today`'s).
  http.get(`${v1}/balances/today`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    if (!seesMoney(request)) return outOfScope();
    return ok({
      payables: dueRows(partyBalanceRows(scoped.map((farm) => farm.id)), -1).map((row) => ({
        partyId: row.partyId,
        partyName: row.partyName,
        partyType: row.partyType,
        farmId: row.farmId,
        amount: row.amount,
        overdueDays: row.overdueDays,
        openCount: row.openCount,
        partyTotal: row.partyTotal,
      })),
      more: false,
    });
  }),

  // openapi `GET /v1/finance/salaries/pending` (BW8j2 «Bu gün»): the months whose salaries are not booked, by farm;
  // SALARIES READ, Sahib and Mühasib (BE rbac-matrix, BW8j7 J7-15).
  http.get(`${v1}/finance/salaries/pending`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const rows = salaryGroups(scoped.map((farm) => farm.id)).map((group) => ({
      farmId: group.farmId,
      month: group.month,
      employeeCount: group.count,
      amount: group.amount,
      dueOn: group.dueDate,
      overdueDays: group.overdueDays,
    }));
    return pageOfRows(masked(request, rows) as unknown[], params(request));
  }),

  // openapi `GET /v1/balances/{partyId}?farmId` (BW8j2): `PartyBalanceDetailResponseDTO`, the debts on each side with
  // what is covered, the opening first. Pending extras (AN-104, AN-147): the records' words and weight, the last
  // movement, sales total, payments in and the advance block of a non-customer holding our advance. A crew's detail by
  // its day-labour category (type WORKER: its wage records, the advance we paid) is the pending extension of BR-78.
  http.get(`${v1}/balances/:partyId`, async ({ request, params: path }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmId = askedFarmId(request);
    const party = db.parties.find((item) => item.id === path.partyId && item.farmId === farmId);
    const crew = party
      ? undefined
      : WORKER_CATEGORIES.find((item) => item.id === path.partyId && item.farmId === farmId);
    if ((!party && !crew) || !farmId || !inUserScope(request, farmId)) {
      return apiError(404, 'NOT_FOUND', 'No such party');
    }
    const today = todayIso();
    const found = (party ? partyBalanceRows([farmId]) : wageRows([farmId], today)).find(
      (item) => item.partyId === path.partyId,
    );
    const items = (found?.items ?? []).filter((item) => item.kind !== 'ADVANCE');
    const byAge = (list: typeof items) =>
      list.toSorted(
        (a, b) =>
          Number(b.kind === 'OPENING') - Number(a.kind === 'OPENING') ||
          a.businessDate.localeCompare(b.businessDate),
      );
    const cover = (item: (typeof items)[number]) => ({
      kind: item.kind === 'OPENING' ? ('OPENING' as const) : ('EVENT' as const),
      id: item.id,
      docNo: item.docNo,
      businessDate: item.businessDate,
      amount: Math.abs(item.amount),
      covered: Math.abs(item.amount) - Math.abs(item.remaining),
      open: Math.abs(item.remaining),
      dueDate: item.dueDate,
      description: item.description,
      descriptionEn: null,
      quantityGram: item.quantityGram,
    });
    return moneyOk(request, {
      partyId: party?.id ?? crew?.id,
      name: party?.name ?? crew?.name,
      type: party?.type ?? 'WORKER',
      balance: -(found?.amount ?? 0),
      payables: byAge(items.filter((item) => item.amount < 0)).map(cover),
      receivables: byAge(items.filter((item) => item.amount > 0)).map((item) => ({
        ...cover(item),
        ...receivableCover(item, today),
      })),
      lastMovementDate: found?.lastMovementDate ?? null,
      salesTotal: items
        .filter((item) => item.kind === 'SALE')
        .reduce((sum, item) => sum + item.amount, 0),
      paymentsIn: (found?.paid ?? [])
        .filter((item) => item.status !== 'VOID' && item.direction === 'IN')
        .reduce((sum, item) => sum + item.amount, 0),
      advance: found ? advanceOf(found) : null,
    });
  }),
  // AN-96 (inferred path): what the payment modal shows before the save; nothing is written.
  http.post(`${v1}/payments/preview`, async ({ request }) => {
    const denied = await guard(request, WAGE_PAYERS);
    if (denied) return denied;
    const body = paymentPreviewBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId, partyId, categoryId, employeeId, direction, amount, targets, recordId } =
      body.data;
    if (!inUserScope(request, farmId)) return outOfScope();
    // Money out is refused whole; money in loses its figures (BE payment-preview.service.ts).
    if (direction === 'OUT' && !seesMoney(request)) return outOfScope();
    // A monthly employee: the mock books it as a ledger party under its own id (`ensureEmployeeParty`).
    const person = employeeId
      ? EMPLOYEES.find((item) => item.id === employeeId && item.farmId === farmId)
      : undefined;
    if (employeeId && !person) return fieldError('employeeId', '3.9.5-payee');
    if (person) ensureEmployeeParty(person);
    const payee = person
      ? ({ id: person.id, kind: 'PARTY', farmId } as const)
      : payeeOf(farmId, partyId, categoryId);
    if (!payee) return fieldError(categoryId ? 'categoryId' : 'partyId', '3.9.5-payee');
    return moneyOk(request, previewOf(payee, direction, amount, targets, recordId));
  }),

  // AC-4 (S9:174): a party payment, one receipt naming its debts (owner §24 Q2 a).
  http.post(`${v1}/payments`, async ({ request }) => {
    const denied = await guard(request, WAGE_PAYERS);
    if (denied) return denied;
    const body = paymentBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    // Menecer pays wage and employee debts only (AC-7, owner Q3).
    if (userFromRequest(request)?.role === 'MANAGER') {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Not allowed');
    }
    const payee = payeeOf(body.data.farmId, body.data.partyId, undefined);
    if (!payee) return fieldError('partyId', '3.9.5-payee');
    const { targets, ...data } = body.data;
    return recordPayment(request, payee, {
      ...data,
      targets: targets.map((item) => item.eventId ?? item.openingId ?? ''),
    });
  }),

  // AC-7 (W2): a crew's wage debt by its category (pending `categoryId`, BR-78); Menecer too.
  http.post(`${v1}/payments/wages`, async ({ request }) => {
    const denied = await guard(request, WAGE_PAYERS);
    if (denied) return denied;
    const body = wagePaymentBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { categoryId, eventIds, ...data } = body.data;
    const payee = payeeOf(data.farmId, undefined, categoryId);
    if (!payee) return fieldError('categoryId', '3.9.5-payee');
    return recordPayment(request, payee, { ...data, targets: eventIds, direction: 'OUT' });
  }),

  // openapi `POST /v1/payments/employees` (BW8j2): a monthly employee's salary, or an advance (not the Menecer's, 403).
  http.post(`${v1}/payments/employees`, async ({ request }) => {
    const denied = await guard(request, WAGE_PAYERS);
    if (denied) return denied;
    const body = employeePaymentBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { employeeId, eventIds, ...data } = body.data;
    const person = EMPLOYEES.find((item) => item.id === employeeId && item.farmId === data.farmId);
    if (!person) return apiError(404, 'NOT_FOUND', 'No such employee');
    ensureEmployeeParty(person);
    return recordPayment(
      request,
      { id: person.id, kind: 'PARTY', farmId: data.farmId },
      { ...data, targets: eventIds, direction: 'OUT' },
    );
  }),

  // FN-5 / AC-9a (S9:52): the receipt stays struck; its kassa and balance effects go back.
  http.post(`${v1}/payments/:id/cancel`, async ({ request, params: path }) => {
    const denied = await guard(request, WAGE_PAYERS);
    if (denied) return denied;
    // Maliyyə «Silə bilər» (owner Q580 a; BG1b G-31).
    const off = deleteRefusal(request, 'finance.DELETE');
    if (off) return off;
    const payment = db.payments.find((item) => item.id === path.id);
    if (!payment || !inUserScope(request, payment.farmId)) {
      return apiError(404, 'NOT_FOUND', 'No such payment');
    }
    if (userFromRequest(request)?.role === 'MANAGER' && payment.partyKind !== 'WAGE') {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Role not allowed');
    }
    // openapi `VoidFinanceRequestDTO` (BW8j1, D-j2): the receipt's farm (another farm's 404) and a reason of 3 .. 200.
    const body = voidBody.safeParse(await request.json());
    if (!body.success) return fieldError(body.error.issues[0]?.path.join('.') || 'reason');
    if (body.data.farmId !== payment.farmId) return apiError(404, 'NOT_FOUND', 'No such payment');
    if (!voidReasonFits(body.data.reason)) return fieldError('reason');
    if (payment.status === 'VOID') return apiError(409, 'STALE_UPDATE', 'Already void');
    // A deleted party's payment stays (owner §38): after the 409, before the cash check.
    if (
      payment.partyKind === 'PARTY' &&
      !db.parties.some((item) => item.id === payment.partyId) &&
      !EMPLOYEES.some((item) => item.id === payment.partyId)
    ) {
      return fieldError('id', '3.9.5-payee');
    }
    if (isLocked(payment.farmId, payment.businessDate))
      return locked([payment.farmId], payment.businessDate);
    // A collected payment whose cash is spent cannot go back: a day would close below zero (R-01, Z-06).
    const short =
      payment.direction === 'IN'
        ? voidShortfall(payment.farmId, payment.amount, payment.businessDate)
        : null;
    if (short) return shortfallError(short);
    const voided: Payment = { ...payment, status: 'VOID', voidReason: body.data.reason.trim() };
    db.payments = db.payments.map((item) => (item.id === payment.id ? voided : item));
    return moneyOk(request, paymentAnswer(voided));
  }),
  // AM2 (audit M-18, AN-379; NOT IN BACKEND YET, BR-150): the void's cash check read when its dialog opens, as the
  // cancel would answer it (its roles, 404 and 403), nothing written; `block` null when the void would go through.
  http.get(`${v1}/payments/:id/void-check`, async ({ request, params: path }) => {
    const denied = await guard(request, WAGE_PAYERS);
    if (denied) return denied;
    const off = deleteRefusal(request, 'finance.DELETE');
    if (off) return off;
    const payment = db.payments.find((item) => item.id === path.id);
    if (
      !payment ||
      !inUserScope(request, payment.farmId) ||
      params(request).get('farmId') !== payment.farmId
    ) {
      return apiError(404, 'NOT_FOUND', 'No such payment');
    }
    if (userFromRequest(request)?.role === 'MANAGER' && payment.partyKind !== 'WAGE') {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Role not allowed');
    }
    const isIn = payment.direction === 'IN' && payment.status !== 'VOID';
    return ok({
      block: isIn ? voidShortfall(payment.farmId, payment.amount, payment.businessDate) : null,
    });
  }),
  // openapi: the Ziyan journal, newest first, a page of rows with ids (the chip, the window and the search).
  http.get(`${v1}/finance/damage-journal`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = heldFarmsOf(request);
    if (!scoped) return outOfScope();
    const query = params(request);
    const from = query.get('from') ?? '';
    const to = query.get('to') ?? '';
    if (from && to && from > to) return fieldError('to', '3.8.5-damage-window');
    const rows = filterWriteOffs(writeOffRows(scoped.map((farm) => farm.id)), query);
    return (
      shortSearch(request) ??
      paged(
        rows.map((row) => masked(request, damageRowDto(row))),
        request,
      )
    );
  }),
  // openapi: the stat cards and the month headers under the list's filters.
  http.get(`${v1}/finance/damage-journal/totals`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = heldFarmsOf(request);
    if (!scoped) return outOfScope();
    const rows = filterWriteOffs(writeOffRows(scoped.map((farm) => farm.id)), params(request)).map(
      damageRowDto,
    );
    const sumOf = (items: typeof rows) => ({
      count: items.length,
      valuedCount: items.filter((row) => row.value !== null).length,
      valueTotal: items.reduce((sum, row) => sum + (row.value ?? 0), 0),
      trees: items.reduce((sum, row) => sum + (row.trees ?? 0), 0),
    });
    // BE `damage.repo.ts:127`: tree losses and count shortfalls are the automatic ones, a write-off is by hand.
    const autoCount = rows.filter(
      (row) => row.category === 'TREE_LOSS' || row.category === 'STOCKTAKE',
    ).length;
    return (
      shortSearch(request) ??
      moneyOk(request, {
        ...sumOf(rows),
        manualCount: rows.length - autoCount,
        autoCount,
        months: [...new Set(rows.map((row) => row.businessDate.slice(0, 7)))].map((month) => ({
          month,
          ...sumOf(rows.filter((row) => row.businessDate.startsWith(month))),
        })),
      })
    );
  }),

  // openapi: per category × source, the count, the valued rows, the values and the trees (the chips add these up).
  http.get(`${v1}/finance/damage-journal/summary`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = heldFarmsOf(request);
    if (!scoped) return outOfScope();
    const query = params(request);
    const window = new URLSearchParams();
    for (const key of ['from', 'to']) {
      const value = query.get(key);
      if (value) window.set(key, value);
    }
    const rows = filterWriteOffs(writeOffRows(scoped.map((farm) => farm.id)), window).map(
      damageRowDto,
    );
    const groups = new Map<string, ApiSchemas['DamageJournalSummaryResponseDTO']>();
    for (const row of rows) {
      const key = `${row.category}|${row.source}`;
      const group = groups.get(key) ?? {
        category: row.category,
        source: row.source,
        count: 0,
        valuedCount: 0,
        valueTotal: 0,
        trees: 0,
      };
      group.count += 1;
      if (row.value !== null) {
        group.valuedCount += 1;
        group.valueTotal += row.value;
      }
      group.trees += row.trees ?? 0;
      groups.set(key, group);
    }
    return moneyOk(
      request,
      [...groups.values()].sort(
        (a, b) =>
          writeOffCategorySchema.options.indexOf(a.category) -
          writeOffCategorySchema.options.indexOf(b.category),
      ),
    );
  }),

  // AN-112 (inferred path): V6 «Göndərmələr» (P:12339-12371). Tab counts after the season; stats and paging after
  // every filter (the prototype sums the filtered rows, not the page).
  http.get(`${v1}/finance/shipments`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const query = params(request);
    const status = query.get('status') ?? 'OPEN';
    const season = query.get('season') ?? '';
    const q = (query.get('q') ?? '').trim().toLocaleLowerCase('az');
    const limit = Number(query.get('limit') ?? 20);
    const all = shipmentCards(scoped.map((farm) => farm.id)).map((card) => ({
      ...card,
      closedAt: card.closed?.closedAt ?? null,
    }));
    const inSeason = all.filter((row) => !season || row.seasonDate.startsWith(season));
    const rows = inSeason.filter(
      (row) =>
        (status === 'ALL' || (status === 'CLOSED') === (row.closedAt !== null)) &&
        (!q ||
          `${row.docNo} ${row.partyName ?? ''} ${row.product}`.toLocaleLowerCase('az').includes(q)),
    );
    const complete = rows.filter((row) => row.net !== null);
    const closed = inSeason.filter((row) => row.closedAt !== null).length;
    return moneyOk(request, {
      stats: {
        count: rows.length,
        revenue: rows.reduce((sum, row) => sum + row.revenue, 0),
        net: complete.length ? complete.reduce((sum, row) => sum + (row.net ?? 0), 0) : null,
        completeCount: complete.length,
        incompleteCount: rows.length - complete.length,
      },
      counts: { open: inSeason.length - closed, closed, all: inSeason.length },
      seasons: [...new Set(all.map((row) => row.seasonDate.slice(0, 4)))].toSorted().toReversed(),
      rows: rows.slice(0, limit).map((row) => ({
        id: row.id,
        docNo: row.docNo,
        businessDate: row.businessDate,
        partyName: row.partyName,
        product: row.product,
        quantityGram: row.quantityGram,
        revenue: row.revenue,
        fullCost: row.fullCost,
        net: row.net,
        marginPercent: row.marginPercent,
        closedAt: row.closedAt,
        ageDays: row.ageDays,
        reminderDays: row.reminderDays,
        isOverdue: row.isOverdue,
      })),
    });
  }),

  // Pending BR-59 (BW8j6, owner Q567 a): V7 «Saxlama lotları» (P:12219-12233), the own-harvest lots; the purchase lots
  // are `GET /v1/finance/lots`. Counts over every lot of the farms before the filters.
  http.get(`${v1}/finance/storage-lots`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const query = params(request);
    const status = query.get('status');
    const q = (query.get('q') ?? '').trim().toLocaleLowerCase('az');
    const all = storageLotCards(scoped.map((farm) => farm.id));
    return moneyOk(request, {
      counts: { all: all.length, open: all.filter((lot) => lot.status === 'OPEN').length },
      rows: all
        .filter(
          (lot) =>
            !lot.isPurchase &&
            (!status || lot.status === status) &&
            (!q ||
              [lot.docNo, lot.product, ...lot.varieties, lot.location.name, lot.note ?? '']
                .join(' ')
                .toLocaleLowerCase('az')
                .includes(q)),
        )
        // A list row is the card without its body.
        .map(
          ({
            costCategoryId: _category,
            remainderValue: _value,
            note: _note,
            createdByName: _by,
            createdAt: _at,
            closed: _closed,
            reopened: _reopened,
            purchase: _purchase,
            varietyRows: _rows,
            expenses: _expenses,
            ...row
          }) => row,
        ),
    });
  }),

  // Pending BR-59 (BW8j6): the own-lot form's products and the sorts the farm plants, by catalogue id (P:12159-12166),
  // and the orchard's warning days. A purchase lot picks from the farm catalogue (`CreateLotRequestDTO`).
  http.get(`${v1}/finance/storage-lots/options`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const farmId = askedFarmId(request) ?? '';
    if (!inUserScope(request, farmId)) return outOfScope();
    const planted = new Set(
      db.plantings
        .filter((item) =>
          db.parcels.some((parcel) => parcel.id === item.parcelId && parcel.farmId === farmId),
        )
        .map((item) => item.varietyId),
    );
    return ok({
      // The orchard's «Saxlama lotu xəbərdarlığı» (P:12142 `cfgLotDays`, AN-111).
      defaultWarnDays: settingOf(farmId, 'lotWarnDays'),
      products: PRODUCTS.filter((item) => item.farmId === farmId)
        .map((product) => ({
          id: product.id,
          varieties: VARIETIES.filter(
            (item) => item.productId === product.id && planted.has(item.id),
          ).map((item) => ({ id: item.id })),
        }))
        .filter((item) => item.varieties.length > 0),
    });
  }),

  // Pending BR-08 (BW8j6): the form's figures (P:12168-12206), by ids: free remainder per line, total, the purchase
  // sum and the kassa check. Nothing is written.
  http.post(`${v1}/finance/storage-lots/preview`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = lotPreviewBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { productId, lines, ...data } = body.data;
    if (!inUserScope(request, data.farmId)) return outOfScope();
    if (data.isPurchase && data.payment !== 'OWED' && !seesMoney(request)) return outOfScope();
    if (data.businessDate > todayIso()) return futureDay();
    if (new Set(lines.map((line) => line.varietyId)).size !== lines.length)
      return fieldError('lines', '3.8.5-lot');
    return moneyOk(request, lotPreview({ ...data, ...lotNames(data.farmId, productId, lines) }));
  }),

  // Pending BR-59 (BW8j6): «Lotu yarat» of own harvest (P:12207-12216), by ids; moves no money.
  http.post(`${v1}/finance/storage-lots`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = ownLotBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { productId, lines, ...data } = body.data;
    const lot = createLot(request, {
      ...data,
      ...lotNames(data.farmId, productId, lines),
      isPurchase: false,
    });
    return lot instanceof Response ? lot : ok({ id: lot.id, docNo: lot.docNo }, 201);
  }),

  // openapi `GET /v1/finance/lots` (BW8j6, owner Q567 a): the purchase lots of the farms, newest first; `varietyId`
  // keeps those with some of it left, `on` those bought by that day. Each with the lot card's pending keys (BR-59).
  http.get(`${v1}/finance/lots`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const query = params(request);
    const varietyId = query.get('varietyId');
    const on = query.get('on');
    const rows = db.storageLots
      .filter(
        (lot) =>
          lot.isPurchase &&
          lot.status !== 'VOID' &&
          // With a sort: the lots a sale may take from, so open ones only.
          (!varietyId || lot.status !== 'CLOSED') &&
          scoped.some((farm) => farm.id === lot.farmId) &&
          (!on || lot.businessDate <= on),
      )
      .toSorted(
        (a, b) => b.businessDate.localeCompare(a.businessDate) || b.docNo.localeCompare(a.docNo),
      )
      .map(purchaseLotDto)
      .filter(
        (lot) =>
          !varietyId ||
          lot.lines.some((line) => line.varietyId === varietyId && line.remainingGram > 0),
      );
    return paged(
      rows.map((lot) => masked(request, lot)),
      request,
    );
  }),

  // openapi `GET /v1/finance/lots/{id}?farmId`: one purchase lot; another farm's 404.
  http.get(`${v1}/finance/lots/:id`, async ({ request, params: path }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmId = askedFarmId(request);
    const lot = db.storageLots.find(
      (item) => item.id === path.id && item.isPurchase && item.farmId === farmId,
    );
    if (!lot || !farmId || !holdsFarm(request, farmId)) {
      return apiError(404, 'NOT_FOUND', 'No such lot');
    }
    return moneyOk(request, purchaseLotDto(lot));
  }),

  // openapi `POST /v1/finance/lots/{id}/cancel {farmId, reason}` (BE lot.service.ts:223): the purchase is undone, the lot
  // and its expense together. A sale's take 423, a closed lot 409, payments on the debt 423, the period lock 423.
  http.post(`${v1}/finance/lots/:id/cancel`, async ({ request, params: path }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const off = deleteRefusal(request, 'finance.DELETE');
    if (off) return off;
    const body = voidBody.safeParse(await request.json());
    if (!body.success)
      return fieldError(body.error.issues[0]?.path[0] === 'farmId' ? 'farmId' : 'reason');
    const lot = db.storageLots.find(
      (item) => item.id === path.id && item.isPurchase && item.farmId === body.data.farmId,
    );
    const event = db.financeEvents.find((item) => item.id === lot?.purchaseEventId);
    if (!lot || !event || !inUserScope(request, lot.farmId))
      return apiError(404, 'NOT_FOUND', 'No such lot');
    if (body.data.reason.trim().length < 3) return fieldError('reason');
    if (event.payment === 'PAID' && !seesMoney(request)) return outOfScope();
    if (lot.status === 'VOID') return apiError(409, 'STALE_UPDATE', 'Already void');
    if (lot.status === 'CLOSED')
      return apiError(409, 'STALE_UPDATE', 'Lot is closed', { rule: 'lot-closed' });
    if (lot.lines.some((line) => lotTakenGram(lot.id, line.varietyName) > 0))
      return apiError(423, 'LOCKED', 'A sale holds some of this lot', { rule: '3.8.5-lot' });
    const named = paymentBlock(event.id);
    if (named) return named;
    if (isLocked(lot.farmId, lot.businessDate)) return locked([lot.farmId], lot.businessDate);
    lot.status = 'VOID';
    db.financeEvents = db.financeEvents.map((item) =>
      item.id === event.id
        ? { ...item, status: 'VOID' as const, voidReason: body.data.reason.trim() }
        : item,
    );
    return moneyOk(request, purchaseLotDto(lot));
  }),

  // openapi `POST /v1/finance/lots` (BW8j6): a purchase lot and its expense (cash or credit, R-01, R-52), the supplier
  // always named; another party's place and own warning days ride along when sent (pending BR-59).
  http.post(`${v1}/finance/lots`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = purchaseLotBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { productId, lines, payMethod, partyId, dueDate, assignedById, paidById, ...data } =
      body.data;
    const isCredit = payMethod === 'CREDIT';
    const lot = createLot(request, {
      ...data,
      ...lotNames(data.farmId, productId, lines),
      isPurchase: true,
      location: data.location ?? { kind: 'OWN' },
      warnDays: data.warnDays ?? settingOf(data.farmId, 'lotWarnDays'),
      purchase: {
        partyId,
        payment: isCredit ? 'OWED' : 'PAID',
        dueDate,
        assignedById,
        paidById: isCredit ? null : paidById,
      },
    });
    return lot instanceof Response ? lot : moneyOk(request, purchaseLotDto(lot), 201);
  }),

  // AN-111 (inferred path): Sahib closes a lot (R-42, P:12277-12281): no more costs or sales; the unsold remainder
  // becomes a Ziyan row valued at the lot cost (Məhsul, outside the cost price and the kassa).
  http.post(`${v1}/finance/storage-lots/:id/close`, async ({ request, params: path }) => {
    const denied = await guard(request, ['OWNER']);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const lot = db.storageLots.find(
      (item) => item.id === path.id && scoped.some((farm) => farm.id === item.farmId),
    );
    if (!lot) return apiError(404, 'NOT_FOUND', 'No such lot');
    if (lot.status === 'CLOSED') {
      return apiError(409, 'STALE_UPDATE', 'Lot is closed', { rule: 'lot-closed' });
    }
    const [card] = storageLotCards([lot.farmId], lot.id);
    if (!card) return apiError(404, 'NOT_FOUND', 'No such lot');
    const user = userFromRequest(request);
    const now = new Date().toISOString();
    lot.status = 'CLOSED';
    lot.closed = { closedAt: now, closedByName: user?.name ?? null };
    const left = card.varietyRows.filter((item) => item.remainingGram > 4);
    if (left.length > 0) {
      const text = left
        .map((item) => `${item.varietyName} ${String(Math.round(item.remainingGram / 1000))} kq`)
        .join(' + ');
      db.writeOffs = [
        {
          id: `wo-${lot.id}-${String(Date.now())}`,
          farmId: lot.farmId,
          businessDate: todayIso(),
          category: 'PRODUCT',
          parcelId: null,
          description: `Lot qalığı — ${lot.docNo} ${lot.product} (${text})`,
          quantityMilli: Math.round(card.remainingGram) || null,
          unit: 'kq',
          value: card.remainderValue > 0 ? card.remainderValue : null,
          reason: 'Lot yekunlaşdı — satılmamış qalıq',
          materialId: null,
          machineId: null,
          lotId: lot.id,
          createdByName: user?.name ?? null,
          createdAt: now,
        },
        ...db.writeOffs,
      ];
    }
    return noContent();
  }),

  // AN-111 (inferred path): Sahib reopens with a reason ≥ 3 (P:12287); the closing's Ziyan row goes (R-42).
  http.post(`${v1}/finance/storage-lots/:id/reopen`, async ({ request, params: path }) => {
    const denied = await guard(request, ['OWNER']);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const lot = db.storageLots.find(
      (item) => item.id === path.id && scoped.some((farm) => farm.id === item.farmId),
    );
    if (!lot) return apiError(404, 'NOT_FOUND', 'No such lot');
    if (lot.status === 'OPEN') {
      return apiError(409, 'STALE_UPDATE', 'Lot is open', { rule: 'lot-open' });
    }
    const body = shipReopenBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const reason = body.data.reason.trim();
    if (reason.length < 3) return fieldError('reason', 'R-42');
    lot.status = 'OPEN';
    lot.closed = null;
    lot.reopened = [
      ...lot.reopened,
      { at: new Date().toISOString(), byName: userFromRequest(request)?.name ?? null, reason },
    ];
    // Only a live remainder row counts: one the × already cancelled is out of the journal (P:13888, P:12461-12464).
    const removed = db.writeOffs.some(
      (item) => item.lotId === lot.id && !db.writeOffDeleted.has(item.id),
    );
    db.writeOffs = db.writeOffs.filter((item) => item.lotId !== lot.id);
    return ok({ writeOffRemoved: removed });
  }),

  // AN-111 (inferred path): a lot's card (P:4250-4323).
  http.get(`${v1}/finance/storage-lots/:id`, async ({ request, params: path }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    const [card] = storageLotCards(
      scoped.map((farm) => farm.id),
      String(path.id),
    );
    if (!card || card.isPurchase) return apiError(404, 'NOT_FOUND', 'No such lot');
    return moneyOk(request, card);
  }),

  // openapi `GET /v1/finance/sales/{id}/card?farmId` (BW8j6, P:16000-16013): `ShipmentCardResponseDTO` and the pending
  // BR-61 keys (cost lines, per-kq figures, the Logistika category, the closer's name).
  http.get(`${v1}/finance/sales/:id/card`, async ({ request, params: path }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const card = loadOf(request, String(path.id));
    if (!card) return apiError(404, 'NOT_FOUND', 'No such shipment');
    return moneyOk(request, loadCardDto(card));
  }),

  // openapi `PUT /v1/finance/sales/{id}/reminder {farmId, days}` (P:16044-16046): at least one day; a closed load 409, a
  // sale the reminder does not watch 422 `3.8.5-shipment-unwatched`. Answers the card.
  http.put(`${v1}/finance/sales/:id/reminder`, async ({ request, params: path }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = shipReminderBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const card = loadOf(request, String(path.id), body.data.farmId);
    const event = db.financeEvents.find((item) => item.id === path.id);
    if (!card || !event) return apiError(404, 'NOT_FOUND', 'No such shipment');
    if (card.closed) return shipmentRefusal(409, 'The shipment is closed');
    if (!isWatched(event)) {
      return apiError(422, 'VALIDATION', 'The reminder does not watch this sale', {
        rule: '3.8.5-shipment-unwatched',
      });
    }
    if (body.data.days < 1) return fieldError('days', 'ship-reminder-min');
    event.shipReminderDays = body.data.days;
    return moneyOk(request, loadCardDto(loadOf(request, card.id) ?? card));
  }),

  // openapi `POST /v1/finance/sales/{id}/close {farmId}` (Task 27, P:16016-16032): the Sahib freezes the figures; a cost
  // not known 422, a closed or void load 409, both `3.8.5-shipment`. Answers the card.
  http.post(`${v1}/finance/sales/:id/close`, async ({ request, params: path }) => {
    const denied = await guard(request, ['OWNER']);
    if (denied) return denied;
    const body = shipCloseBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const event = db.financeEvents.find((item) => item.id === path.id);
    if (event?.kind === 'INCOME' && event.status === 'VOID') {
      return shipmentRefusal(409, 'The sale is void');
    }
    const card = loadOf(request, String(path.id), body.data.farmId);
    if (!card) return apiError(404, 'NOT_FOUND', 'No such shipment');
    if (card.closed) return shipmentRefusal(409, 'The shipment is closed');
    if (card.net === null) return shipmentRefusal(422, 'The cost is not known');
    const user = userFromRequest(request);
    db.shipmentClosures.set(card.id, {
      closedAt: new Date().toISOString(),
      closedById: user?.id ?? null,
      closedByName: user?.name ?? null,
      figures: {
        lines: card.lines,
        fullCost: card.fullCost,
        fullPerKgE4: card.fullPerKgE4,
        revenuePerKgE4: card.revenuePerKgE4,
        net: card.net,
        netPerKgE4: card.netPerKgE4,
        marginPercent: card.marginPercent,
      },
    });
    return moneyOk(request, loadCardDto(loadOf(request, card.id) ?? card));
  }),

  // openapi `POST /v1/finance/sales/{id}/reopen {farmId, reason}` (P:16024: reason ≥ 3): the card is live again; not
  // closed 409 `3.8.5-shipment`. Answers the card.
  http.post(`${v1}/finance/sales/:id/reopen`, async ({ request, params: path }) => {
    const denied = await guard(request, ['OWNER']);
    if (denied) return denied;
    const body = shipReopenBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const card = loadOf(request, String(path.id), body.data.farmId);
    if (!card) return apiError(404, 'NOT_FOUND', 'No such shipment');
    if (!card.closed) return shipmentRefusal(409, 'The shipment is open');
    if (body.data.reason.trim().length < 3) return fieldError('reason', 'ship-reopen-reason');
    db.shipmentClosures.delete(card.id);
    return moneyOk(request, loadCardDto(loadOf(request, card.id) ?? card));
  }),

  // openapi `WriteOffPreviewResponseDTO`: the material's stock and FIFO value (a field material has none), the kvartal's
  // works of the last 14 days with their responsible (N4b, P:13637-13640). Nothing is written.
  http.post(`${v1}/finance/write-offs/preview`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = writeOffPreviewBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId, businessDate, parcelId, materialId, fieldMaterial, unit, quantityMilli } =
      body.data;
    if (!holdsFarm(request, farmId)) return outOfScope();
    const from = new Date(`${businessDate}T12:00:00Z`);
    from.setUTCDate(from.getUTCDate() - 14);
    const since = from.toISOString().slice(0, 10);
    const recentWorks = parcelId
      ? db.workEntries
          .filter(
            (entry) =>
              entry.parcelId === parcelId &&
              entry.status !== 'CANCELLED' &&
              entry.businessDate >= since &&
              entry.businessDate <= businessDate,
          )
          .sort((a, b) => b.businessDate.localeCompare(a.businessDate))
          .slice(0, 12)
          .map((entry) => ({
            id: entry.id,
            docNo: entry.docNo,
            businessDate: entry.businessDate,
            taskName: entry.taskName,
            headcount:
              entry.crew.reduce((sum, line) => sum + line.headcount, 0) + entry.staffIds.length,
            responsibleName: entry.responsibleName,
            isPending: entry.status === 'PENDING',
          }))
      : null;
    const take =
      parcelId && fieldMaterial
        ? { ...fieldTake(parcelId, fieldMaterial, quantityMilli ?? 0, unit), value: null }
        : materialId
          ? stockTake(farmId, materialId, quantityMilli ?? 0)
          : null;
    return moneyOk(request, {
      material: take && {
        availableMilli: take.availableMilli,
        value: take.value,
        isOver: take.isOver,
      },
      recentWorks,
    });
  }),

  // The kvartal's field material «sahədə», one row per name and unit (P:13824-13828).
  http.get(`${v1}/parcels/:id/field-materials`, async ({ request, params: path }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const parcel = db.parcels.find((item) => item.id === path.id);
    if (!parcel || !inUserScope(request, parcel.farmId))
      return apiError(404, 'NOT_FOUND', 'No parcel');
    const byName = new Map<
      string,
      { name: string; unit: FieldMaterial['unit']; quantityMilli: number }
    >();
    for (const item of db.fieldMaterials) {
      if (item.parcelId !== parcel.id || item.quantityMilli <= 0) continue;
      const key = `${item.name}|${item.unit}`;
      const row = byName.get(key) ?? { name: item.name, unit: item.unit, quantityMilli: 0 };
      row.quantityMilli += item.quantityMilli;
      byName.set(key, row);
    }
    return ok([...byName.values()]);
  }),

  // openapi `CreateFieldWriteOffRequestDTO` (AN-87): a Ziyan «Material» loss from a kvartal's field material (nothing moves
  // in the store); no value until one is typed; no money moves. R-52 on the day.
  http.post(`${v1}/finance/write-offs`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = fieldWriteOffBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { data } = body;
    const retry = db.writeOffs.find((item) => item.id === db.createdByClient.get(data.clientUuid));
    if (retry) return ok({ id: retry.id, quantityMilli: retry.quantityMilli }, 201);
    if (!holdsFarm(request, data.farmId)) return outOfScope();
    if (data.reason.trim().length < 3) return fieldError('reason');
    if (data.businessDate > todayIso()) return fieldError('businessDate', '3.0.9-3');
    if (isLocked(data.farmId, data.businessDate)) return locked([data.farmId], data.businessDate);
    const take = fieldTake(data.parcelId, data.fieldMaterial, data.quantityMilli, data.unit);
    if (take.isOver) {
      return apiError(409, 'STOCK_INSUFFICIENT', 'Not enough in the field', {
        details: { availableMilli: take.availableMilli },
      });
    }
    for (const { id: batchId, quantityMilli } of take.takes) {
      db.fieldMaterials = db.fieldMaterials.map((item) =>
        item.id === batchId ? { ...item, quantityMilli: item.quantityMilli - quantityMilli } : item,
      );
    }
    const id = `wo-${String(db.writeOffs.length + 1)}`;
    db.writeOffs = [
      ...db.writeOffs,
      {
        id,
        farmId: data.farmId,
        businessDate: data.businessDate,
        category: 'MATERIAL',
        parcelId: data.parcelId,
        description: data.description.trim(),
        quantityMilli: data.quantityMilli,
        unit: take.unit ? FIELD_UNITS[take.unit] : null,
        value: data.value ?? null,
        reason: data.reason.trim(),
        materialId: null,
        fieldMaterial: data.fieldMaterial,
        machineId: null,
        createdByName: userFromRequest(request)?.name ?? null,
        createdAt: new Date().toISOString(),
      },
    ];
    db.createdByClient.set(data.clientUuid, id);
    return ok({ id, quantityMilli: data.quantityMilli }, 201);
  }),

  // openapi: a record by hand (Məhsul, Texnika, İnfrastruktur, Digər); a material is a disposal. No money moves.
  http.post(`${v1}/finance/damage-entries`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = damageEntryBody.safeParse(await request.json());
    if (!body.success) {
      return apiError(422, 'VALIDATION', z.prettifyError(body.error), {
        details: { field: String(body.error.issues[0]?.path[0] ?? '') },
      });
    }
    const { data } = body;
    const retry = db.writeOffs.find((item) => item.id === db.createdByClient.get(data.clientUuid));
    if (retry) return ok(damageEntryDto(retry), 201);
    if (!holdsFarm(request, data.farmId)) return outOfScope();
    if (data.description.trim().length < 3) return fieldError('description');
    if (data.businessDate > todayIso()) return fieldError('businessDate', '3.0.9-3');
    const isMachinery = data.category === 'MACHINERY';
    if (
      isMachinery
        ? // damage-entry.controller.ts:32: a live machine of the register (a deleted one is refused).
          !MACHINES.some(
            (item) =>
              item.id === data.machineId && item.farmId === data.farmId && item.deletedAt === null,
          )
        : (data.machineId ?? null) !== null
    ) {
      return fieldError('machineId', '3.8.5-damage');
    }
    if (((data.quantityMilli ?? null) === null) !== ((data.unitId ?? null) === null)) {
      return fieldError('unitId', '3.8.5-damage');
    }
    const unit = db.units.find((item) => item.id === data.unitId && item.active);
    if (data.unitId && !unit) return fieldError('unitId', '3.10.5-fk');
    const reason = data.reason?.trim() ?? null;
    if (reason !== null && (reason.length < 3 || reason.length > 200)) return fieldError('reason');
    if (isLocked(data.farmId, data.businessDate)) return locked([data.farmId], data.businessDate);
    const entry = {
      id: crypto.randomUUID(),
      farmId: data.farmId,
      businessDate: data.businessDate,
      category: data.category,
      parcelId: data.parcelId ?? null,
      description: data.description.trim(),
      quantityMilli: data.quantityMilli ?? null,
      unit: unit ? unitTexts(unit)[1] : null,
      unitId: unit?.id ?? null,
      value: data.value ?? null,
      reason,
      materialId: null,
      machineId: isMachinery ? (data.machineId ?? null) : null,
      createdByName: userFromRequest(request)?.name ?? null,
      createdAt: new Date().toISOString(),
    };
    db.writeOffs = [...db.writeOffs, entry];
    db.createdByClient.set(data.clientUuid, entry.id);
    return ok(damageEntryDto(entry), 201);
  }),

  // openapi: a record by hand leaves the journal with a reason; the audit keeps it whole (a settlement write, F09-1).
  http.post(`${v1}/finance/damage-entries/:id/cancel`, async ({ request, params: path }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    // Maliyyə «Silə bilər» (owner Q580 a; BG1b G-31).
    const off = deleteRefusal(request, 'finance.DELETE');
    if (off) return off;
    const body = z
      .object({ farmId: z.string(), reason: z.string() })
      .safeParse(await request.json());
    if (!body.success) return fieldError('reason');
    const entry = db.writeOffs.find(
      (item) => item.id === path.id && item.farmId === body.data.farmId,
    );
    if (!entry || !holdsFarm(request, entry.farmId)) {
      return apiError(404, 'NOT_FOUND', 'No such damage entry');
    }
    const reason = body.data.reason.trim();
    if (reason.length < 3 || reason.length > 200) return fieldError('reason');
    if (db.writeOffDeleted.has(entry.id)) {
      return apiError(409, 'STALE_UPDATE', 'Already void');
    }
    if (isLocked(entry.farmId, entry.businessDate)) {
      return locked([entry.farmId], entry.businessDate);
    }
    db.writeOffDeleted.set(entry.id, { ...entry, reason });
    return ok(damageEntryDto(entry));
  }),

  // openapi: a store material made unusable, FIFO, with a reason; more than the store holds is 409. No money moves.
  http.post(`${v1}/stock-disposals`, async ({ request }) => {
    const denied = await guard(request, STOCK_WRITERS, { module: 'materials' });
    if (denied) return denied;
    const body = disposalBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { data } = body;
    const retry = db.disposals.find((item) => item.id === db.createdByClient.get(data.clientUuid));
    if (retry) return ok(disposalDto(retry), 201);
    if (!holdsFarm(request, data.farmId)) return outOfScope();
    const material = materialOf(data.materialId);
    if (!material || material.farmId !== data.farmId) return fieldError('materialId');
    if (data.reason.trim().length < 3) return fieldError('reason');
    // The disposal's day rule names no field (disposal.service.ts:84-88).
    if (data.businessDate > todayIso()) {
      return apiError(422, 'VALIDATION', 'A future day', {
        rule: '3.0.9-3',
        details: { today: todayIso() },
      });
    }
    if (isLocked(data.farmId, data.businessDate)) return locked([data.farmId], data.businessDate);
    const take = stockTake(data.farmId, data.materialId, data.quantityMilli);
    if (take.isOver) {
      return apiError(409, 'STOCK_INSUFFICIENT', 'Not enough in stock', {
        details: { availableMilli: take.availableMilli },
      });
    }
    for (const { batchId, quantityMilli } of take.takes) {
      db.stockBatches = db.stockBatches.map((batch) =>
        batch.id === batchId
          ? {
              ...batch,
              inStockMilli: batch.inStockMilli - quantityMilli,
              unusableMilli: batch.unusableMilli + quantityMilli,
            }
          : batch,
      );
    }
    const disposal = {
      id: `dsp-${crypto.randomUUID()}`,
      farmId: data.farmId,
      materialId: material.id,
      materialName: material.name,
      unit: material.unit,
      quantityMilli: data.quantityMilli,
      reason: data.reason.trim(),
      businessDate: data.businessDate,
      value: data.valueOverride ?? take.value,
      createdAt: new Date().toISOString(),
      // AN-166: a Ziyan line, its place «anbar», no unit price («—», P:13866).
      origin: 'WRITE_OFF' as const,
      parcelName: null,
      unitPrice: null,
    };
    db.disposals = [...db.disposals, disposal];
    db.createdByClient.set(data.clientUuid, disposal.id);
    return ok(disposalDto(disposal), 201);
  }),

  // openapi `SetDamageValueRequestDTO`: a value written later on any Ziyan row; null clears it (P:13708). Without the farm
  // or the money right it is 403 (BE `farm-scope.guard.ts:103`, `damage.service.ts:269`).
  http.put(`${v1}/finance/write-offs/:id/value`, async ({ request, params: path }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const sent: unknown = await request.json();
    const farm = z.object({ farmId: z.string() }).safeParse(sent);
    if (!farm.success || !holdsFarm(request, farm.data.farmId) || !seesMoney(request))
      return outOfScope();
    const body = z
      .object({
        value: z.number().int().min(1).max(100_000_000_000).nullable(),
        source: z.string(),
      })
      .safeParse(sent);
    if (!body.success) return fieldError('value');
    const id = String(path.id);
    const { farmId } = farm.data;
    const row = writeOffRows([farmId]).find(
      (item) => item.id === id && item.source === body.data.source,
    );
    if (!row) return apiError(404, 'NOT_FOUND', 'No such Ziyan row');
    if (isLocked(farmId, row.businessDate)) return locked([farmId], row.businessDate);
    if (body.data.value === null) db.writeOffValues.delete(id);
    else db.writeOffValues.set(id, body.data.value);
    return noContent();
  }),

  // openapi `InterFarmResponseDTO`: NET inter-farm debts of the scope, biggest first; refused whole without the money.
  http.get(`${v1}/inter-farm`, async ({ request }) => {
    const denied = await guard(request, READERS, { money: true });
    if (denied) return denied;
    const scoped = farmsOf(request);
    if (!scoped) return outOfScope();
    return ok(interFarmOf(scoped.map((farm) => farm.id)));
  }),

  // AN-101 (inferred path): the system balance and the difference before the save; nothing is written.
  http.post(`${v1}/cash-counts/preview`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = countPreviewBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId, countedAmount } = body.data;
    if (!inUserScope(request, farmId) || !seesMoney(request)) return outOfScope();
    const system = kassaOf(farmId);
    return ok({
      systemBalance: system,
      difference: countedAmount - system,
    });
  }),

  // openapi `POST /v1/cash-counts` (S9:31-32, S9:53): the count writes its difference as a kassa record of today, out of
  // maya; a difference says why (5 .. 200 letters, 422 `3.9.5-count`); the answer is `CashCountResponseDTO`.
  http.post(`${v1}/cash-counts`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = countBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { data } = body;
    const retry = db.cashOperations.find(
      (item) => item.id === db.createdByClient.get(data.clientUuid),
    );
    if (retry) return ok(countAnswer(retry), 201);
    if (!inUserScope(request, data.farmId) || !seesMoney(request)) return outOfScope();
    const difference = data.countedAmount - kassaOf(data.farmId);
    const reason = data.reason?.trim() ?? '';
    if (reason.length > 200 || (reason !== '' && reason.length < COUNT_REASON))
      return fieldError('reason');
    if (difference !== 0 && reason.length < COUNT_REASON)
      return fieldError('reason', '3.9.5-count');
    const today = todayIso();
    if (isLocked(data.farmId, today)) return locked([data.farmId], today);
    const sequence = String(db.cashOperations.length + 1).padStart(3, '0');
    const operation: CashOperation = {
      id: `ks-${sequence}`,
      farmId: data.farmId,
      docNo: `KS-${sequence}`,
      op: 'COUNT',
      counterFarmId: null,
      debt: false,
      counterparty: null,
      amount: difference,
      countedAmount: data.countedAmount,
      businessDate: today,
      note: reason || null,
      assignedById: null,
      executedById: null,
      status: 'CONFIRMED',
      voidReason: null,
      createdAt: new Date().toISOString(),
    };
    db.cashOperations = [...db.cashOperations, operation];
    db.createdByClient.set(data.clientUuid, operation.id);
    return ok(countAnswer(operation), 201);
  }),

  // Pending BR-68 (owner Q552 re-decided b): the void of a wrong count, `{farmId, reason}`; the difference leaves the box
  // (a surplus already spent: 409 OVERDRAFT, R-01), a void one 409 STALE_UPDATE.
  http.post(`${v1}/cash-counts/:id/void`, async ({ request, params: path }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    // Maliyyə «Silə bilər» (owner Q580 a; BG1b G-31).
    const off = deleteRefusal(request, 'finance.DELETE');
    if (off) return off;
    const body = voidBody.safeParse(await request.json());
    if (!body.success) return fieldError(body.error.issues[0]?.path.join('.') || 'reason');
    const count = db.cashOperations.find(
      (item) => item.id === path.id && item.op === 'COUNT' && item.farmId === body.data.farmId,
    );
    if (!count || !inUserScope(request, count.farmId)) {
      return apiError(404, 'NOT_FOUND', 'No such count');
    }
    if (!seesMoney(request)) return outOfScope();
    if (!voidReasonFits(body.data.reason)) return fieldError('reason');
    if (count.status === 'VOID') return apiError(409, 'STALE_UPDATE', 'Already void');
    if (isLocked(count.farmId, count.businessDate))
      return locked([count.farmId], count.businessDate);
    if (count.amount > 0 && count.amount > kassaOf(count.farmId)) {
      return apiError(409, 'OVERDRAFT', 'The surplus is spent', {
        rule: 'R-01',
        details: { balance: kassaOf(count.farmId), farmId: count.farmId },
      });
    }
    const voided: CashOperation = {
      ...count,
      status: 'VOID',
      voidReason: body.data.reason.trim(),
    };
    db.cashOperations = db.cashOperations.map((item) => (item.id === count.id ? voided : item));
    return ok(countAnswer(voided));
  }),

  // AN-96 (inferred path): the source kassa and its overdraft before the save; nothing is written.
  http.post(`${v1}/cash-operations/preview`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = cashOpPreviewBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { op, farmId, counterFarmId, amount } = body.data;
    const farms = [farmId, ...(counterFarmId ? [counterFarmId] : [])];
    if (!farms.every((id) => inUserScope(request, id))) return outOfScope();
    if (isCashOut(op) && !seesMoney(request)) return outOfScope();
    const cash = kassaOf(farmId);
    return moneyOk(request, {
      cashBalance: cash,
      overdraft: isCashOut(op) && amount !== undefined && amount > cash ? { balance: cash } : null,
    });
  }),

  // openapi `GET /v1/cash-operations?farmId&op&status&from&to&page&limit` (BW8j1): one farm's `KS-` operations, a
  // transfer it received included, newest first; a void one stays unless `status` narrows it.
  http.get(`${v1}/cash-operations`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const query = params(request);
    const farmId = query.get('farmId') ?? '';
    if (!inUserScope(request, farmId)) return outOfScope();
    const op = query.get('op');
    const status = query.get('status');
    const from = query.get('from');
    const to = query.get('to');
    const rows = db.cashOperations
      .filter(
        (item) =>
          item.op !== 'COUNT' &&
          (item.farmId === farmId || item.counterFarmId === farmId) &&
          (!op || item.op === op) &&
          (!status || item.status === status) &&
          (!from || item.businessDate >= from) &&
          (!to || item.businessDate <= to),
      )
      .toSorted(
        (a, b) =>
          b.businessDate.localeCompare(a.businessDate) || b.createdAt.localeCompare(a.createdAt),
      )
      .map((item) => masked(request, cashOperationAnswer(item)));
    const pageNumber = Math.max(1, Number(query.get('page') ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.get('limit') ?? 20)));
    const start = (pageNumber - 1) * limit;
    return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
  }),

  // openapi `POST /v1/cash-operations` (FN-3, PFn:89, S9:44): one operation; a transfer moves both kassas. `debt` of a
  // transfer is pending (BR-62a): the mock books the inter-farm debt; without the key there is none (Q594 b).
  http.post(`${v1}/cash-operations`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = cashOpBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { data } = body;
    const retry = db.cashOperations.find(
      (item) => item.id === db.createdByClient.get(data.clientUuid),
    );
    if (retry) return moneyOk(request, cashOperationAnswer(retry), 201);
    if (isCashOut(data.op) && !seesMoney(request)) return outOfScope();
    const violation = cashOpViolation(request, data);
    if (violation) return violation;
    const past = isCashOut(data.op)
      ? retroShortfall(data.farmId, data.amount, data.businessDate)
      : null;
    if (past) return shortfallError(past);
    // `KS-` numbers run on from the seed (one series per organisation).
    const sequence = String(db.cashOperations.length + 1).padStart(3, '0');
    const operation: CashOperation = {
      id: `ks-${sequence}`,
      farmId: data.farmId,
      docNo: `KS-${sequence}`,
      op: data.op,
      counterFarmId: data.op === 'TRANSFER' ? (data.counterFarmId ?? null) : null,
      debt: data.op === 'TRANSFER' && data.debt === true,
      counterparty: null,
      partyId: data.partyId ?? null,
      amount: data.amount,
      businessDate: data.businessDate,
      note: data.note?.trim() || null,
      assignedById: data.assignedById ?? null,
      executedById: data.paidById ?? data.receivedById ?? null,
      status: 'CONFIRMED',
      voidReason: null,
      createdAt: new Date().toISOString(),
    };
    db.cashOperations = [...db.cashOperations, operation];
    db.createdByClient.set(data.clientUuid, operation.id);
    return moneyOk(request, cashOperationAnswer(operation), 201);
  }),

  // FN-5 (S9:45, openapi `VoidFinanceRequestDTO`): the operation leaves the kassa and the book; the row's farm or a
  // transfer's other farm names it (another farm 404); a transfer needs both farms in scope.
  http.post(`${v1}/cash-operations/:id/cancel`, async ({ request, params: path }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    // Maliyyə «Silə bilər» (owner Q580 a; BG1b G-31).
    const off = deleteRefusal(request, 'finance.DELETE');
    if (off) return off;
    const body = voidBody.safeParse(await request.json());
    if (!body.success) return fieldError(body.error.issues[0]?.path.join('.') || 'reason');
    const operation = db.cashOperations.find(
      (item) =>
        item.id === path.id &&
        item.op !== 'COUNT' &&
        (item.farmId === body.data.farmId || item.counterFarmId === body.data.farmId),
    );
    if (!operation || !inUserScope(request, body.data.farmId)) {
      return apiError(404, 'NOT_FOUND', 'No such operation');
    }
    if (operation.counterFarmId && !inUserScope(request, operation.counterFarmId))
      return outOfScope();
    if (!inUserScope(request, operation.farmId)) return outOfScope();
    if (!voidReasonFits(body.data.reason)) return fieldError('reason');
    // Money that came in is taken back out of the kassa: not by a caller without the money.
    if (operation.op !== 'OWNER_WITHDRAWAL' && operation.op !== 'CASH_OUT' && !seesMoney(request))
      return outOfScope();
    if (operation.status === 'VOID') return apiError(409, 'STALE_UPDATE', 'Already void');
    const farms = [operation.farmId, ...(operation.counterFarmId ? [operation.counterFarmId] : [])];
    if (farms.some((farmId) => isLocked(farmId, operation.businessDate)))
      return locked(farms, operation.businessDate);
    // Money that came in (an opening, a cash in, a transfer's receiving side) may be spent already (R-01, Z-06).
    const short = operationShortfall(operation);
    if (short) return shortfallError(short);
    const voided: CashOperation = {
      ...operation,
      status: 'VOID',
      voidReason: body.data.reason.trim(),
    };
    db.cashOperations = db.cashOperations.map((item) => (item.id === operation.id ? voided : item));
    return moneyOk(request, cashOperationAnswer(voided));
  }),
  // AM2 (audit M-18, AN-379; NOT IN BACKEND YET, BR-150): the operation void's cash check, as the cancel answers it.
  http.get(`${v1}/cash-operations/:id/void-check`, async ({ request, params: path }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const off = deleteRefusal(request, 'finance.DELETE');
    if (off) return off;
    const farmId = params(request).get('farmId');
    const operation = db.cashOperations.find(
      (item) =>
        item.id === path.id &&
        item.op !== 'COUNT' &&
        (item.farmId === farmId || item.counterFarmId === farmId),
    );
    if (!operation || !farmId || !inUserScope(request, farmId)) {
      return apiError(404, 'NOT_FOUND', 'No such operation');
    }
    if (operation.counterFarmId && !inUserScope(request, operation.counterFarmId))
      return outOfScope();
    if (!inUserScope(request, operation.farmId)) return outOfScope();
    return ok({ block: operation.status === 'VOID' ? null : operationShortfall(operation) });
  }),
];

/** The kassa that loses an operation's money on its void: the receiver of an opening, a cash in or a transfer. */
function operationShortfall(operation: CashOperation) {
  const cameIn = operation.op === 'OPENING' || operation.op === 'CASH_IN';
  const receiver =
    operation.op === 'TRANSFER' ? operation.counterFarmId : cameIn ? operation.farmId : null;
  return receiver ? voidShortfall(receiver, operation.amount, operation.businessDate) : null;
}
