import { http } from 'msw';
import type { Role } from '@/features/auth';
import { cashbookKindSchema, type CashbookRow } from '@/features/finance';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { EMPLOYEES } from '../fieldWork';
import { cashBalance, FINANCE_CATEGORIES } from '../finance';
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
        description: withDoc(
          `${item.kind === 'CAPEX' ? 'Sərmayə' : isIncome ? 'Satış' : 'Məsrəf'} — ${category}${party ? ` · ${party}` : ''}`,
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
];
