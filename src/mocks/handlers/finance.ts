import { http } from 'msw';
import type { Role } from '@/features/auth';
import { cashbookKindSchema, type CashbookRow } from '@/features/finance';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { EMPLOYEES, WORKER_CATEGORIES } from '../fieldWork';
import { todayIso } from '@/features/plantings';
import { cashBalance, FINANCE_CATEGORIES, partyItems, type PartyItem } from '../finance';
import { FARMS } from '../fixtures';
import { materialOf } from '../materials';
import { apiError, ok, page } from '../respond';
import { guard, userFromRequest } from '../session';

// Mock of the finance reads (PLAN-finance FN-8, 3.09 S9:170-177; FINANCE_SPEC section 4). Names beyond the quoted
// `description` / `what` of the cashbook are (inferred, AN-105); the all-farms total and the last kassa count are
// NOT IN BACKEND YET (AN-117, AN-101).
const v1 = `${env.apiBaseUrl}/v1`;
/** FINANCE READ (S8:52-68): Aqronom and Operator see no finance. */
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];

const params = (request: Request) => new URL(request.url).searchParams;
const farmName = (farmId: string | null) => FARMS.find((farm) => farm.id === farmId)?.name ?? '';
const personName = (id: string | null) =>
  EMPLOYEES.find((person) => person.id === id)?.name ?? null;
const partyName = (id: string | null) => db.parties.find((party) => party.id === id)?.name ?? null;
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
  });

type RowSeed = Omit<CashbookRow, 'farmName' | 'status' | 'voidReason'> & {
  createdAt: string;
} & Partial<Pick<CashbookRow, 'status' | 'voidReason'>>;
const row = (seed: RowSeed): CashbookRow & { createdAt: string } => ({
  status: 'CONFIRMED',
  voidReason: null,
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
      partyName: null,
      assignedByName: personName(op.assignedById),
      executedByName: personName(op.executedById),
      note: op.note,
      createdAt: op.createdAt,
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
      const items = partyItems(party.id, party.farmId, ledger);
      const amount = items.reduce((sum, item) => sum + item.amount, 0);
      if (amount === 0) return [];
      const open = items.filter((item) => item.amount * amount > 0);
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
          lastMovementDate: items.at(-1)?.businessDate ?? null,
          ageBucket: bucketOf(open[0]?.businessDate ?? today, today),
          overdueDays: overdue.length > 0 ? Math.max(...overdue) : null,
          schedule: null,
          items,
        },
      ];
    });
  return [...partyRows, ...wageRows(farmIds, today)];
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
      const items: PartyItem[] = payable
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
        }))
        .toSorted((a, b) => a.businessDate.localeCompare(b.businessDate));
      if (items.length === 0) return [];
      const overdue = items
        .map((item) => overdueDays(item, today))
        .filter((days): days is number => days !== null);
      const nextDue = items.map((item) => item.dueDate ?? today).find((due) => due >= today);
      return [
        {
          partyId: category.id,
          partyName: category.name,
          partyType: 'WORKER' as const,
          farmId: category.farmId,
          farmName: farmName(category.farmId),
          amount: items.reduce((sum, item) => sum + item.amount, 0),
          lastMovementDate: items.at(-1)?.businessDate ?? null,
          ageBucket: bucketOf(items[0]?.businessDate ?? today, today),
          overdueDays: overdue.length > 0 ? Math.max(...overdue) : null,
          schedule: {
            period: 'WEEKLY' as const,
            nextDue: nextDue ?? addDays(today, WAGE_PERIOD_DAYS),
          },
          items,
        },
      ];
    },
  );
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
    const today = todayIso();
    const dueOf = (items: PartyItem[]) =>
      items.filter((item) => item.dueDate !== null && item.dueDate <= today);
    const dueIn = receivables.flatMap((item) => dueOf(item.items.filter((it) => it.amount > 0)));
    const dueOut = payables.flatMap((item) => dueOf(item.items.filter((it) => it.amount < 0)));
    return ok({
      today: {
        payable: -dueOut.reduce((sum, item) => sum + item.amount, 0),
        receivable: dueIn.reduce((sum, item) => sum + item.amount, 0),
        payableCount: new Set(dueOut.map((item) => item.id)).size,
        receivableCount: new Set(dueIn.map((item) => item.id)).size,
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
    const today = todayIso();
    const rows = balanceRows(scoped.map((farm) => farm.id));
    const dueRows = (side: 1 | -1) =>
      rows
        .filter((row) => row.amount * side > 0)
        .flatMap((row) => {
          const due = row.items.filter(
            (item) => item.amount * side > 0 && item.dueDate !== null && item.dueDate <= today,
          );
          if (due.length === 0) return [];
          const amount = Math.min(
            Math.abs(due.reduce((sum, item) => sum + item.amount, 0)),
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
    return ok({ payables: dueRows(-1), receivables: dueRows(1) });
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
      .flatMap((row) => row.items.filter((item) => item.amount * sign > 0))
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
              amount: Math.abs(inRange.reduce((sum, item) => sum + item.amount, 0)),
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
    const open = found.items.filter((item) => item.kind !== 'OPENING' && item.amount * sign > 0);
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
      // No payments yet (17e): an opening is still fully open.
      opening: opening
        ? { amount: Math.abs(opening.amount), remaining: Math.abs(opening.amount) }
        : null,
      salesTotal: open
        .filter((item) => item.kind === 'SALE')
        .reduce((sum, item) => sum + item.amount, 0),
      paymentsIn: 0,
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
          remaining: Math.abs(item.amount),
          overdueDays: overdueDays(item, today),
        })),
    });
  }),
];
