import { z } from 'zod';
import {
  apiCommand,
  apiPage,
  apiRequest,
  farmScopeQuery,
  queryRoots,
  signalOption,
} from '@/shared/api';
import {
  balanceListSchema,
  balancesTodaySchema,
  balanceSummarySchema,
  interFarmSchema,
  shipmentCardSchema,
  storageLotCardSchema,
  storageLotListSchema,
  storageLotOptionsSchema,
  storageLotPreviewSchema,
  shipmentListSchema,
  writeOffJournalSchema,
  writeOffPreviewSchema,
  capexSummarySchema,
  incomePreviewSchema,
  mayaCategoriesSchema,
  mayaExplainSchema,
  mayaForecastFiguresSchema,
  mayaForecastSavedSchema,
  mayaOverviewSchema,
  incomeSummarySchema,
  productBalanceSchema,
  saleListSchema,
  cashAccountsSchema,
  cashbookRowSchema,
  cashbookSummarySchema,
  fieldMaterialSchema,
  cashOperationPreviewSchema,
  cashCountPreviewSchema,
  cashCountSchema,
  expensePreviewSchema,
  financeEventSchema,
  cashOperationSchema,
  openingBalanceSchema,
  expenseDetailSchema,
  expenseListSchema,
  expenseSummarySchema,
  financeCategorySchema,
  partyBalanceSchema,
  paymentPreviewSchema,
  paymentSchema,
  salaryCalculatedSchema,
  salaryMonthSchema,
  salaryPreviewSchema,
  voidedRecordSchema,
} from '../schemas';
import type {
  CashCountRequest,
  ShipmentFilters,
  StorageLotFilters,
  StorageLotPreviewRequest,
  StorageLotRequest,
  WriteOffFilters,
  WriteOffPreviewRequest,
  WriteOffRequest,
  SalaryPreviewRequest,
  SalaryRequest,
  MayaFilters,
  MayaForecastRequest,
  BalanceFilters,
  CashbookFilters,
  CashOperationPreviewRequest,
  CashOperationRequest,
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
  SaleSort,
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

/** The prototype shows the newest 25 movements and says how many older ones are left (P:9214, P:9225). */
export const CASHBOOK_LIMIT = 25;

export const financeKeys = {
  all: queryRoots.finance,
  farm: (farmId: FarmScope) => [...financeKeys.all, farmId] as const,
  cash: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'cash'] as const,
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
  shipments: (farmId: FarmScope, filters: ShipmentFilters, limit: number) =>
    [...financeKeys.farm(farmId), 'shipments', filters, limit] as const,
  balancesToday: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'balances-today'] as const,
  balances: (farmId: FarmScope, filters: BalanceFilters) =>
    [...financeKeys.farm(farmId), 'balances', filters] as const,
  partyBalance: (farmId: string, partyId: string) =>
    [...financeKeys.farm(farmId), 'party-balance', partyId] as const,
  paymentPreview: (body: PaymentPreviewRequest) =>
    [...financeKeys.farm(body.farmId), 'payment-preview', body] as const,
  cashOperationPreview: (body: CashOperationPreviewRequest) =>
    [...financeKeys.farm(body.farmId), 'cash-operation-preview', body] as const,
  cashCountPreview: (body: { farmId: string; countedAmount: number | undefined }) =>
    [...financeKeys.farm(body.farmId), 'cash-count-preview', body] as const,
  expensePreview: (body: ExpensePreviewRequest) =>
    [...financeKeys.farm(body.farmId), 'expense-preview', body] as const,
  expenses: (
    farmId: FarmScope,
    kind: FinanceKind,
    group: ExpenseGroup,
    filters: ExpenseFilters,
    limit: number,
  ) => [...financeKeys.farm(farmId), 'expenses', kind, group, filters, limit] as const,
  expenseSummary: (farmId: FarmScope, year: string) =>
    [...financeKeys.farm(farmId), 'expense-summary', year] as const,
  mayaOverview: (farmId: FarmScope, seasons: readonly string[]) =>
    [...financeKeys.farm(farmId), 'maya-overview', seasons] as const,
  mayaExplain: (
    farmId: FarmScope,
    filters: MayaFilters,
    limit: number,
    seasons: readonly string[],
  ) => [...financeKeys.farm(farmId), 'maya-explain', filters, limit, seasons] as const,
  mayaForecastPreview: (body: MayaForecastRequest) =>
    [...financeKeys.all, 'maya-forecast-preview', body] as const,
  mayaCategories: (
    farmId: FarmScope,
    filters: Omit<MayaFilters, 'categoryId'>,
    seasons: readonly string[],
  ) => [...financeKeys.farm(farmId), 'maya-categories', filters, seasons] as const,
  incomePreview: (body: IncomePreviewRequest) =>
    [...financeKeys.farm(body.farmId), 'income-preview', body] as const,
  incomeSummary: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'income-summary'] as const,
  productBalance: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'product-balance'] as const,
  sales: (farmId: FarmScope, filters: SaleFilters, sort: SaleSort, limit: number) =>
    [...financeKeys.farm(farmId), 'sales', filters, sort, limit] as const,
  otherIncome: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'other-income'] as const,
  capexSummary: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'capex-summary'] as const,
  categories: (farmId: FarmScope, kind: FinanceKind | 'INCOME' | 'OTHER_INCOME') =>
    [...financeKeys.farm(farmId), 'categories', kind] as const,
  expenseDetails: [...queryRoots.finance, 'expense-detail'] as const,
  expenseDetail: (id: string) => [...financeKeys.expenseDetails, id] as const,
  shipmentCard: (id: string) => [...financeKeys.all, 'shipment-card', id] as const,
  storageLots: (farmId: FarmScope, filters: StorageLotFilters) =>
    [...financeKeys.farm(farmId), 'storage-lots', filters] as const,
  storageLot: (id: string) => [...financeKeys.all, 'storage-lot', id] as const,
  storageLotOptions: (farmId: string, isPurchase: boolean) =>
    [...financeKeys.farm(farmId), 'storage-lot-options', isPurchase] as const,
  storageLotPreview: (body: StorageLotPreviewRequest) =>
    [...financeKeys.farm(body.farmId), 'storage-lot-preview', body] as const,
  salaries: (farmId: FarmScope, month: string) =>
    [...financeKeys.farm(farmId), 'salaries', month] as const,
  salaryPreview: (body: SalaryPreviewRequest) =>
    [...financeKeys.all, 'salary-preview', body] as const,
};

function saleQuery(filters: SaleFilters, sort: SaleSort): Record<string, string> {
  const query: Record<string, string> = {};
  if (filters.q) query.q = filters.q;
  if (filters.channel) query.channel = filters.channel;
  if (filters.payment) query.payment = filters.payment;
  if (filters.status) query.status = filters.status;
  if (filters.from) query.from = filters.from;
  if (filters.to) query.to = filters.to;
  if (sort) {
    query.sort = sort.key;
    query.order = sort.order;
  }
  return query;
}

/** Only the set filters go out; `side` always. */
function balanceQuery(farmId: FarmScope, filters: BalanceFilters): Record<string, string> {
  const query: Record<string, string> = { ...farmScopeQuery(farmId), side: filters.side };
  if (filters.bucket) query.bucket = filters.bucket;
  if (filters.type) query.type = filters.type;
  if (filters.sort) query.sort = filters.sort;
  if (filters.from) query.from = filters.from;
  if (filters.to) query.to = filters.to;
  if (filters.limit) query.limit = String(filters.limit);
  return query;
}

function expenseQuery(
  farmId: FarmScope,
  kind: FinanceKind,
  group: ExpenseGroup,
  filters: ExpenseFilters,
  limit: number,
): Record<string, string> {
  const query: Record<string, string> = {
    ...farmScopeQuery(farmId),
    kind,
    group,
    limit: String(limit),
  };
  if (filters.q) query.q = filters.q;
  if (filters.state) query.state = filters.state;
  if (filters.categoryIds) query.categoryId = filters.categoryIds;
  if (filters.from) query.from = filters.from;
  if (filters.to) query.to = filters.to;
  return query;
}

/** Only the filters that are set: an empty one is «all». */
// `season`: the closed seasons the Maya rows show instead of the open ones (AN-173, inferred, comma separated).
const mayaQuery = (
  farmId: FarmScope,
  filters: Record<string, string>,
  seasons: readonly string[],
) => ({
  ...farmScopeQuery(farmId),
  ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)),
  ...(seasons.length ? { season: seasons.join(',') } : {}),
});

export const financeApi = {
  cash: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/accounts/cash', cashAccountsSchema, {
      query: farmScopeQuery(farmId),
      ...signalOption(signal),
    }),
  cashbook: (farmId: FarmScope, filters: CashbookFilters, signal?: AbortSignal) =>
    apiPage('/accounts/cashbook', cashbookRowSchema, {
      query: {
        ...farmScopeQuery(farmId),
        ...(filters.q ? { q: filters.q } : {}),
        ...(filters.kind ? { kind: filters.kind } : {}),
        limit: String(CASHBOOK_LIMIT),
      },
      ...signalOption(signal),
    }),
  /** ÖD strip sum (AN-105, inferred path): the same filters as the cashbook. */
  cashbookSummary: (farmId: FarmScope, filters: CashbookFilters, signal?: AbortSignal) =>
    apiRequest('/accounts/cashbook/summary', cashbookSummarySchema, {
      query: {
        ...farmScopeQuery(farmId),
        ...(filters.q ? { q: filters.q } : {}),
        ...(filters.kind ? { kind: filters.kind } : {}),
      },
      ...signalOption(signal),
    }),
  /** Ziyan journal (AN-110, inferred path); empty filters are left out. */
  writeOffs: (farmId: FarmScope, filters: WriteOffFilters, signal?: AbortSignal) =>
    apiRequest('/finance/write-offs', writeOffJournalSchema, {
      query: {
        ...farmScopeQuery(farmId),
        ...(filters.category ? { category: filters.category } : {}),
        ...(filters.q ? { q: filters.q } : {}),
        ...(filters.from ? { from: filters.from } : {}),
        ...(filters.to ? { to: filters.to } : {}),
      },
      ...signalOption(signal),
    }),
  /** Göndərmələr (AN-112, inferred path); an empty season or search is left out. */
  shipments: (farmId: FarmScope, filters: ShipmentFilters, limit: number, signal?: AbortSignal) =>
    apiRequest('/finance/shipments', shipmentListSchema, {
      query: {
        ...farmScopeQuery(farmId),
        status: filters.status,
        ...(filters.season ? { season: filters.season } : {}),
        ...(filters.q ? { q: filters.q } : {}),
        limit: String(limit),
      },
      ...signalOption(signal),
    }),
  /** Saxlama lotları (AN-111, inferred path); an empty filter is left out. */
  storageLots: (farmId: FarmScope, filters: StorageLotFilters, signal?: AbortSignal) =>
    apiRequest('/finance/storage-lots', storageLotListSchema, {
      query: {
        ...farmScopeQuery(farmId),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.q ? { q: filters.q } : {}),
      },
      ...signalOption(signal),
    }),
  /** AN-111 (inferred path). */
  storageLotOptions: (farmId: string, isPurchase: boolean, signal?: AbortSignal) =>
    apiRequest('/finance/storage-lots/options', storageLotOptionsSchema, {
      query: { farmId, isPurchase: String(isPurchase) },
      ...signalOption(signal),
    }),
  /** AN-111 (inferred path). */
  storageLotPreview: (body: StorageLotPreviewRequest, signal?: AbortSignal) =>
    apiRequest('/finance/storage-lots/preview', storageLotPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** AN-111 (inferred path). */
  createStorageLot: (body: StorageLotRequest) =>
    apiRequest('/finance/storage-lots', z.object({ id: z.string(), docNo: z.string() }), {
      method: 'POST',
      body,
    }),
  /** AN-111 (inferred path): Sahib only. */
  closeStorageLot: (id: string) =>
    apiCommand(`/finance/storage-lots/${encodeURIComponent(id)}/close`, { method: 'POST' }),
  /** AN-111 (inferred path): Sahib only, with a reason. */
  reopenStorageLot: (id: string, reason: string) =>
    apiRequest(
      `/finance/storage-lots/${encodeURIComponent(id)}/reopen`,
      // Whether the closing's Ziyan row was removed (P:12292 `zyGone`).
      z.object({ writeOffRemoved: z.boolean() }),
      { method: 'POST', body: { reason } },
    ),
  /** A lot's card (AN-111, inferred path). */
  storageLot: (id: string, signal?: AbortSignal) =>
    apiRequest(`/finance/storage-lots/${encodeURIComponent(id)}`, storageLotCardSchema, {
      ...signalOption(signal),
    }),
  /** A sale's load card (AN-112, inferred path). */
  shipmentCard: (id: string, signal?: AbortSignal) =>
    apiRequest(`/finance/shipments/${encodeURIComponent(id)}`, shipmentCardSchema, {
      ...signalOption(signal),
    }),
  /** AN-112 (inferred path). */
  setShipmentReminder: (id: string, days: number) =>
    apiCommand(`/finance/shipments/${encodeURIComponent(id)}/reminder`, {
      method: 'PUT',
      body: { days },
    }),
  /** AN-112 (inferred path): Sahib only. */
  closeShipment: (id: string) =>
    apiCommand(`/finance/shipments/${encodeURIComponent(id)}/close`, { method: 'POST' }),
  /** AN-112 (inferred path): Sahib only, with a reason. */
  reopenShipment: (id: string, reason: string) =>
    apiCommand(`/finance/shipments/${encodeURIComponent(id)}/reopen`, {
      method: 'POST',
      body: { reason },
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
  /** AN-110 (inferred path). */
  createWriteOff: (body: WriteOffRequest) =>
    apiRequest('/finance/write-offs', z.object({ id: z.string() }), { method: 'POST', body }),
  /** AN-110 (inferred path): null clears the value. */
  setWriteOffValue: (id: string, value: number | null) =>
    apiCommand(`/finance/write-offs/${encodeURIComponent(id)}/value`, {
      method: 'PUT',
      body: { value },
    }),
  /** AN-110 (inferred path). */
  deleteWriteOff: (id: string) =>
    apiCommand(`/finance/write-offs/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  /** Inter-farm NET debts (AN-102, inferred path). */
  interFarm: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/inter-farm', interFarmSchema, {
      query: farmScopeQuery(farmId),
      ...signalOption(signal),
    }),
  /** Section totals and receivable aging (AN-104, inferred path). */
  balanceSummary: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/balances/summary', balanceSummarySchema, {
      query: farmScopeQuery(farmId),
      ...signalOption(signal),
    }),
  /** «Bu gün» lists (AN-103, inferred path). */
  balancesToday: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/balances/today', balancesTodaySchema, {
      query: farmScopeQuery(farmId),
      ...signalOption(signal),
    }),
  balances: (farmId: FarmScope, filters: BalanceFilters, signal?: AbortSignal) =>
    apiRequest('/balances', balanceListSchema, {
      query: balanceQuery(farmId, filters),
      ...signalOption(signal),
    }),
  partyBalance: (farmId: string, partyId: string, signal?: AbortSignal) =>
    apiRequest(`/balances/${encodeURIComponent(partyId)}`, partyBalanceSchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  /** AN-96 (inferred path). */
  paymentPreview: (body: PaymentPreviewRequest, signal?: AbortSignal) =>
    apiRequest('/payments/preview', paymentPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** A party payment goes to `/payments`, a wage debt to `/payments/wages` (AC-4, AC-7). */
  createPayment: (body: PaymentRequest) =>
    apiRequest('categoryId' in body ? '/payments/wages' : '/payments', paymentSchema, {
      method: 'POST',
      body,
    }),
  /** AN-96 (inferred path). */
  cashOperationPreview: (body: CashOperationPreviewRequest, signal?: AbortSignal) =>
    apiRequest('/cash-operations/preview', cashOperationPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** AN-101 (inferred path). */
  cashCountPreview: (body: { farmId: string; countedAmount?: number }, signal?: AbortSignal) =>
    apiRequest('/cash-counts/preview', cashCountPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** AN-101 (inferred path). */
  createCashCount: (body: CashCountRequest) =>
    apiRequest('/cash-counts', cashCountSchema, { method: 'POST', body }),
  /** AN-167 (inferred paths): «+ İlkin qalıq» of one farm, newest first; write; void with a reason. */
  openingBalances: (farmId: string, signal?: AbortSignal) =>
    apiRequest('/parties/opening-balances', z.array(openingBalanceSchema), {
      query: { farmId },
      ...signalOption(signal),
    }),
  createOpeningBalance: (body: OpeningBalanceRequest) =>
    apiRequest('/parties/opening-balances', openingBalanceSchema, { method: 'POST', body }),
  cancelOpeningBalance: (id: string, reason: string) =>
    apiRequest(`/parties/opening-balances/${encodeURIComponent(id)}/cancel`, openingBalanceSchema, {
      method: 'POST',
      body: { reason },
    }),
  createCashOperation: (body: CashOperationRequest) =>
    apiRequest('/cash-operations', cashOperationSchema, { method: 'POST', body }),
  cancelCashOperation: (id: string, reason: string) =>
    apiRequest(`/cash-operations/${encodeURIComponent(id)}/cancel`, cashOperationSchema, {
      method: 'POST',
      body: { reason },
    }),
  /** AN-96 (inferred path). */
  expensePreview: (body: ExpensePreviewRequest, signal?: AbortSignal) =>
    apiRequest('/finance/events/preview', expensePreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** FN-4 (PFn:78). */
  createExpense: (body: ExpenseRequest) =>
    apiRequest('/finance/events', financeEventSchema, { method: 'POST', body }),
  /** Məsrəf or Sərmayə rows with the purchase and field-work auto rows (S8:54; group, state, `q`: AN-93). */
  expenses: (
    farmId: FarmScope,
    kind: FinanceKind,
    group: ExpenseGroup,
    filters: ExpenseFilters,
    limit: number,
    signal?: AbortSignal,
  ) =>
    apiRequest('/finance/events', expenseListSchema, {
      query: expenseQuery(farmId, kind, group, filters, limit),
      ...signalOption(signal),
    }),
  /** «Ümumi məsrəf» per calendar year, `year` = «all» for every year (AN-94, inferred path). */
  expenseSummary: (farmId: FarmScope, year: string, signal?: AbortSignal) =>
    apiRequest('/finance/summary', expenseSummarySchema, {
      query: { ...farmScopeQuery(farmId), kind: 'EXPENSE', year },
      ...signalOption(signal),
    }),
  /** AN-123 (inferred path); `seasons` AN-173. */
  mayaOverview: (farmId: FarmScope, seasons: readonly string[] = [], signal?: AbortSignal) =>
    apiRequest('/finance/maya/overview', mayaOverviewSchema, {
      query: mayaQuery(farmId, {}, seasons),
      ...signalOption(signal),
    }),
  /** S8:64; record grouping, summary and three filters AN-124. */
  mayaExplain: (
    farmId: FarmScope,
    filters: MayaFilters,
    limit: number,
    seasons: readonly string[] = [],
    signal?: AbortSignal,
  ) =>
    apiRequest('/finance/maya/explain', mayaExplainSchema, {
      query: { ...mayaQuery(farmId, filters, seasons), limit: String(limit) },
      ...signalOption(signal),
    }),
  /** AN-125 (inferred path). */
  mayaForecastPreview: (body: MayaForecastRequest, signal?: AbortSignal) =>
    apiRequest('/finance/maya/forecast/preview', mayaForecastFiguresSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** AN-125 (inferred path): null clears the kvartal's forecast. */
  saveMayaForecast: (body: {
    parcelId: string;
    expectedGram: number | null;
    price: number | null;
  }) =>
    apiRequest('/finance/maya/forecast', mayaForecastSavedSchema, {
      method: 'PUT',
      body,
    }),
  /** S8:63. */
  mayaCategories: (
    farmId: FarmScope,
    filters: Omit<MayaFilters, 'categoryId'>,
    seasons: readonly string[] = [],
    signal?: AbortSignal,
  ) =>
    apiRequest('/finance/maya/categories', mayaCategoriesSchema, {
      query: mayaQuery(farmId, filters, seasons),
      ...signalOption(signal),
    }),
  /** AN-96 (inferred path). */
  incomePreview: (body: IncomePreviewRequest, signal?: AbortSignal) =>
    apiRequest('/finance/sales/preview', incomePreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** A sale goes to `/finance/sales` (SL-3), income without a product to `/finance/other-income` (AN-97). */
  createIncome: (body: IncomeRequest) =>
    apiRequest(body.categoryId ? '/finance/other-income' : '/finance/sales', financeEventSchema, {
      method: 'POST',
      body,
    }),
  /** «Satış xülasəsi» and the Yerli / İxrac cards (W4b, S8:208; AN-100). */
  incomeSummary: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/finance/income-summary', incomeSummarySchema, {
      query: farmScopeQuery(farmId),
      ...signalOption(signal),
    }),
  /** «Məhsul qalığı — bu sezon» (W4b, S8:208; AN-100). */
  productBalance: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/finance/product-balance', productBalanceSchema, {
      query: farmScopeQuery(farmId),
      ...signalOption(signal),
    }),
  /** Sales (`group=SALES`) or income without a product (`group=OTHER`, AN-97) of `kind INCOME` (S8:54, AN-93). */
  sales: (
    farmId: FarmScope,
    group: 'SALES' | 'OTHER',
    filters: SaleFilters,
    sort: SaleSort,
    limit: number,
    signal?: AbortSignal,
  ) =>
    apiRequest('/finance/events', saleListSchema, {
      query: {
        ...farmScopeQuery(farmId),
        kind: 'INCOME',
        group,
        limit: String(limit),
        ...saleQuery(filters, sort),
      },
      ...signalOption(signal),
    }),
  /** Sərmayə cards and category filter (AN-94, AN-113, inferred path). */
  capexSummary: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/finance/capex-summary', capexSummarySchema, {
      query: farmScopeQuery(farmId),
      ...signalOption(signal),
    }),
  /** «İlkin sərmayə» of one farm (AN-113, inferred path). */
  setInitialCapital: (farmId: string, amount: number) =>
    apiRequest('/finance/initial-capital', z.object({ amount: z.number().int() }), {
      method: 'PUT',
      body: { farmId, amount },
    }),
  categories: (
    farmId: FarmScope,
    kind: FinanceKind | 'INCOME' | 'OTHER_INCOME',
    signal?: AbortSignal,
  ) =>
    apiRequest('/finance/categories', z.array(financeCategorySchema), {
      query: { ...farmScopeQuery(farmId), kind },
      ...signalOption(signal),
    }),
  /** W4a `GET /v1/finance/salaries` (S8:215); the banner's counts are (inferred). */
  salaries: (farmId: FarmScope, month: string, signal?: AbortSignal) =>
    apiRequest('/finance/salaries', salaryMonthSchema, {
      query: { ...farmScopeQuery(farmId), month },
      ...signalOption(signal),
    }),
  expenseDetail: (id: string, signal?: AbortSignal) =>
    apiRequest(
      `/finance/events/${encodeURIComponent(id)}`,
      expenseDetailSchema,
      signalOption(signal),
    ),
  /** AN-108 (inferred): 423 R-52 on the old or new date, 422 rule `date-after-payment`; answers the detail. */
  setBusinessDate: (id: string, businessDate: string) =>
    apiRequest(`/finance/events/${encodeURIComponent(id)}/business-date`, expenseDetailSchema, {
      method: 'PATCH',
      body: { businessDate },
    }),
  /** AN-126 (inferred path). */
  salaryPreview: (body: SalaryPreviewRequest, signal?: AbortSignal) =>
    apiRequest('/finance/salaries/preview', salaryPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** W4a (S8:214): 409 `DUPLICATE`, 422 `3.8.5-salary`, R-01 on the paid sum. */
  calculateSalaries: (body: SalaryRequest) =>
    apiRequest('/finance/salaries/calculate', salaryCalculatedSchema, {
      method: 'POST',
      body,
    }),
  /** FN-5: typed-in and salary events (auto rows are voided at their source). */
  cancelEvent: (id: string, reason: string) =>
    apiRequest(`/finance/events/${encodeURIComponent(id)}/cancel`, voidedRecordSchema, {
      method: 'POST',
      body: { reason },
    }),
  /** MS §4.1 purchase void, offered from the Məsrəf rows (Q45 a). */
  voidPurchase: (id: string, reason: string) =>
    apiRequest(`/purchases/${encodeURIComponent(id)}/void`, voidedRecordSchema, {
      method: 'POST',
      body: { reason },
    }),
  cancelPayment: (id: string, reason: string) =>
    apiRequest(`/payments/${encodeURIComponent(id)}/cancel`, paymentSchema, {
      method: 'POST',
      body: { reason },
    }),
};
