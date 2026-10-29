import { http } from 'msw';
import type { Role } from '@/features/auth';
import type { FinanceEvent, Payable } from '@/features/finance';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { EMPLOYEES } from '../fieldWork';
import { FINANCE_CATEGORIES, purchaseEvent, withPartyName } from '../finance';
import { ok, paged } from '../respond';
import { guard, scopedFarms } from '../session';

// Mock of /v1/finance/* and the finance reads of /v1/balances following backend 3.08 / 3.09 on `main`
// (FINANCE_SPEC section 4), plus the summary and payables reads the backend does not have yet (AN-95, AN-96).
// Response names (inferred).
const v1 = `${env.apiBaseUrl}/v1`;
/** `NavModule.FINANCE` READ: Sahib, Mühasib, Menecer, Baxış (FINANCE_BACKEND 2). */
const READERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER', 'VIEWER'];

const params = (request: Request) => new URL(request.url).searchParams;

/** Manual records plus the purchase rows of the materials mock. */
const ledger = () =>
  [...db.financeEvents, ...db.purchases.flatMap((purchase) => purchaseEvent(purchase) ?? [])].map(
    (event) => withPartyName(event, db.parties),
  );

const isOpen = (event: FinanceEvent) => event.status === 'CONFIRMED' && (event.openAmount ?? 0) > 0;

/** R-24 derived state of any record (AN-93): cash-paid counts as PAID; retro and void have none. */
function stateOf(event: FinanceEvent) {
  if (event.status === 'VOID' || event.payment === 'RETRO') return null;
  return event.payment === 'PAID' ? 'PAID' : event.paymentState;
}

/** The list filters of `GET /v1/finance/events` (S8:54; q, categoryId, state, open are AN-93 / AN-94). */
function matchesFilters(event: FinanceEvent, query: URLSearchParams) {
  const get = (key: string) => query.get(key);
  const q = get('q')?.trim().toLocaleLowerCase('az');
  const text = [
    event.partyName,
    event.docNo,
    event.categoryName,
    event.description,
    event.note,
    (event.amount / 100).toString(),
  ]
    .join(' ')
    .toLocaleLowerCase('az');
  return (
    (!get('kind') || event.kind === get('kind')) &&
    (!get('payment') || event.payment === get('payment')) &&
    (!get('status') || event.status === get('status')) &&
    (!get('state') || stateOf(event) === get('state')) &&
    (!get('categoryId') || event.categoryId === get('categoryId')) &&
    (!get('from') || event.businessDate >= (get('from') ?? '')) &&
    (!get('to') || event.businessDate <= (get('to') ?? '')) &&
    (get('open') === null || isOpen(event) === (get('open') === 'true')) &&
    (!q || text.includes(q))
  );
}

const farmIdsOf = (request: Request) => scopedFarms(request).map((farm) => farm.id);

/** Owed records per payee and farm (AN-96): parties of open records, credit purchases included. */
function payables(request: Request): Payable[] {
  const farmIds = farmIdsOf(request);
  const isAllFarms = !params(request).get('farmId');
  const groups = new Map<string, FinanceEvent[]>();
  for (const event of ledger()) {
    // What the farm owes: open expense and capex records; an open sale is a receivable.
    if (event.kind === 'INCOME' || !farmIds.includes(event.farmId) || !isOpen(event)) continue;
    if (!event.partyId) continue;
    const key = `${event.partyId}|${event.farmId}`;
    groups.set(key, [...(groups.get(key) ?? []), event]);
  }
  const today = todayIso();
  return [...groups.values()].flatMap((events) => {
    const [first] = events;
    if (!first?.partyId) return [];
    const party = db.parties.find((item) => item.id === first.partyId);
    // Due dates live on credit purchases only (expenses carry none, S13:268).
    const dues = events.flatMap((event) => {
      const purchase = db.purchases.find((item) => `fe-${item.id}` === event.id);
      return purchase?.dueDate ? [purchase.dueDate] : [];
    });
    const earliest = dues.toSorted()[0];
    const lateDays =
      earliest && earliest < today
        ? Math.round((Date.parse(today) - Date.parse(earliest)) / 86_400_000)
        : 0;
    return [
      {
        payeeId: first.partyId,
        payeeName: party?.name ?? first.partyName ?? '',
        payeeType: party?.type ?? 'SUPPLIER',
        farmId: first.farmId,
        ...(isAllFarms
          ? { farmName: scopedFarms(request).find((farm) => farm.id === first.farmId)?.name }
          : {}),
        amount: events.reduce((sum, event) => sum + (event.openAmount ?? 0), 0),
        recordCount: events.length,
        lateDays,
      },
    ];
  });
}

export const financeHandlers = [
  http.get(`${v1}/finance/events`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const query = params(request);
    const farmIds = farmIdsOf(request);
    const isAscending = query.get('order') === 'asc';
    return paged(
      ledger()
        .filter((event) => farmIds.includes(event.farmId) && matchesFilters(event, query))
        .toSorted((a, b) => {
          const order =
            b.businessDate.localeCompare(a.businessDate) || b.createdAt.localeCompare(a.createdAt);
          return isAscending ? -order : order;
        }),
      request,
    );
  }),

  // NOT IN BACKEND YET (AN-95): tab totals, year list, categories and the salary card figures.
  http.get(`${v1}/finance/summary`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const query = params(request);
    const farmIds = farmIdsOf(request);
    const kind = query.get('kind');
    const year = query.get('year') === 'all' ? null : query.get('year');
    const ofKind = ledger().filter(
      (event) => farmIds.includes(event.farmId) && (!kind || event.kind === kind),
    );
    const confirmed = ofKind.filter((event) => event.status === 'CONFIRMED');
    const sum = (rows: FinanceEvent[], pick: (event: FinanceEvent) => number) =>
      rows.reduce((total, event) => total + pick(event), 0);
    const today = todayIso();
    const month = today.slice(0, 7);
    const thisYear = today.slice(0, 4);
    const usedCategories = new Set(ofKind.map((event) => event.categoryId));
    const staff = EMPLOYEES.filter(
      (person) => farmIds.includes(person.farmId) && person.active && person.payMode === 'MONTHLY',
    );
    const calculatedCount = ofKind.filter(
      (event) =>
        event.sourceModule === 'SALARY' &&
        event.status === 'CONFIRMED' &&
        event.businessDate.startsWith(month),
    ).length;
    return ok({
      yearTotal: sum(
        confirmed.filter((event) => !year || event.businessDate.startsWith(year)),
        (event) => event.amount,
      ),
      year,
      years: [...new Set([thisYear, ...confirmed.map((event) => event.businessDate.slice(0, 4))])]
        .toSorted()
        .reverse(),
      total: sum(confirmed, (event) => event.amount),
      openTotal: sum(
        ofKind.filter((event) => isOpen(event) && matchesFilters(event, query)),
        (event) => event.openAmount ?? 0,
      ),
      count: ofKind.filter((event) => matchesFilters(event, query)).length,
      categories: FINANCE_CATEGORIES.filter((item) => usedCategories.has(item.id)),
      salary: {
        month,
        staffCount: staff.length,
        calculatedCount,
        leftCount: Math.max(0, staff.length - calculatedCount),
      },
    });
  }),

  // NOT IN BACKEND YET (AN-96): one call for «Veriləcəklər» (today three: `/balances?side=`, `/wages`, `/employees`).
  // The mock covers party debts only; wage and employee debts arrive with the payments phase.
  http.get(`${v1}/balances/payables/summary`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const top = Number(params(request).get('top') ?? 5);
    const rows = payables(request).toSorted((a, b) => b.amount - a.amount);
    const rest = rows.slice(top);
    return ok({
      total: rows.reduce((sum, row) => sum + row.amount, 0),
      top: rows.slice(0, top),
      rest: { count: rest.length, amount: rest.reduce((sum, row) => sum + row.amount, 0) },
    });
  }),

  http.get(`${v1}/balances/payables`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const q = params(request).get('q')?.trim().toLocaleLowerCase('az') ?? '';
    return paged(
      payables(request)
        .filter((row) => !q || row.payeeName.toLocaleLowerCase('az').includes(q))
        .toSorted((a, b) => b.amount - a.amount),
      request,
    );
  }),
];
