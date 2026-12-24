import { z } from 'zod';
import { employeeSchema } from '@/features/field-work';
import { partySchema } from '@/features/registry';
import {
  ALL_FARMS_ID,
  apiAllPages,
  apiCommand,
  apiPage,
  apiPageWith,
  apiRequest,
  farmScopeQuery,
  isApiError,
  queryRoots,
  signalOption,
  type ApiBody,
  type ApiQuery,
} from '@/shared/api';
import {
  balanceSummarySchema,
  crewBalanceRowSchema,
  employeeBalanceDetailSchema,
  employeeBalanceRowSchema,
  openCreditSchema,
  partyBalanceDetailSchema,
  partyBalanceRowSchema,
  partyDuesSchema,
  payrollTodaySchema,
  salaryPendingSchema,
  wageDebtSchema,
  interFarmSchema,
  purchaseLotSchema,
  shipmentCardSchema,
  storageLotCardSchema,
  storageLotListSchema,
  storageLotOptionsSchema,
  storageLotPreviewSchema,
  shipmentListSchema,
  damageJournalRowSchema,
  damageSummarySchema,
  damageTotalsSchema,
  writeOffPreviewSchema,
  capexSummarySchema,
  incomePreviewSchema,
  mayaCategoriesSchema,
  mayaForecastFiguresSchema,
  mayaForecastSavedSchema,
  mayaOverviewSchema,
  mayaShareMetaSchema,
  mayaShareSchema,
  incomeSummarySchema,
  productBalanceSchema,
  seasonForecastSchema,
  seasonIncomeSchema,
  seasonMayaSchema,
  cashBalanceSchema,
  cashPersonSchema,
  cashTotalSchema,
  cashbookRowSchema,
  cashbookSummarySchema,
  fieldMaterialSchema,
  cashOperationPreviewSchema,
  cashCountPreviewSchema,
  cashCountSchema,
  expensePreviewSchema,
  cashOperationSchema,
  openingBalanceSchema,
  expenseDetailSchema,
  expenseSummarySchema,
  finCategorySchema,
  finEventSchema,
  recordListMetaSchema,
  recordVarietySchema,
  paymentPreviewSchema,
  paymentSchema,
  salaryBookingSchema,
  salaryMetaSchema,
  salaryPreviewSchema,
  salaryRowSchema,
  voidedRecordSchema,
  voidCheckSchema,
} from '../schemas';
import type {
  CashCountRequest,
  CashDirection,
  VoidRequest,
  PurchaseLotRequest,
  ShipmentCard,
  ShipmentFilters,
  StorageLotFilters,
  StorageLotPreviewRequest,
  StorageLotRequest,
  DamageCancel,
  DamageValueBody,
  WriteOffFilters,
  WriteOffPreviewRequest,
  WriteOffRequest,
  SalaryMonth,
  SalaryPreviewRequest,
  SalaryRequest,
  MayaFilters,
  MayaForecastRequest,
  MayaShare,
  MayaShareMeta,
  AgeBucket,
  Aging,
  BalanceFilters,
  BalanceList,
  BalanceRow,
  BalancePartyType,
  PartyBalance,
  PayeeItem,
  PayPeriod,
  CashbookFilters,
  CashOperationPreviewRequest,
  CashOperationRequest,
  OpeningBalanceCancel,
  OpeningBalanceRequest,
  ExpenseFilters,
  ExpenseGroup,
  ExpensePreviewRequest,
  ExpenseRequest,
  FinanceKind,
  IncomePreviewRequest,
  IncomeRequest,
  PaymentPreviewRequest,
  PaymentRequest,
  SaleFilters,
  SaleRequest,
  SaleSort,
  ExpenseState,
  FinEvent,
  RecordListMeta,
} from '../types';

/** Farm of the request; null = «Bütün bağlar»: `farmId=all`, every farm of the user's scope (AN-117, owner Q446 a). */
type FarmScope = string | null;

/** Göndərmələr shows 20 loads a page (P:12356). */
export const SHIPMENT_PAGE = 20;

/** Məsrəf groups open with 10 rows each and grow by 25 («Daha N göstər», QS-064, P:9037-9040). */
export const EXPENSE_FIRST = 10;
export const EXPENSE_MORE = 25;

/** The prototype lists every Sərmayə and sale row (P:3169, P:1496); the backend pages: «Daha N göstər» past this. */
export const LONG_LIST_FIRST = 100;
/**
 * The system categories only the backend books to (the monthly salary `MW-`, a purchased lot): never a picker option,
 * as before the registry read (the mock's SYSTEM rows, owner Q281).
 */
const BOOKED_ONLY = new Set(['MONTHLY_SALARY', 'PURCHASED_GOODS']);

/** The backend's largest page (openapi `limit` ≤ 100): a list reads as many pages as its shown rows need. */
export const RECORD_PAGE = 100;

/** The prototype shows the newest 25 movements and says how many older ones are left (P:9214, P:9225). */
export const CASHBOOK_LIMIT = 25;
/** The cashbook search's shortest `q` (openapi minLength 2): one letter searches nothing (Q508 a precedent). */
export const CASHBOOK_SEARCH_MIN = 2;

export const financeKeys = {
  all: queryRoots.finance,
  farm: (farmId: FarmScope) => [...financeKeys.all, farmId] as const,
  /** Every box of the user (one read for every farm scope). */
  cash: () => [...financeKeys.all, 'cash'] as const,
  cashTotal: () => [...financeKeys.all, 'cash-total'] as const,
  hasOpening: (farmId: string) => [...financeKeys.farm(farmId), 'has-opening'] as const,
  cashPersons: (farmId: string, direction: CashDirection) =>
    [...financeKeys.farm(farmId), 'cash-persons', direction] as const,
  cashbook: (farmId: FarmScope, filters: CashbookFilters) =>
    [...financeKeys.farm(farmId), 'cashbook', filters] as const,
  cashbookSummary: (farmId: FarmScope, filters: CashbookFilters) =>
    [...financeKeys.farm(farmId), 'cashbook-summary', filters] as const,
  balanceSummary: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'balance-summary'] as const,
  interFarm: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'inter-farm'] as const,
  openingBalances: (farmId: string) => [...financeKeys.farm(farmId), 'opening-balances'] as const,
  fieldMaterials: (parcelId: string) => [...financeKeys.all, 'field-materials', parcelId] as const,
  writeOffPreview: (body: WriteOffPreviewRequest) =>
    [...financeKeys.farm(body.farmId), 'write-off-preview', body] as const,
  writeOffs: (farmId: FarmScope, filters: WriteOffFilters) =>
    [...financeKeys.farm(farmId), 'write-offs', filters] as const,
  writeOffTotals: (farmId: FarmScope, filters: WriteOffFilters) =>
    [...financeKeys.farm(farmId), 'write-off-totals', filters] as const,
  writeOffSummary: (farmId: FarmScope) =>
    [...financeKeys.farm(farmId), 'write-off-summary'] as const,
  shipments: (farmId: FarmScope, filters: ShipmentFilters, limit: number) =>
    [...financeKeys.farm(farmId), 'shipments', filters, limit] as const,
  today: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'today'] as const,
  /** One read per side: the chips and the sort pick from it (Q555 a). */
  balances: (farmId: FarmScope, side: BalanceFilters['side']) =>
    [...financeKeys.farm(farmId), 'balances', side] as const,
  partyBalance: (farmId: string, partyId: string) =>
    [...financeKeys.farm(farmId), 'party-balance', partyId] as const,
  payeeItems: (farmId: string, partyType: BalancePartyType, partyId: string) =>
    [...financeKeys.farm(farmId), 'payee-items', partyType, partyId] as const,
  paymentPreview: (body: PaymentPreviewRequest) =>
    [...financeKeys.farm(body.farmId), 'payment-preview', body] as const,
  cashOperationPreview: (body: CashOperationPreviewRequest) =>
    [...financeKeys.farm(body.farmId), 'cash-operation-preview', body] as const,
  cashCountPreview: (body: { farmId: string; countedAmount: number | undefined }) =>
    [...financeKeys.farm(body.farmId), 'cash-count-preview', body] as const,
  expensePreview: (body: ExpensePreviewRequest) =>
    [...financeKeys.farm(body.farmId), 'expense-preview', body] as const,
  /** `pages`: how many pages of 100 the shown rows need («Daha N göstər» past 100 reads page 2). */
  expenses: (
    farmId: FarmScope,
    kind: FinanceKind,
    group: ExpenseGroup,
    filters: ExpenseFilters,
    pages: number,
  ) => [...financeKeys.farm(farmId), 'expenses', kind, group, filters, pages] as const,
  expenseSummary: (farmId: FarmScope, year: string) =>
    [...financeKeys.farm(farmId), 'expense-summary', year] as const,
  mayaOverview: (farmId: FarmScope, seasons: readonly string[]) =>
    [...financeKeys.farm(farmId), 'maya-overview', seasons] as const,
  seasonMaya: (farmId: string, seasonId: string) =>
    [...financeKeys.farm(farmId), 'maya', seasonId] as const,
  mayaForecast: (farmId: string, seasonId: string) =>
    [...financeKeys.farm(farmId), 'maya-forecast', seasonId] as const,
  mayaExplain: (farmId: string, seasonId: string, filters: MayaFilters, pages: number) =>
    [...financeKeys.farm(farmId), 'maya-explain', seasonId, filters, pages] as const,
  mayaForecastPreview: (body: MayaForecastRequest) =>
    [...financeKeys.all, 'maya-forecast-preview', body] as const,
  mayaCategories: (farmId: string, seasonId: string, filters: Omit<MayaFilters, 'categoryId'>) =>
    [...financeKeys.farm(farmId), 'maya-categories', seasonId, filters] as const,
  incomePreview: (body: IncomePreviewRequest) =>
    [...financeKeys.farm(body.farmId), 'income-preview', body] as const,
  incomeSummary: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'income-summary'] as const,
  seasonIncome: (farmId: string, seasonId: string) =>
    [...financeKeys.farm(farmId), 'income-summary', seasonId] as const,
  productBalance: (farmId: string, seasonId: string) =>
    [...financeKeys.farm(farmId), 'product-balance', seasonId] as const,
  sales: (farmId: FarmScope, filters: SaleFilters, sort: SaleSort, pages: number) =>
    [...financeKeys.farm(farmId), 'sales', filters, sort, pages] as const,
  otherIncome: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'other-income'] as const,
  capexSummary: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'capex-summary'] as const,
  categories: (farmId: FarmScope, kind: FinanceKind | 'INCOME' | 'OTHER_INCOME') =>
    [...financeKeys.farm(farmId), 'categories', kind] as const,
  /** The catalogues a farm's records are named from (D-j3). */
  recordNames: (farmId: string) => [...financeKeys.farm(farmId), 'record-names'] as const,
  expenseDetails: [...queryRoots.finance, 'expense-detail'] as const,
  expenseDetail: (id: string) => [...financeKeys.expenseDetails, id] as const,
  shipmentCard: (id: string) => [...financeKeys.all, 'shipment-card', id] as const,
  storageLots: (farmId: FarmScope, filters: StorageLotFilters) =>
    [...financeKeys.farm(farmId), 'storage-lots', filters] as const,
  /** Every purchase lot of the scope, every page (owner Q567 a). */
  purchaseLots: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'purchase-lots'] as const,
  storageLot: (id: string) => [...financeKeys.all, 'storage-lot', id] as const,
  purchaseLot: (id: string) => [...financeKeys.all, 'purchase-lot', id] as const,
  storageLotOptions: (farmId: string) =>
    [...financeKeys.farm(farmId), 'storage-lot-options'] as const,
  storageLotPreview: (body: StorageLotPreviewRequest) =>
    [...financeKeys.farm(body.farmId), 'storage-lot-preview', body] as const,
  salaries: (farmId: FarmScope, month: string) =>
    [...financeKeys.farm(farmId), 'salaries', month] as const,
  salaryPreview: (body: SalaryPreviewRequest) =>
    [...financeKeys.all, 'salary-preview', body] as const,
};

/**
 * The record list filters on the wire (openapi `FinEventListQueryDTO` + the pending keys, owner rule «frontend logic
 * first»): the declared keys where they say the same thing, the pending ones else (BR-63; the real backend refuses a
 * request with one, `BE:src/app.module.ts:119-124`).
 */
type EventQuery = Omit<
  ApiQuery<'/v1/finance/events', 'get'>,
  'farmId' | 'page' | 'limit' | 'state'
> & {
  /** «Ödəniləsilər» / the rest (owner Q558 re-decided b). */
  group?: 'PAYABLE' | 'REST';
  /** A state that needs what is still open: OWED (fully), PARTIAL, PAID with the settled ones (Q558 b). */
  state?: ExpenseState;
  /** Search, sales channel, column sort (owner Q559 re-decided b). */
  q?: string;
  channel?: 'LOCAL' | 'EXPORT';
  sort?: string;
  order?: 'asc' | 'desc';
};

/** A state chip: «Ləğv» and «Köhnə qeyd» are the DTO's `status` / `payment`; the rest need the pending `state`. */
const stateQuery = (state: ExpenseState | null): EventQuery =>
  state === 'VOID'
    ? { status: 'VOID' }
    : state === 'RETRO'
      ? { payment: 'RETRO', status: 'CONFIRMED' }
      : state
        ? { state }
        : {};

/** The search of the record and shipment lists starts at 2 letters (openapi minLength 2): one letter is a 422. */
const RECORD_SEARCH_MIN = 2;

export function expenseEventQuery(
  kind: FinanceKind,
  group: ExpenseGroup,
  filters: ExpenseFilters,
): EventQuery {
  return {
    kind,
    ...(group === 'ALL' ? {} : { group }),
    ...(filters.q.length >= RECORD_SEARCH_MIN ? { q: filters.q } : {}),
    ...stateQuery(filters.state),
    ...(filters.categoryIds ? { categoryId: filters.categoryIds } : {}),
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
  };
}

export function saleEventQuery(filters: SaleFilters, sort: SaleSort): EventQuery {
  return {
    kind: 'INCOME',
    ...(filters.q.length >= RECORD_SEARCH_MIN ? { q: filters.q } : {}),
    ...(filters.channel ? { channel: filters.channel } : {}),
    ...(filters.payment ? { payment: filters.payment } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
    ...(sort ? { sort: sort.key, order: sort.order } : {}),
  };
}

const AGING_KEYS: Record<AgeBucket, keyof Aging> = {
  AGE_0_30: 'age0To30',
  AGE_31_60: 'age31To60',
  AGE_61_90: 'age61To90',
  AGE_OVER_90: 'ageOver90',
};
const OLDEST_FIRST: readonly AgeBucket[] = ['AGE_OVER_90', 'AGE_61_90', 'AGE_31_60', 'AGE_0_30'];
/** The oldest age a receivable still has open (a label of the backend's `aging`, no figure). */
const oldestAge = (aging: Aging | null) =>
  aging ? (OLDEST_FIRST.find((bucket) => aging[AGING_KEYS[bucket]] > 0) ?? null) : null;

/** A pending read (D-j6): the backend lacks the route (404) or matches it as another one (422). */
const isMissingRead = (error: unknown) =>
  isApiError(error) && (error.status === 404 || error.status === 422);

/**
 * The load card as the screen reads it: the backend figures as sent, the margin's basis points as a percent (a format),
 * and its cost lines. A closed card has none: its one production row is the backend's `productionCost`.
 */
function loadCard(card: z.infer<typeof shipmentCardSchema>, farmId: string): ShipmentCard {
  return {
    id: card.saleId,
    farmId,
    docNo: card.docNo,
    quantityGram: card.weightGram,
    revenue: card.revenue,
    fullCost: card.fullCost,
    net: card.net,
    marginPercent: card.marginBp === null ? null : card.marginBp / 100,
    isComplete: card.costKnown,
    lines: card.lines ?? [
      { kind: 'PRODUCTION', rateE4: null, amount: card.productionCost, isRest: false },
    ],
    fullPerKgE4: card.fullPerKgE4,
    revenuePerKgE4: card.revenuePerKgE4,
    netPerKgE4: card.netPerKgE4,
    costCategoryId: card.costCategoryId,
    reminderDays: card.reminderDays,
    ageDays: card.ageDays,
    isOverdue: card.overdue,
    closed: card.closed ? { closedAt: card.closedAt, closedByName: card.closedByName } : null,
  };
}

/**
 * The rows of one side as the screens filter them (owner Q555 a): the type and age chips and the sort pick from the
 * rows read, the strip takes the first `limit`; how many are left and their sum are not the backend's (BR-62).
 */
export function pickBalances(rows: BalanceRow[], filters: BalanceFilters): BalanceList {
  const shown = rows
    .filter((row) => !filters.types?.length || filters.types.includes(row.partyType))
    .filter((row) => !filters.bucket || (row.aging?.[AGING_KEYS[filters.bucket]] ?? 0) > 0);
  const sorted =
    filters.sort === 'date'
      ? shown.toSorted((a, b) => (b.lastMovementDate ?? '').localeCompare(a.lastMovementDate ?? ''))
      : shown.toSorted((a, b) => b.amount - a.amount);
  const items = filters.limit ? sorted.slice(0, filters.limit) : sorted;
  return {
    items,
    types: [...new Set(rows.map((row) => row.partyType))],
    more: items.length < sorted.length,
  };
}

/** Only the filters that are set: an empty one is «all». */
// `season`: the closed seasons the Maya rows show instead of the open ones (AN-173, comma separated).
const mayaQuery = (
  farmId: FarmScope,
  filters: Record<string, string>,
  seasons: readonly string[],
) => ({
  ...farmScopeQuery(farmId),
  ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)),
  ...(seasons.length ? { season: seasons.join(',') } : {}),
});

const damageQuery = (farmId: FarmScope, filters: WriteOffFilters) => ({
  ...farmScopeQuery(farmId),
  ...(filters.category ? { category: filters.category } : {}),
  ...(filters.q ? { q: filters.q } : {}),
  ...(filters.from ? { from: filters.from } : {}),
  ...(filters.to ? { to: filters.to } : {}),
});

/** Xərc-izahat shares per page: the backend maximum (openapi `limit` ≤ 100). */
const MAYA_SHARE_PAGE = 100;

export const financeApi = {
  /** Every box the user covers (openapi: no query); the screens keep the farms they show. */
  cash: (signal?: AbortSignal) =>
    apiRequest('/accounts/cash', z.array(cashBalanceSchema), signalOption(signal)),
  /** «Ümumi kassa qalığı» of «Bütün bağlar» (owner Q550 a): the dashboard's sum of the same boxes. */
  cashTotal: (signal?: AbortSignal) =>
    apiRequest('/dashboard/summary', cashTotalSchema, {
      query: { farmId: ALL_FARMS_ID } satisfies ApiQuery<'/v1/dashboard/summary', 'get'>,
      ...signalOption(signal),
    }),
  /** The newest page; `q` from 2 letters (openapi minLength 2); `kind` is pending (owner Q551 re-decided b, BR-63). */
  cashbook: (farmId: FarmScope, filters: CashbookFilters, signal?: AbortSignal) =>
    apiPage('/accounts/cashbook', cashbookRowSchema, {
      query: {
        ...farmScopeQuery(farmId),
        page: 1,
        limit: CASHBOOK_LIMIT,
        ...(filters.q.length >= CASHBOOK_SEARCH_MIN ? { q: filters.q } : {}),
        ...(filters.kind ? { kind: filters.kind } : {}),
      } satisfies Omit<ApiQuery<'/v1/accounts/cashbook', 'get'>, 'farmId'> & {
        farmId: string;
        kind?: string;
      },
      ...signalOption(signal),
    }),
  /** A live `OPENING` of the box (one a farm, FN-h): the drawer offers «Açılış qalığı» until it has one (Q52 a). */
  hasOpening: async (farmId: string, signal?: AbortSignal) => {
    const page = await apiPage('/cash-operations', cashOperationSchema, {
      query: {
        farmId,
        op: 'OPENING',
        status: 'CONFIRMED',
        page: 1,
        limit: 1,
      } satisfies ApiQuery<'/v1/cash-operations', 'get'>,
      ...signalOption(signal),
    });
    return page.meta.total > 0;
  },
  /**
   * Who may pay out of (OUT) or take into (IN) the farm's box: its employees with the owner's grant and the system users
   * (owners always, others with the grant), one list (OQ2 §49 Y5, Q512 a, Q63 b). A transfer's sender is a system user.
   */
  cashPersons: async (farmId: string, direction: CashDirection, signal?: AbortSignal) => {
    const [employees, users] = await Promise.all([
      apiAllPages(
        '/employees',
        employeeSchema,
        { farmId, active: 'true', cashDirection: direction },
        signal,
      ),
      apiAllPages('/users/cash-persons', cashPersonSchema, { farmId, direction }, signal),
    ]);
    return { employees: employees.map(({ id, name }) => ({ id, name })), users };
  },
  /** ÖD strip sum (pending BR-63, AN-105): the same filters as the cashbook. */
  cashbookSummary: (farmId: FarmScope, filters: CashbookFilters, signal?: AbortSignal) =>
    apiRequest('/accounts/cashbook/summary', cashbookSummarySchema, {
      query: {
        ...farmScopeQuery(farmId),
        ...(filters.q.length >= CASHBOOK_SEARCH_MIN ? { q: filters.q } : {}),
        ...(filters.kind ? { kind: filters.kind } : {}),
      },
      ...signalOption(signal),
    }),
  /** openapi `GET /v1/finance/damage-journal` every page, newest first; empty filters are left out. */
  writeOffs: (farmId: FarmScope, filters: WriteOffFilters, signal?: AbortSignal) =>
    apiAllPages(
      '/finance/damage-journal',
      damageJournalRowSchema,
      damageQuery(farmId, filters) satisfies ApiQuery<'/v1/finance/damage-journal', 'get'>,
      signal,
    ),
  /** openapi `GET /v1/finance/damage-journal/totals`: the stat cards and month headers, the list's filters. */
  writeOffTotals: (farmId: FarmScope, filters: WriteOffFilters, signal?: AbortSignal) =>
    apiRequest('/finance/damage-journal/totals', damageTotalsSchema, {
      query: damageQuery(farmId, filters) satisfies ApiQuery<
        '/v1/finance/damage-journal/totals',
        'get'
      >,
      ...signalOption(signal),
    }),
  /** openapi `GET /v1/finance/damage-journal/summary`: the farm's rows per category × source (the chips). */
  writeOffSummary: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/finance/damage-journal/summary', z.array(damageSummarySchema), {
      query: farmScopeQuery(farmId) satisfies ApiQuery<'/v1/finance/damage-journal/summary', 'get'>,
      ...signalOption(signal),
    }),
  /** Göndərmələr; an empty season and a search under 2 letters are left out. */
  shipments: (farmId: FarmScope, filters: ShipmentFilters, limit: number, signal?: AbortSignal) =>
    apiRequest('/finance/shipments', shipmentListSchema, {
      query: {
        ...farmScopeQuery(farmId),
        status: filters.status,
        ...(filters.season ? { season: filters.season } : {}),
        ...(filters.q.length >= RECORD_SEARCH_MIN ? { q: filters.q } : {}),
        limit: String(limit),
      },
      ...signalOption(signal),
    }),
  /** The own-harvest lots and the count over every lot; an empty filter is left out. */
  storageLots: (farmId: FarmScope, filters: StorageLotFilters, signal?: AbortSignal) =>
    apiRequest('/finance/storage-lots', storageLotListSchema, {
      query: {
        ...farmScopeQuery(farmId),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.q ? { q: filters.q } : {}),
      },
      ...signalOption(signal),
    }),
  /** The own-lot form's products and sorts by id and the orchard's warning days. */
  storageLotOptions: (farmId: string, signal?: AbortSignal) =>
    apiRequest('/finance/storage-lots/options', storageLotOptionsSchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  /** The lot form's figures, by ids. */
  storageLotPreview: (body: StorageLotPreviewRequest, signal?: AbortSignal) =>
    apiRequest('/finance/storage-lots/preview', storageLotPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** An own-harvest lot. */
  createStorageLot: (body: StorageLotRequest) =>
    apiRequest('/finance/storage-lots', z.object({ id: z.string(), docNo: z.string() }), {
      method: 'POST',
      body,
    }),
  /** Sahib only; a lot of either source, its farm named like every void (D-j2). */
  closeStorageLot: (id: string, farmId: string) =>
    apiCommand(`/finance/storage-lots/${encodeURIComponent(id)}/close`, {
      method: 'POST',
      body: { farmId },
    }),
  /** Sahib only, with a reason. */
  reopenStorageLot: (id: string, farmId: string, reason: string) =>
    apiRequest(
      `/finance/storage-lots/${encodeURIComponent(id)}/reopen`,
      // Whether the closing's Ziyan row was removed (P:12292 `zyGone`).
      z.object({ writeOffRemoved: z.boolean() }),
      { method: 'POST', body: { farmId, reason } },
    ),
  /** An own-harvest lot's card on the list row's farm, as the purchase card (FF-g-4). */
  storageLot: (id: string, farmId: string, signal?: AbortSignal) =>
    apiRequest(`/finance/storage-lots/${encodeURIComponent(id)}`, storageLotCardSchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  /** openapi `GET /v1/finance/lots` every page: the purchase lots of the scope (owner Q567 a). */
  purchaseLots: (farmId: FarmScope, signal?: AbortSignal) =>
    apiAllPages(
      '/finance/lots',
      purchaseLotSchema,
      farmScopeQuery(farmId) satisfies Pick<ApiQuery<'/v1/finance/lots', 'get'>, 'farmId'>,
      signal,
    ),
  /** openapi `GET /v1/finance/lots/{id}?farmId`: a purchase lot's card. */
  purchaseLot: (id: string, farmId: string, signal?: AbortSignal) =>
    apiRequest(`/finance/lots/${encodeURIComponent(id)}`, purchaseLotSchema, {
      query: { farmId } satisfies ApiQuery<'/v1/finance/lots/{id}', 'get'>,
      ...signalOption(signal),
    }),
  /** openapi `POST /v1/finance/lots`: a purchase lot and its expense in one write. */
  createPurchaseLot: (body: PurchaseLotRequest) =>
    apiRequest('/finance/lots', purchaseLotSchema, { method: 'POST', body }),
  /** openapi `POST /v1/finance/lots/{id}/cancel`: a bought lot and its expense go together; a sale's take holds it. */
  cancelPurchaseLot: (id: string, body: VoidRequest) =>
    apiRequest(`/finance/lots/${encodeURIComponent(id)}/cancel`, voidedRecordSchema, {
      method: 'POST',
      body: body satisfies ApiBody<'/v1/finance/lots/{id}/cancel', 'post'>,
    }),
  /** openapi `GET /v1/finance/sales/{id}/card?farmId`: a sale's load card. */
  shipmentCard: (id: string, farmId: string, signal?: AbortSignal) =>
    apiRequest(`/finance/sales/${encodeURIComponent(id)}/card`, shipmentCardSchema, {
      query: { farmId } satisfies ApiQuery<'/v1/finance/sales/{id}/card', 'get'>,
      ...signalOption(signal),
    }).then((card) => loadCard(card, farmId)),
  /** openapi `PUT /v1/finance/sales/{id}/reminder`: an open load's reminder days. */
  setShipmentReminder: (id: string, farmId: string, days: number) =>
    apiCommand(`/finance/sales/${encodeURIComponent(id)}/reminder`, {
      method: 'PUT',
      body: { farmId, days } satisfies ApiBody<'/v1/finance/sales/{id}/reminder', 'put'>,
    }),
  /** openapi `POST /v1/finance/sales/{id}/close`: Sahib only. */
  closeShipment: (id: string, farmId: string) =>
    apiCommand(`/finance/sales/${encodeURIComponent(id)}/close`, {
      method: 'POST',
      body: { farmId } satisfies ApiBody<'/v1/finance/sales/{id}/close', 'post'>,
    }),
  /** openapi `POST /v1/finance/sales/{id}/reopen`: Sahib only, with a reason. */
  reopenShipment: (id: string, farmId: string, reason: string) =>
    apiCommand(`/finance/sales/${encodeURIComponent(id)}/reopen`, {
      method: 'POST',
      body: { farmId, reason } satisfies ApiBody<'/v1/finance/sales/{id}/reopen', 'post'>,
    }),
  /** AN-87 (inferred path): the kvartal's field material. */
  fieldMaterials: (parcelId: string, signal?: AbortSignal) =>
    apiRequest(
      `/parcels/${encodeURIComponent(parcelId)}/field-materials`,
      z.array(fieldMaterialSchema),
      signalOption(signal),
    ),
  /** AN-110 (inferred path). */
  writeOffPreview: (body: WriteOffPreviewRequest, signal?: AbortSignal) =>
    apiRequest('/finance/write-offs/preview', writeOffPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /**
   * «+ Yeni qeyd»: openapi `POST /v1/finance/damage-entries` (a record by hand), `POST /v1/stock-disposals` (a store
   * material), or the pending field-material loss (BR-41). The answers are not read: the journal reads again.
   */
  createWriteOff: (request: WriteOffRequest) =>
    apiCommand(
      request.kind === 'entry'
        ? '/finance/damage-entries'
        : request.kind === 'disposal'
          ? '/stock-disposals'
          : '/finance/write-offs',
      { method: 'POST', body: request.body },
    ),
  /**
   * openapi `PUT /v1/finance/write-offs/{id}/value`: a value written later on any journal row; null clears that value
   * alone. The row is named by its key (`source`, `id`) and its farm: without `farmId` the backend answers 403.
   */
  setWriteOffValue: (id: string, body: DamageValueBody) =>
    apiCommand(`/finance/write-offs/${encodeURIComponent(id)}/value`, { method: 'PUT', body }),
  /**
   * Pending BR-149 (owner Q707 a, AN-378): a crew's own pay period over the farm's general one; the backend drops it
   * when it equals the general one. A category's own schedule (AN-254) still dates its wages.
   */
  setCrewPayPeriod: (categoryId: string, body: { farmId: string; period: PayPeriod }) =>
    apiCommand(`/worker-categories/${encodeURIComponent(categoryId)}/pay-period`, {
      method: 'PUT',
      body,
    }),
  /** openapi `POST /v1/finance/damage-entries/{id}/cancel`: a record by hand leaves the journal (the audit keeps it). */
  cancelWriteOff: (id: string, body: DamageCancel) =>
    apiCommand(`/finance/damage-entries/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
      body,
    }),
  /** Inter-farm NET debts (AN-102). */
  interFarm: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/inter-farm', interFarmSchema, {
      query: farmScopeQuery(farmId),
      ...signalOption(signal),
    }),
  /** Section totals and receivable aging (pending BR-62, AN-104): a 404 / 422 shows «—» (D-j6). */
  balanceSummary: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/balances/summary', balanceSummarySchema, {
      query: farmScopeQuery(farmId),
      ...signalOption(signal),
    }),
  /**
   * «Bu gün» (owner Q557 a): the wages and salaries due by the farm's today (`/finance/payroll-today`), the open credits
   * due today or late (`/balances/nisye`), the salary months not booked yet (`/finance/salaries/pending`) and the
   * parties' dues (pending `/balances/today`, owner Q596 b, BR-62; a 404 / 422 lists none). The salary months are a
   * salaries read (Sahib, Mühasib; BE `rbac-matrix.ts` SALARIES): another role does not ask (BW8j7, J7-15).
   */
  today: async (farmId: FarmScope, readsSalaries: boolean, signal?: AbortSignal) => {
    const scope = farmScopeQuery(farmId);
    const [payroll, credits, salaries, parties] = await Promise.all([
      apiRequest('/finance/payroll-today', payrollTodaySchema, {
        query: scope satisfies ApiQuery<'/v1/finance/payroll-today', 'get'>,
        ...signalOption(signal),
      }),
      apiAllPages('/balances/nisye', openCreditSchema, scope, signal),
      readsSalaries
        ? apiAllPages(
            '/finance/salaries/pending',
            salaryPendingSchema,
            { ...scope, dueOnly: 'true' },
            signal,
          )
        : [],
      apiRequest('/balances/today', partyDuesSchema, {
        query: scope,
        ...signalOption(signal),
      }).catch((error: unknown) => {
        if (isMissingRead(error)) return { payables: [] };
        throw error;
      }),
    ]);
    return {
      payroll,
      credits: credits.filter((item) => item.dueToday || item.overdueDays !== null),
      salaries,
      parties: parties.payables,
    };
  },
  /**
   * One side of the balances: the parties (`GET /v1/balances`, every page), the monthly employees
   * (`/balances/employees`; one holding an advance is a receivable) and the crews by category (pending BR-78; a 404
   * lists none). Signed `balance`: positive = the farm owes.
   */
  balances: async (
    farmId: FarmScope,
    side: BalanceFilters['side'],
    signal?: AbortSignal,
  ): Promise<BalanceRow[]> => {
    const scope = farmScopeQuery(farmId);
    const owes = side === 'PAYABLE';
    const onSide = (balance: number) => (owes ? balance > 0 : balance < 0);
    const [parties, people, crews] = await Promise.all([
      apiAllPages('/balances', partyBalanceRowSchema, { ...scope, side }, signal),
      apiAllPages('/balances/employees', employeeBalanceRowSchema, scope, signal),
      apiRequest('/balances/wages/categories', z.array(crewBalanceRowSchema), {
        query: scope,
        ...signalOption(signal),
      }).catch((error: unknown) => {
        if (isMissingRead(error)) return [];
        throw error;
      }),
    ]);
    const farmOf = (id: string | undefined) => id ?? farmId ?? '';
    const row = (
      seed: Partial<BalanceRow> &
        Pick<BalanceRow, 'partyId' | 'partyName' | 'partyType' | 'amount'>,
    ) => ({
      farmId: farmOf(undefined),
      farmName: '',
      lastMovementDate: null,
      ageBucket: null,
      aging: null,
      overdueDays: null,
      openCount: null,
      schedule: null,
      ...seed,
    });
    return [
      ...parties.map((item) =>
        row({
          partyId: item.partyId,
          partyName: item.name,
          partyType: item.type,
          farmId: farmOf(item.farmId),
          amount: Math.abs(item.balance),
          lastMovementDate: item.lastMovementDate ?? null,
          ageBucket: oldestAge(item.aging),
          aging: item.aging,
          overdueDays: item.overdueDays,
          openCount: item.openCount,
        }),
      ),
      ...people
        // Who and how much are left out for a reader without the farm's salaries (OQ2 §77.1): nothing to list or pay.
        .flatMap((item) =>
          item.employeeId !== undefined && item.balance !== undefined && onSide(item.balance)
            ? [{ ...item, employeeId: item.employeeId, balance: item.balance }]
            : [],
        )
        .map((item) =>
          row({
            partyId: item.employeeId,
            partyName: [item.name, item.surname].filter(Boolean).join(' '),
            partyType: 'EMPLOYEE',
            farmId: farmOf(item.farmId),
            amount: Math.abs(item.balance),
          }),
        ),
      ...crews
        .filter((item) => onSide(item.balance))
        .map((item) =>
          row({
            partyId: item.categoryId,
            partyName: item.name,
            partyType: 'WORKER',
            farmId: farmOf(item.farmId),
            amount: Math.abs(item.balance),
            lastMovementDate: item.lastMovementDate,
            overdueDays: item.overdueDays,
            openCount: item.openCount,
            schedule: item.schedule,
            payPeriod: item.payPeriod,
          }),
        ),
    ];
  },
  /**
   * The party detail (`PartyBalanceDetailResponseDTO`): the debts on the balance's side with what is open, the opening
   * among them. Sales total, payments in, last movement and the advance block are pending extras (AN-104, AN-147).
   */
  partyBalance: async (farmId: string, partyId: string, signal?: AbortSignal) => {
    const data = await apiRequest(
      `/balances/${encodeURIComponent(partyId)}`,
      partyBalanceDetailSchema,
      {
        query: { farmId } satisfies ApiQuery<'/v1/balances/{partyId}', 'get'>,
        ...signalOption(signal),
      },
    );
    const owes = data.balance > 0;
    const covers = owes ? data.payables : data.receivables;
    const opening = covers.find((item) => item.kind === 'OPENING');
    const open = covers.filter((item) => item.open > 0);
    const balance: PartyBalance = {
      partyId: data.partyId,
      partyName: data.name,
      partyType: data.type,
      farmId,
      farmName: '',
      amount: Math.abs(data.balance),
      lastMovementDate: data.lastMovementDate ?? null,
      ageBucket: OLDEST_FIRST.find((bucket) => open.some((item) => item.bucket === bucket)) ?? null,
      opening: opening ? { amount: opening.amount, remaining: opening.open } : null,
      salesTotal: data.salesTotal ?? null,
      paymentsIn: data.paymentsIn ?? null,
      items: open.map((item) => ({
        id: item.id,
        kind:
          item.kind === 'OPENING'
            ? 'OPENING'
            : data.type === 'WORKER'
              ? 'WAGE'
              : owes
                ? 'EVENT'
                : 'SALE',
        docNo: item.docNo,
        businessDate: item.businessDate,
        dueDate: item.dueDate ?? null,
        description: item.description ?? '',
        quantityGram: item.quantityGram ?? null,
        remaining: item.open,
        overdueDays: item.overdueDays ?? null,
      })),
      advance: data.advance ?? null,
    };
    return balance;
  },
  /**
   * The open records a payment may pick: a party's debts (its detail), a crew's wages (`/balances/wages` rows of the
   * category, pending `categoryId` BR-78: none on today's backend) or an employee's salaries.
   */
  payeeItems: async (
    farmId: string,
    partyType: BalancePartyType,
    partyId: string,
    signal?: AbortSignal,
  ): Promise<PayeeItem[]> => {
    if (partyType === 'WORKER') {
      const wages = await apiAllPages('/balances/wages', wageDebtSchema, { farmId }, signal);
      return wages
        .filter((item) => item.categoryId === partyId && item.open > 0)
        .map((item) => ({
          id: item.eventId,
          kind: 'WAGE',
          docNo: item.docNo,
          businessDate: item.businessDate,
          dueDate: item.dueOn,
          description: item.description ?? '',
          quantityGram: null,
          remaining: item.open,
          overdueDays: item.overdueDays,
        }));
    }
    if (partyType === 'EMPLOYEE') {
      const data = await apiRequest(
        `/balances/employees/${encodeURIComponent(partyId)}`,
        employeeBalanceDetailSchema,
        { query: { farmId }, ...signalOption(signal) },
      );
      return data.salaries
        .filter((item) => item.open > 0)
        .map((item) => ({
          id: item.id,
          kind: 'SALARY',
          docNo: item.docNo,
          businessDate: item.businessDate,
          dueDate: null,
          description: '',
          quantityGram: null,
          remaining: item.open,
          overdueDays: null,
        }));
    }
    return (await financeApi.partyBalance(farmId, partyId, signal)).items;
  },
  /** AN-96 (inferred path). */
  paymentPreview: (body: PaymentPreviewRequest, signal?: AbortSignal) =>
    apiRequest('/payments/preview', paymentPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** A party pays on `/payments`, a crew on `/payments/wages`, a monthly employee on `/payments/employees`. */
  createPayment: (body: PaymentRequest) =>
    apiRequest(
      'categoryId' in body
        ? '/payments/wages'
        : 'employeeId' in body
          ? '/payments/employees'
          : '/payments',
      paymentSchema,
      { method: 'POST', body },
    ),
  /** AN-96 (inferred path). */
  cashOperationPreview: (body: CashOperationPreviewRequest, signal?: AbortSignal) =>
    apiRequest('/cash-operations/preview', cashOperationPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  cashCountPreview: (body: { farmId: string; countedAmount?: number }, signal?: AbortSignal) =>
    apiRequest('/cash-counts/preview', cashCountPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  createCashCount: (body: CashCountRequest) =>
    apiRequest('/cash-counts', cashCountSchema, { method: 'POST', body }),
  /** The void of a count (owner Q552 re-decided b). */
  voidCashCount: (id: string, body: VoidRequest) =>
    apiCommand(`/cash-counts/${encodeURIComponent(id)}/void`, { method: 'POST', body }),
  /** «+ İlkin qalıq» of one farm, every page, newest first (openapi); write; void with a reason. */
  openingBalances: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/finance/opening-balances', openingBalanceSchema, { farmId }, signal),
  createOpeningBalance: (body: OpeningBalanceRequest) =>
    apiRequest('/finance/opening-balances', openingBalanceSchema, { method: 'POST', body }),
  cancelOpeningBalance: (id: string, body: OpeningBalanceCancel) =>
    apiRequest(`/finance/opening-balances/${encodeURIComponent(id)}/cancel`, openingBalanceSchema, {
      method: 'POST',
      body,
    }),
  createCashOperation: (body: CashOperationRequest) =>
    apiRequest('/cash-operations', cashOperationSchema, { method: 'POST', body }),
  cancelCashOperation: (id: string, body: VoidRequest) =>
    apiRequest(`/cash-operations/${encodeURIComponent(id)}/cancel`, cashOperationSchema, {
      method: 'POST',
      body,
    }),
  /** AN-96 (inferred path). */
  expensePreview: (body: ExpensePreviewRequest, signal?: AbortSignal) =>
    apiRequest('/finance/events/preview', expensePreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** openapi `POST /v1/finance/events` (FN-4, PFn:78): answers `FinEventResponseDTO`. */
  createExpense: (body: ExpenseRequest) =>
    apiRequest('/finance/events', finEventSchema, { method: 'POST', body }),
  /**
   * Record rows, newest first (openapi `GET /v1/finance/events`): the first `pages` pages of 100, and the last page's
   * `meta` with the mock's list figures (BR-62 / BR-63). Every Məsrəf, Sərmayə and sale list reads here.
   */
  events: async (farmId: FarmScope, query: EventQuery, pages: number, signal?: AbortSignal) => {
    const items: FinEvent[] = [];
    let meta: RecordListMeta = {
      page: 1,
      limit: RECORD_PAGE,
      total: 0,
      totalCapped: false,
      sum: { groupTotal: null, matchedTotal: 0, scopeTotal: 0 },
    };
    for (let page = 1; page <= pages; page += 1) {
      const answer = await apiPageWith('/finance/events', finEventSchema, recordListMetaSchema, {
        query: { ...farmScopeQuery(farmId), ...query, page, limit: RECORD_PAGE },
        ...signalOption(signal),
      });
      items.push(...answer.items);
      meta = answer.meta;
      if (page * answer.meta.limit >= answer.meta.total) break;
    }
    return { items, meta };
  },
  /** The catalogues a farm's records are named from (D-j3); a list the role may not read names nothing. */
  recordNames: async (farmId: string, signal?: AbortSignal) => {
    const named = <T>(read: Promise<T[]>) =>
      read.catch((error: unknown) => {
        if (isApiError(error)) return [];
        throw error;
      });
    const [categories, parties, employees, payers, receivers, varieties] = await Promise.all([
      named(apiAllPages('/fin-categories', finCategorySchema, { farmId }, signal)),
      named(apiAllPages('/parties', partySchema, { farmId }, signal)),
      named(apiAllPages('/employees', employeeSchema, { farmId }, signal)),
      named(
        apiAllPages('/users/cash-persons', cashPersonSchema, { farmId, direction: 'OUT' }, signal),
      ),
      named(
        apiAllPages('/users/cash-persons', cashPersonSchema, { farmId, direction: 'IN' }, signal),
      ),
      named(apiAllPages('/varieties', recordVarietySchema, { farmId }, signal)),
    ]);
    return {
      categories,
      parties,
      persons: [...employees, ...payers, ...receivers].map(({ id, name }) => ({ id, name })),
      varieties,
    };
  },
  /** «Ümumi məsrəf» per calendar year, `year` = «all» for every year (AN-94, inferred path). */
  expenseSummary: (farmId: FarmScope, year: string, signal?: AbortSignal) =>
    apiRequest('/finance/summary', expenseSummarySchema, {
      query: { ...farmScopeQuery(farmId), kind: 'EXPENSE', year },
      ...signalOption(signal),
    }),
  /** The Maya overview (BR-64, AN-123; owner Q565 re-decided a); `seasons` AN-173. */
  mayaOverview: (farmId: FarmScope, seasons: readonly string[] = [], signal?: AbortSignal) =>
    apiRequest('/finance/maya/overview', mayaOverviewSchema, {
      query: mayaQuery(farmId, {}, seasons),
      ...signalOption(signal),
    }),
  /** openapi `GET /v1/finance/maya`: one season's figures (owner Q565 re-decided a). */
  seasonMaya: (farmId: string, seasonId: string, signal?: AbortSignal) =>
    apiRequest('/finance/maya', seasonMayaSchema, {
      query: { farmId, seasonId } satisfies ApiQuery<'/v1/finance/maya', 'get'>,
      ...signalOption(signal),
    }),
  /**
   * openapi `GET /v1/finance/maya/explain`, `pages` pages of 100 shares of one season's figure with the type, search and
   * category filters (owner Q566 re-decided b).
   */
  mayaExplain: async (
    farmId: string,
    seasonId: string,
    filters: MayaFilters,
    pages: number,
    signal?: AbortSignal,
  ) => {
    const shares: MayaShare[] = [];
    let meta: MayaShareMeta | null = null;
    for (let page = 1; page <= pages; page += 1) {
      const answer = await apiPageWith(
        '/finance/maya/explain',
        mayaShareSchema,
        mayaShareMetaSchema,
        {
          query: {
            ...mayaQuery(farmId, filters, []),
            seasonId,
            page,
            limit: MAYA_SHARE_PAGE,
          } satisfies ApiQuery<'/v1/finance/maya/explain', 'get'>,
          ...signalOption(signal),
        },
      );
      shares.push(...answer.items);
      meta = answer.meta;
      if (page * MAYA_SHARE_PAGE >= answer.meta.total) break;
    }
    return {
      shares,
      total: meta?.total ?? 0,
      recordCount: meta?.sum.recordCount ?? null,
      noHarvestCost: meta?.sum.noHarvestCost ?? null,
    };
  },
  /** openapi `GET /v1/finance/maya/forecast`: the season's kvartals with a forecast. */
  mayaForecast: (farmId: string, seasonId: string, signal?: AbortSignal) =>
    apiRequest('/finance/maya/forecast', seasonForecastSchema, {
      query: { farmId, seasonId } satisfies ApiQuery<'/v1/finance/maya/forecast', 'get'>,
      ...signalOption(signal),
    }),
  /** AN-125 (inferred path). */
  mayaForecastPreview: (body: MayaForecastRequest, signal?: AbortSignal) =>
    apiRequest('/finance/maya/forecast/preview', mayaForecastFiguresSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** openapi `PUT /v1/finance/maya/forecast`: null tons clear the forecast with its price. */
  saveMayaForecast: (body: ApiBody<'/v1/finance/maya/forecast', 'put'>) =>
    apiRequest('/finance/maya/forecast', mayaForecastSavedSchema, {
      method: 'PUT',
      body,
    }),
  /** openapi `GET /v1/finance/maya/categories` with the type and search filters (owner Q566 re-decided b). */
  mayaCategories: (
    farmId: string,
    seasonId: string,
    filters: Omit<MayaFilters, 'categoryId'>,
    signal?: AbortSignal,
  ) =>
    apiRequest('/finance/maya/categories', mayaCategoriesSchema, {
      query: {
        ...mayaQuery(farmId, filters, []),
        seasonId,
      } satisfies ApiQuery<'/v1/finance/maya/categories', 'get'>,
      ...signalOption(signal),
    }),
  /** AN-96 (inferred path). */
  incomePreview: (body: IncomePreviewRequest, signal?: AbortSignal) =>
    apiRequest('/finance/sales/preview', incomePreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /**
   * A sale goes to openapi `POST /v1/finance/sales`, income without a product to the pending `/finance/other-income`
   * (BR-65, AN-97); both answer `FinEventResponseDTO`.
   */
  createIncome: (body: SaleRequest | IncomeRequest) =>
    apiRequest('categoryId' in body ? '/finance/other-income' : '/finance/sales', finEventSchema, {
      method: 'POST',
      body,
    }),
  /** The farm totals of «Satış xülasəsi» and the Yerli / İxrac cards across seasons: read without `seasonId`. */
  incomeSummary: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/finance/income-summary', incomeSummarySchema, {
      query: farmScopeQuery(farmId),
      ...signalOption(signal),
    }),
  /** openapi `GET /v1/finance/income-summary`: one season's varieties and sale types. */
  seasonIncome: (farmId: string, seasonId: string, signal?: AbortSignal) =>
    apiRequest('/finance/income-summary', seasonIncomeSchema, {
      query: { farmId, seasonId } satisfies ApiQuery<'/v1/finance/income-summary', 'get'>,
      ...signalOption(signal),
    }),
  /** openapi `GET /v1/finance/product-balance`: «Məhsul qalığı — bu sezon», one season by variety id. */
  productBalance: (farmId: string, seasonId: string, signal?: AbortSignal) =>
    apiRequest('/finance/product-balance', productBalanceSchema, {
      query: { farmId, seasonId } satisfies ApiQuery<'/v1/finance/product-balance', 'get'>,
      ...signalOption(signal),
    }),
  /** «Xidmət / Digər gəlir» (owner Q560 a, AN-97): every live record on one page. */
  otherIncome: (farmId: FarmScope, signal?: AbortSignal) =>
    apiPageWith('/finance/other-income', finEventSchema, recordListMetaSchema, {
      query: farmScopeQuery(farmId),
      ...signalOption(signal),
    }),
  /** Sərmayə cards and category filter (AN-94, AN-113, inferred path). */
  capexSummary: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/finance/capex-summary', capexSummarySchema, {
      query: farmScopeQuery(farmId),
      ...signalOption(signal),
    }),
  /**
   * The live categories of the farms of one kind (openapi `GET /v1/fin-categories`, every page, never CHANNEL); the other
   * income takes the Gəlir ones but the crop sale (P:15342, AN-97).
   */
  categories: async (
    farmIds: readonly string[],
    kind: FinanceKind | 'INCOME' | 'OTHER_INCOME',
    signal?: AbortSignal,
  ) => {
    const type = kind === 'OTHER_INCOME' ? 'INCOME' : kind;
    const lists = await Promise.all(
      farmIds.map((farmId) =>
        apiAllPages(
          '/fin-categories',
          finCategorySchema,
          { farmId, type, active: 'true' } satisfies Omit<
            ApiQuery<'/v1/fin-categories', 'get'>,
            'active'
          > & { active: string },
          signal,
        ),
      ),
    );
    return lists
      .flat()
      .filter(
        (row) =>
          !(kind === 'OTHER_INCOME' && row.systemKey === 'CROP_SALES') &&
          !BOOKED_ONLY.has(row.systemKey ?? ''),
      );
  },
  /**
   * openapi `GET /v1/finance/salaries?farmId&month` (every page of 100): the staff count is `meta.total`, the booked /
   * left counts the pending meta keys (BR-69b, AN-126). «Bütün bağlar» sends `farmId=all` (owner Q446 a, BR-05): one sum
   * over farms would be a frontend figure (Q455 a).
   */
  salaries: async (
    farmId: FarmScope,
    month: string,
    signal?: AbortSignal,
  ): Promise<SalaryMonth> => {
    const rows: SalaryMonth['rows'] = [];
    for (let page = 1; ; page += 1) {
      const query = {
        ...farmScopeQuery(farmId),
        month,
        page,
        limit: RECORD_PAGE,
      } satisfies ApiQuery<'/v1/finance/salaries', 'get'>;
      const { items, meta } = await apiPageWith(
        '/finance/salaries',
        salaryRowSchema,
        salaryMetaSchema,
        {
          query,
          ...signalOption(signal),
        },
      );
      rows.push(...items);
      if (page * meta.limit >= meta.total) {
        return {
          staffCount: meta.total,
          calculatedCount: meta.calculatedCount ?? null,
          pendingCount: meta.pendingCount ?? null,
          rows,
        };
      }
    }
  },
  /** The record with its farm (openapi `farmId` required): the row's own farm. */
  expenseDetail: (id: string, farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest(`/finance/events/${encodeURIComponent(id)}`, expenseDetailSchema, {
      query: farmScopeQuery(farmId) satisfies ApiQuery<'/v1/finance/events/{id}', 'get'>,
      ...signalOption(signal),
    }),
  /**
   * AN-108 (inferred): 423 R-52 on the old or new date, 422 rule `date-after-payment`; answers the detail. The record's
   * farm goes with it, as every finance write (D-j2, FF-g-6).
   */
  setBusinessDate: (id: string, body: ApiBody<'/v1/finance/events/{id}/business-date', 'patch'>) =>
    apiRequest(`/finance/events/${encodeURIComponent(id)}/business-date`, expenseDetailSchema, {
      method: 'PATCH',
      body,
    }),
  /**
   * BR-98 (owner Q631 a, Q639 a): the party of a credit record written without one, once; 409 `STALE_UPDATE`, 422
   * `party-fix` / `3.10.5-fk` on `partyId`, 423 R-52; answers the detail. The record's farm goes with it (D-j2).
   */
  setParty: (id: string, body: { farmId: string; updatedAt: string; partyId: string }) =>
    apiRequest(`/finance/events/${encodeURIComponent(id)}/party`, expenseDetailSchema, {
      method: 'PATCH',
      body,
    }),
  /** Pending `POST /v1/finance/salaries/preview` (BR-08, AN-126): a 404 shows «—» and the booking still goes (D-j1). */
  salaryPreview: (body: SalaryPreviewRequest, signal?: AbortSignal) =>
    apiRequest('/finance/salaries/preview', salaryPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /**
   * openapi `POST /v1/finance/salaries/calculate` (`BookSalariesRequestDTO`): 409 `DUPLICATE` naming `employeeIds`, 409
   * OVERDRAFT on the paid sum (R-01), 422 `3.8.5-salary` (`earlyReason`, a row's `amount` / `note` / `paidNow`), 422 R-07f
   * (`lateReason`), 403 R-53 (the payer). A settlement write: an archived farm takes it (F09-1).
   */
  calculateSalaries: (body: SalaryRequest) =>
    apiRequest('/finance/salaries/calculate', salaryBookingSchema, {
      method: 'POST',
      body,
    }),
  /** FN-5: typed-in and salary events (auto rows are voided at their source); the record's farm (D-j2). */
  cancelEvent: (id: string, body: ApiBody<'/v1/finance/events/{id}/cancel', 'post'>) =>
    apiRequest(`/finance/events/${encodeURIComponent(id)}/cancel`, voidedRecordSchema, {
      method: 'POST',
      body,
    }),
  /** MS §4.1 purchase void, offered from the Məsrəf rows (Q45 a); the purchase's farm (D-j2). */
  voidPurchase: (id: string, body: ApiBody<'/v1/purchases/{id}/void', 'post'>) =>
    apiRequest(`/purchases/${encodeURIComponent(id)}/void`, voidedRecordSchema, {
      method: 'POST',
      body,
    }),
  /** A fuel purchase (Owner only): its expense goes with it; 423 R-13 once fuel from it was used. */
  voidFuelPurchase: (id: string, body: ApiBody<'/v1/fuel-moves/{id}/void', 'post'>) =>
    apiRequest(`/fuel-moves/${encodeURIComponent(id)}/void`, voidedRecordSchema, {
      method: 'POST',
      body,
    }),
  cancelPayment: (id: string, body: VoidRequest) =>
    apiRequest(`/payments/${encodeURIComponent(id)}/cancel`, paymentSchema, {
      method: 'POST',
      body,
    }),
  /** Pending (BR-150, AN-379): the cash check of a void of money that came in, before the save; nothing written. */
  voidCheck: (target: VoidCheckTarget, signal?: AbortSignal) =>
    apiRequest(`/${target.kind}/${encodeURIComponent(target.id)}/void-check`, voidCheckSchema, {
      query: { farmId: target.farmId },
      ...signalOption(signal),
    }),
};

/** The void a check is read for: a received payment, a KS money in, a cash sale record. */
export type VoidCheckTarget = {
  kind: 'payments' | 'cash-operations' | 'finance/events';
  id: string;
  farmId: string;
};
