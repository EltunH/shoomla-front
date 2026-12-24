import {
  keepPreviousData,
  skipToken,
  useQueries,
  useQuery,
  type QueryObserverResult,
} from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { finCategoryName, productName } from '@/features/registry';
import { isApiError } from '@/shared/api';
import {
  purchaseLotCard,
  recordDetail,
  recordNames,
  recordRow,
  saleRow,
  type RecordNameLists,
} from '../recordRows';
import { productsQueryOptions } from '@/features/land';
import { useSeasonsOf } from '@/features/plantings';
import { useMayaSeasons, useMayaSeasonViewStore } from '../store/useMayaSeasonViewStore';
import type {
  MayaScopeSeason,
  ProductBalanceRow,
  PurchaseLot,
  SalaryPreviewRequest,
  ShipmentFilters,
  StorageLotFilters,
  StorageLotList,
  StorageLotRow,
  StorageLotPreviewRequest,
  WriteOffFilters,
  WriteOffPreviewRequest,
  MayaFilters,
  MayaForecastRequest,
  BalanceFilters,
  BalancePartyType,
  CashbookFilters,
  CashDirection,
  CashOperationPreviewRequest,
  ExpenseFilters,
  ExpenseGroup,
  ExpensePreviewRequest,
  FinanceKind,
  IncomePreviewRequest,
  PaymentPreviewRequest,
  SaleFilters,
  SaleSort,
  ExpenseDetailRaw,
  ExpenseList,
  FinEvent,
  RecordListMeta,
  SaleList,
} from '../types';
import {
  RECORD_PAGE,
  expenseEventQuery,
  financeApi,
  financeKeys,
  isMissingRead,
  pickBalances,
  saleEventQuery,
  type VoidCheckTarget,
} from './financeApi';

// `farmId` null = «Bütün bağlar» (AN-117).

/** Every box the user covers (`GET /v1/accounts/cash`); the readers pick their farms. */
export function useCashAccountsQuery() {
  return useQuery({
    queryKey: financeKeys.cash(),
    queryFn: ({ signal }) => financeApi.cash(signal),
  });
}

/** «Ümumi kassa qalığı» under «Bütün bağlar» only (owner Q550 a). */
export function useCashTotalQuery(enabled: boolean) {
  return useQuery({
    queryKey: financeKeys.cashTotal(),
    queryFn: ({ signal }) => financeApi.cashTotal(signal),
    enabled,
  });
}

export function useHasOpeningQuery(farmId: string) {
  return useQuery({
    queryKey: financeKeys.hasOpening(farmId),
    queryFn: ({ signal }) => financeApi.hasOpening(farmId, signal),
  });
}

/** The payer (OUT) or receiver (IN) list of a farm's box; skipped until the farm is known. */
export function useCashPersonsQuery(farmId: string, direction: CashDirection) {
  return useQuery({
    queryKey: financeKeys.cashPersons(farmId, direction),
    queryFn: farmId ? ({ signal }) => financeApi.cashPersons(farmId, direction, signal) : skipToken,
  });
}

/**
 * «Ödəyən» options of a form that pays out of the farm's box: its cash list (employees with the owner's grant, then the
 * system users not named alike; R-53, OQ2 §49 Y5, Q512 a). The signed-in person, listed as a user or as the employee of
 * the same name, comes first with «(siz)» (P:15410, P:13985). `IN`: who may take money into it. `usersOnly`: a
 * transfer's sender.
 */
export function useCashPayerOptions(
  farmId: string,
  direction: CashDirection = 'OUT',
  usersOnly = false,
) {
  const { t } = useTranslation();
  const me = useCurrentUser();
  const people = useCashPersonsQuery(farmId, direction).data;
  return useMemo(() => {
    const employees = usersOnly ? [] : (people?.employees ?? []);
    const options = [
      ...employees,
      ...(people?.users ?? []).filter(
        (person) => !employees.some((employee) => employee.name === person.name),
      ),
    ].map((person) => ({ value: person.id, label: person.name, isMe: person.id === me.id }));
    const own =
      options.find((option) => option.isMe) ?? options.find((option) => option.label === me.name);
    if (!own) return options;
    return [
      { value: own.value, label: t('fieldWork.me', { name: own.label }), isMe: true },
      ...options.filter((option) => option !== own),
    ];
  }, [people, usersOnly, me.id, me.name, t]);
}

export function useCashbookQuery(farmId: string | null, filters: CashbookFilters) {
  return useQuery({
    queryKey: financeKeys.cashbook(farmId, filters),
    queryFn: ({ signal }) => financeApi.cashbook(farmId, filters, signal),
    // A new search or chip keeps the rows on screen until the answer arrives.
    placeholderData: keepPreviousData,
  });
}

/** The ÖD strip (P:9358-9362): asked only for the two payment chips. */
export function useCashbookSummaryQuery(farmId: string | null, filters: CashbookFilters) {
  return useQuery({
    queryKey: financeKeys.cashbookSummary(farmId, filters),
    queryFn: ({ signal }) => financeApi.cashbookSummary(farmId, filters, signal),
    enabled: filters.kind === 'PAYMENT_IN' || filters.kind === 'PAYMENT_OUT',
    // No previous answer: the label and the sum belong to one chip and one search (P:9358-9362, gate G-3).
  });
}

export function useBalanceSummaryQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.balanceSummary(farmId),
    queryFn: ({ signal }) => financeApi.balanceSummary(farmId, signal),
  });
}

/** Ziyan record figures (AN-110): material stock / FIFO value and the kvartal's recent works. */
/** The kvartal's field material for a Ziyan «Material» (AN-87); asked only with a kvartal picked. */
export function useFieldMaterialsQuery(parcelId: string, enabled: boolean) {
  return useQuery({
    queryKey: financeKeys.fieldMaterials(parcelId),
    queryFn: ({ signal }) => financeApi.fieldMaterials(parcelId, signal),
    enabled: enabled && parcelId !== '',
  });
}

export function useWriteOffPreviewQuery(body: WriteOffPreviewRequest) {
  return useQuery({
    queryKey: financeKeys.writeOffPreview(body),
    queryFn: ({ signal }) => financeApi.writeOffPreview(body, signal),
    placeholderData: keepPreviousData,
  });
}

/** Ziyan journal rows (`/finance/damage-journal`); the last answer stays while a filter reloads. */
export function useWriteOffsQuery(farmId: string | null, filters: WriteOffFilters) {
  return useQuery({
    queryKey: financeKeys.writeOffs(farmId, filters),
    queryFn: ({ signal }) => financeApi.writeOffs(farmId, filters, signal),
    placeholderData: keepPreviousData,
  });
}

/** Ziyan chips: the farm's summary rows, before the filters (owner Q569 a). */
export function useWriteOffSummaryQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.writeOffSummary(farmId),
    queryFn: ({ signal }) => financeApi.writeOffSummary(farmId, signal),
  });
}

/**
 * Göndərmələr (pending BR-61); the last answer stays while a filter or the next page loads. A 404 / 422 is null: the
 * empty list with «—» stats (J6-1).
 */
export function useShipmentsQuery(farmId: string | null, filters: ShipmentFilters, limit: number) {
  return useQuery({
    queryKey: financeKeys.shipments(farmId, filters, limit),
    queryFn: async ({ signal }) => {
      try {
        return await financeApi.shipments(farmId, filters, limit, signal);
      } catch (error) {
        if (isMissingRead(error)) return null;
        throw error;
      }
    },
    placeholderData: keepPreviousData,
  });
}

/** A sale's load card (`GET /v1/finance/sales/{id}/card`); its record says it is a load (`isShipment`). */
export function useShipmentCardQuery(id: string, farmId: string) {
  return useQuery({
    queryKey: financeKeys.shipmentCard(id),
    queryFn: ({ signal }) => financeApi.shipmentCard(id, farmId, signal),
  });
}

/** The purchase lots of the scope as the backend sends them (owner Q567 a); the sale form's lot-only sorts read them. */
export function usePurchaseLotsQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.purchaseLots(farmId),
    queryFn: ({ signal }) => financeApi.purchaseLots(farmId, signal),
  });
}

/** The purchase lots a sale of the sort can take from on that day (J6-17): read only while the sale preview is down. */
export function useSaleLotsQuery(farmId: string, varietyId: string | null, on: string) {
  return useQuery({
    queryKey: [...financeKeys.purchaseLots(farmId), varietyId, on],
    queryFn: varietyId
      ? ({ signal }) => financeApi.purchaseLots(farmId, signal, { varietyId, on })
      : skipToken,
  });
}

/** The product names of the farms' catalogues by id (a system product by its label, owner Q449 a). */
function useProductNames(farmIds: string[]) {
  const { t } = useTranslation();
  const products = useQueries({ queries: farmIds.map((id) => productsQueryOptions(id)) });
  return new Map(
    products.flatMap((list) => list.data?.items ?? []).map((row) => [row.id, productName(row, t)]),
  );
}

/** A purchase lot with the names of its ids (D-j3). */
function usePurchaseLotNames(farmId: string | null) {
  const { farms } = useCurrentUser();
  const { names, farmName } = useRecordNames(farmId);
  const products = useProductNames(farmId ? [farmId] : farms.map((farm) => farm.id));
  return (lot: PurchaseLot) =>
    purchaseLotCard(lot, names, farmName(lot.farmId), products.get(lot.productId) ?? '—');
}

const lotText = (row: StorageLotRow) =>
  [row.docNo, row.product, ...row.varieties, row.location?.name ?? '']
    .join(' ')
    .toLocaleLowerCase('az');

/**
 * Saxlama lotları in one table by date (owner Q567 a): the purchase lots of `GET /v1/finance/lots` and the own-harvest
 * lots of the pending route (BR-59), whose 404 / 422 lists none and leaves the count line «—». The status chip and the
 * search go to the pending route and pick the purchase rows in the browser (no figure). The last answer stays while a
 * filter reloads.
 */
export function useStorageLotsQuery(farmId: string | null, filters: StorageLotFilters) {
  const named = usePurchaseLotNames(farmId);
  const purchases = usePurchaseLotsQuery(farmId);
  const own = useQuery({
    queryKey: financeKeys.storageLots(farmId, filters),
    queryFn: async ({ signal }) => {
      try {
        return await financeApi.storageLots(farmId, filters, signal);
      } catch (error) {
        if (isMissingRead(error)) return null;
        throw error;
      }
    },
    placeholderData: keepPreviousData,
  });
  const q = filters.q.toLocaleLowerCase('az');
  const data: { counts: StorageLotList['counts'] | null; rows: StorageLotRow[] } | undefined =
    purchases.data && own.data !== undefined
      ? {
          counts: own.data?.counts ?? null,
          rows: [
            ...purchases.data
              .map(named)
              .filter(
                (row) =>
                  (!filters.status || row.status === filters.status) &&
                  (!q || lotText(row).includes(q)),
              ),
            ...(own.data?.rows ?? []),
          ].toSorted(
            (a, b) =>
              b.businessDate.localeCompare(a.businessDate) || b.docNo.localeCompare(a.docNo),
          ),
        }
      : undefined;
  const error = purchases.error ?? own.error;
  return {
    data,
    error,
    isError: error !== null,
    isPending: data === undefined && error === null,
    isPlaceholderData: own.isPlaceholderData,
    refetch: () => {
      void purchases.refetch();
      void own.refetch();
    },
  };
}

/** The own-lot form's products and sorts by id and the warning days (pending BR-59). */
export function useStorageLotOptionsQuery(farmId: string) {
  return useQuery({
    queryKey: financeKeys.storageLotOptions(farmId),
    queryFn: farmId ? ({ signal }) => financeApi.storageLotOptions(farmId, signal) : skipToken,
  });
}

/** The lot form's figures (AN-111); asked once a farm and a product are picked. */
export function useStorageLotPreviewQuery(body: StorageLotPreviewRequest | null) {
  return useQuery({
    queryKey: body
      ? financeKeys.storageLotPreview(body)
      : [...financeKeys.all, 'storage-lot-preview'],
    queryFn: body ? ({ signal }) => financeApi.storageLotPreview(body, signal) : skipToken,
    placeholderData: keepPreviousData,
  });
}

/** A lot's card: a purchase lot `GET /v1/finance/lots/{id}?farmId`, an own-harvest lot the pending route (BR-59). */
export function useStorageLotQuery(lot: Pick<StorageLotRow, 'id' | 'farmId' | 'isPurchase'>) {
  const named = usePurchaseLotNames(lot.farmId);
  const purchase = useQuery({
    queryKey: financeKeys.purchaseLot(lot.id),
    queryFn: lot.isPurchase
      ? ({ signal }) => financeApi.purchaseLot(lot.id, lot.farmId, signal)
      : skipToken,
  });
  const own = useQuery({
    queryKey: financeKeys.storageLot(lot.id),
    queryFn: lot.isPurchase
      ? skipToken
      : ({ signal }) => financeApi.storageLot(lot.id, lot.farmId, signal),
  });
  if (!lot.isPurchase) return own;
  return { ...purchase, data: purchase.data && named(purchase.data) };
}

/** Inter-farm NET debts (AN-102). */
export function useInterFarmQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.interFarm(farmId),
    queryFn: ({ signal }) => financeApi.interFarm(farmId, signal),
  });
}

/** «Bu gün» (owner Q557 a): payroll-today, the due credits and the salary months not booked. */
export function useTodayQuery(farmId: string | null, readsSalaries: boolean) {
  return useQuery({
    queryKey: financeKeys.today(farmId),
    queryFn: ({ signal }) => financeApi.today(farmId, readsSalaries, signal),
  });
}

/** One side read once; the chips, the sort and the strip's first rows pick from it (Q555 a). */
export function useBalancesQuery(farmId: string | null, filters: BalanceFilters) {
  const { farms } = useCurrentUser();
  return useQuery({
    queryKey: financeKeys.balances(farmId, filters.side),
    queryFn: ({ signal }) => financeApi.balances(farmId, filters.side, signal),
    select: (rows) =>
      pickBalances(
        rows.map((row) => ({
          ...row,
          farmName: farms.find((farm) => farm.id === row.farmId)?.name ?? '',
        })),
        filters,
      ),
  });
}

/** «+ İlkin qalıq» list of the farm (AN-167). */
export function useOpeningBalancesQuery(farmId: string) {
  return useQuery({
    queryKey: financeKeys.openingBalances(farmId),
    queryFn: ({ signal }) => financeApi.openingBalances(farmId, signal),
  });
}

export function usePartyBalanceQuery(
  farmId: string,
  partyId: string,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const { farms } = useCurrentUser();
  return useQuery({
    queryKey: financeKeys.partyBalance(farmId, partyId),
    queryFn: ({ signal }) => financeApi.partyBalance(farmId, partyId, signal),
    select: (party) => ({
      ...party,
      farmName: farms.find((farm) => farm.id === party.farmId)?.name ?? '',
    }),
    enabled,
  });
}

/** The open records a payment to this payee may pick (a party's debts, a crew's wages, an employee's salaries). */
export function usePayeeItemsQuery(
  payee: { farmId: string; partyType: BalancePartyType; partyId: string },
  { enabled = true }: { enabled?: boolean } = {},
) {
  const { farmId, partyType, partyId } = payee;
  return useQuery({
    queryKey: financeKeys.payeeItems(farmId, partyType, partyId),
    queryFn: ({ signal }) => financeApi.payeeItems(farmId, partyType, partyId, signal),
    enabled,
  });
}

/** Payment modal figures from the backend (AN-96). */
export function usePaymentPreviewQuery(body: PaymentPreviewRequest) {
  return useQuery({
    queryKey: financeKeys.paymentPreview(body),
    queryFn: ({ signal }) => financeApi.paymentPreview(body, signal),
    placeholderData: keepPreviousData,
  });
}

/**
 * The cash check of a void dialog, read on open (audit M-18, BR-150); null = an outflow, nothing to check. Read fresh
 * on every open: the kassa moves between two voids.
 */
export function useVoidCheckQuery(target: VoidCheckTarget | null) {
  return useQuery({
    queryKey: [...financeKeys.all, 'void-check', target] as const,
    queryFn: target ? ({ signal }) => financeApi.voidCheck(target, signal) : skipToken,
    staleTime: 0,
    gcTime: 0,
  });
}

/** Kassa count figures from the backend (AN-101); asked only once a sum is typed. */
export function useCashCountPreviewQuery(body: {
  farmId: string;
  countedAmount: number | undefined;
}) {
  const { farmId, countedAmount } = body;
  return useQuery({
    queryKey: financeKeys.cashCountPreview({ farmId, countedAmount }),
    queryFn:
      countedAmount === undefined
        ? skipToken
        : ({ signal }) => financeApi.cashCountPreview({ farmId, countedAmount }, signal),
    placeholderData: keepPreviousData,
  });
}

/** Kassa drawer figures from the backend (AN-96); null = the kassas are not picked yet. */
export function useCashOperationPreviewQuery(body: CashOperationPreviewRequest | null) {
  return useQuery({
    queryKey: body
      ? financeKeys.cashOperationPreview(body)
      : [...financeKeys.all, 'cash-operation-preview'],
    queryFn: body ? ({ signal }) => financeApi.cashOperationPreview(body, signal) : skipToken,
    placeholderData: keepPreviousData,
  });
}

/** Məsrəf drawer figures from the backend (AN-96); null = the farm or the date is not set yet. */
export function useExpensePreviewQuery(body: ExpensePreviewRequest | null) {
  return useQuery({
    queryKey: body ? financeKeys.expensePreview(body) : [...financeKeys.all, 'expense-preview'],
    queryFn: body ? ({ signal }) => financeApi.expensePreview(body, signal) : skipToken,
    // The last answer bridges a retyped amount; another farm's kassa is not a bridge.
    placeholderData: (previous, query) =>
      body && query?.queryKey.includes(body.farmId) ? previous : undefined,
  });
}

/** Gəlir drawer figures from the backend (AN-96); null = the farm or the date is not set yet. */
export function useIncomePreviewQuery(body: IncomePreviewRequest | null) {
  return useQuery({
    queryKey: body ? financeKeys.incomePreview(body) : [...financeKeys.all, 'income-preview'],
    queryFn: body ? ({ signal }) => financeApi.incomePreview(body, signal) : skipToken,
    // The last answer bridges a retyped amount; another farm's kassa is not a bridge.
    placeholderData: (previous, query) =>
      body && query?.queryKey.includes(body.farmId) ? previous : undefined,
  });
}

const namedLists = (results: QueryObserverResult<RecordNameLists>[]) =>
  results.flatMap((result) => (result.data ? [result.data] : []));

/**
 * The names of the records of the farm (every farm of the session under «Bütün bağlar»), joined by id (D-j3, Q514 a);
 * a list still loading names nothing yet.
 */
export function useRecordNames(farmId: string | null) {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  const farmIds = farmId ? [farmId] : farms.map((farm) => farm.id);
  const lists = useQueries({
    queries: farmIds.map((id) => ({
      queryKey: financeKeys.recordNames(id),
      queryFn: ({ signal }: { signal: AbortSignal }) => financeApi.recordNames(id, signal),
    })),
    combine: namedLists,
  });
  const names = useMemo(() => recordNames(lists, t), [lists, t]);
  const farmName = useCallback(
    (id: string) => farms.find((farm) => farm.id === id)?.name ?? '',
    [farms],
  );
  return { names, farmName };
}

type EventsAnswer = { items: FinEvent[]; meta: RecordListMeta };
/** The pages the shown rows need: «Daha N göstər» past 100 reads the next page. */
const pagesFor = (shown: number) => Math.max(1, Math.ceil(shown / RECORD_PAGE));
/** The rows shown so far and the backend's counts; `exact`: the list's own total is the filters' match count. */
function shownList<R>(
  answer: EventsAnswer,
  shown: number,
  row: (event: FinEvent) => R,
  exact: boolean,
) {
  return {
    items: answer.items.slice(0, shown).map(row),
    total: answer.meta.total,
    groupTotal: answer.meta.groupTotal ?? null,
    matchedTotal: answer.meta.matchedTotal ?? (exact ? answer.meta.total : null),
    scopeTotal: answer.meta.scopeTotal ?? null,
  };
}
/** The real backend refuses a request with a pending key (422, `BE:src/app.module.ts:119-124`). */
const isRefused = (error: unknown) => isApiError(error) && error.status === 422;

/**
 * One group of Məsrəf (or, with `kind`, Sərmayə) rows, `shown` of them; `enabled` false for «Ödəniləsilər» when the role
 * cannot pay (the rows go to the one list). The groups ride on the pending `group` (owner Q558 re-decided b, BR-63):
 * when the backend refuses it, «Ödəniləsilər» is null (left out) and the rest reads as the one list.
 */
export function useExpensesQuery(
  farmId: string | null,
  group: ExpenseGroup,
  filters: ExpenseFilters,
  shown: number,
  { enabled = true, kind = 'EXPENSE' }: { enabled?: boolean; kind?: FinanceKind } = {},
) {
  const { names, farmName } = useRecordNames(farmId);
  const pages = pagesFor(shown);
  const select = useCallback(
    (answer: EventsAnswer | null): ExpenseList | null =>
      answer &&
      shownList(
        answer,
        shown,
        (event) => recordRow(event, names, farmName(event.farmId)),
        group === 'ALL',
      ),
    [names, farmName, shown, group],
  );
  return useQuery({
    queryKey: financeKeys.expenses(farmId, kind, group, filters, pages),
    queryFn: async ({ signal }) => {
      try {
        return await financeApi.events(
          farmId,
          expenseEventQuery(kind, group, filters),
          pages,
          signal,
        );
      } catch (error) {
        if (group === 'ALL' || !isRefused(error)) throw error;
        if (group === 'PAYABLE') return null;
        return financeApi.events(farmId, expenseEventQuery(kind, 'ALL', filters), pages, signal);
      }
    },
    select,
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useExpenseSummaryQuery(farmId: string | null, year: string) {
  return useQuery({
    queryKey: financeKeys.expenseSummary(farmId, year),
    queryFn: ({ signal }) => financeApi.expenseSummary(farmId, year, signal),
    placeholderData: keepPreviousData,
  });
}

export function useMayaOverviewQuery(farmId: string | null) {
  const seasons = useMayaSeasons();
  return useQuery({
    queryKey: financeKeys.mayaOverview(farmId, seasons),
    queryFn: ({ signal }) => financeApi.mayaOverview(farmId, seasons, signal),
  });
}

/**
 * The seasons the Maya and Gəlir blocks read, one read each (owner Q565 re-decided a): per orchard and product the
 * closed season the Maya views (`withViews`, AN-173), else every open one; under «Bütün bağlar» every orchard of the
 * user, each with its own `farmId`. The product is named by the orchard catalogue, else by the season's stored name.
 */
export function useMayaScope(farmId: string | null, withViews: boolean) {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const farmIds = farmId ? [farmId] : user.farms.map((farm) => farm.id);
  const lists = useSeasonsOf(farmIds);
  const products = useQueries({ queries: farmIds.map((id) => productsQueryOptions(id)) });
  const views = useMayaSeasonViewStore((state) => state.views);
  const productNames = new Map(
    products.flatMap((list) => list.data?.items ?? []).map((row) => [row.id, productName(row, t)]),
  );
  const seasons: MayaScopeSeason[] = lists.flatMap((list) => {
    const rows = list.data ?? [];
    return rows
      .filter((season) => {
        const viewed = withViews ? views[`${season.farmId}|${season.productId}`] : undefined;
        const shown = rows.find((row) => row.id === viewed && row.status === 'CLOSED');
        return shown ? season.id === shown.id : season.status === 'OPEN';
      })
      .map((season) => ({
        farmId: season.farmId,
        seasonId: season.id,
        productId: season.productId,
        productName: productNames.get(season.productId) ?? season.productName,
        startOn: season.startOn,
        endOn: season.endOn,
        status: season.status,
      }))
      .toSorted((a, b) => a.productName.localeCompare(b.productName, 'az'));
  });
  const failed = lists.find((list) => list.isError);
  return {
    seasons,
    isPending: lists.some((list) => list.isPending),
    error: failed?.error ?? null,
    refetch: () => {
      for (const list of lists) void list.refetch();
    },
  };
}

/** openapi `GET /v1/finance/maya` of one season (the Maya blocks, the plantings sort table). */
export function useSeasonMayaQuery(farmId: string, seasonId: string, enabled = true) {
  return useQuery({
    queryKey: financeKeys.seasonMaya(farmId, seasonId),
    queryFn: ({ signal }) => financeApi.seasonMaya(farmId, seasonId, signal),
    enabled,
  });
}

export function useSeasonMayaQueries(seasons: readonly MayaScopeSeason[]) {
  return useQueries({
    queries: seasons.map((season) => ({
      queryKey: financeKeys.seasonMaya(season.farmId, season.seasonId),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        financeApi.seasonMaya(season.farmId, season.seasonId, signal),
    })),
  });
}

/** openapi `GET /v1/finance/maya/forecast` per season. */
export function useMayaForecastQueries(seasons: readonly MayaScopeSeason[]) {
  return useQueries({
    queries: seasons.map((season) => ({
      queryKey: financeKeys.mayaForecast(season.farmId, season.seasonId),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        financeApi.mayaForecast(season.farmId, season.seasonId, signal),
    })),
  });
}

/** openapi `GET /v1/finance/income-summary` per open season (owner Q565 re-decided a). */
export function useSeasonIncomeQueries(seasons: readonly MayaScopeSeason[]) {
  return useQueries({
    queries: seasons.map((season) => ({
      queryKey: financeKeys.seasonIncome(season.farmId, season.seasonId),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        financeApi.seasonIncome(season.farmId, season.seasonId, signal),
    })),
  });
}

/** Xərc-izahat of one season's figure; none without a season. The answer carries its filters and season. */
export function useMayaExplainQuery(
  farmId: string | null,
  seasonId: string | null,
  filters: MayaFilters,
  pages: number,
) {
  return useQuery({
    queryKey: financeKeys.mayaExplain(farmId ?? '', seasonId ?? '', filters, pages),
    queryFn:
      farmId && seasonId
        ? async ({ signal }) => ({
            ...(await financeApi.mayaExplain(farmId, seasonId, filters, pages, signal)),
            filters,
            seasonId,
          })
        : skipToken,
    placeholderData: keepPreviousData,
  });
}

export function useMayaForecastPreviewQuery(body: MayaForecastRequest, enabled: boolean) {
  return useQuery({
    queryKey: financeKeys.mayaForecastPreview(body),
    queryFn: ({ signal }) => financeApi.mayaForecastPreview(body, signal),
    enabled,
  });
}

export function useMayaCategoriesQuery(
  farmId: string | null,
  seasonId: string | null,
  filters: Omit<MayaFilters, 'categoryId'>,
) {
  return useQuery({
    queryKey: financeKeys.mayaCategories(farmId ?? '', seasonId ?? '', filters),
    queryFn:
      farmId && seasonId
        ? ({ signal }) => financeApi.mayaCategories(farmId, seasonId, filters, signal)
        : skipToken,
    placeholderData: keepPreviousData,
  });
}

export function useIncomeSummaryQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.incomeSummary(farmId),
    queryFn: ({ signal }) => financeApi.incomeSummary(farmId, signal),
  });
}

/**
 * «Məhsul qalığı — bu sezon»: one `GET /v1/finance/product-balance` per open season (owner Q565 re-decided a), the
 * season's variety lines side by side (no sum across seasons).
 */
export function useProductBalanceQuery(farmId: string | null) {
  const scope = useMayaScope(farmId, false);
  const reads = useQueries({
    queries: scope.seasons.map((season) => ({
      queryKey: financeKeys.productBalance(season.farmId, season.seasonId),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        financeApi.productBalance(season.farmId, season.seasonId, signal),
    })),
  });
  const failed = reads.find((read) => read.isError);
  const error = scope.error ?? failed?.error ?? null;
  const data: ProductBalanceRow[] | undefined =
    scope.isPending || reads.some((read) => read.isPending)
      ? undefined
      : reads.flatMap((read, index) =>
          (read.data?.varieties ?? []).map((row) => ({
            ...row,
            farmId: scope.seasons[index]?.farmId ?? '',
            seasonId: scope.seasons[index]?.seasonId ?? '',
          })),
        );
  return {
    data,
    error,
    isError: error !== null,
    isPending: data === undefined && error === null,
    refetch: () => {
      scope.refetch();
      for (const read of reads) void read.refetch();
    },
  };
}

/** The sales list, `shown` rows; search, channel and sort ride on pending keys (owner Q559 re-decided b, BR-63). */
export function useSalesQuery(
  farmId: string | null,
  filters: SaleFilters,
  sort: SaleSort,
  shown: number,
) {
  const { names, farmName } = useRecordNames(farmId);
  const pages = pagesFor(shown);
  const select = useCallback(
    (answer: EventsAnswer): SaleList =>
      shownList(answer, shown, (event) => saleRow(event, names, farmName(event.farmId)), true),
    [names, farmName, shown],
  );
  return useQuery({
    queryKey: financeKeys.sales(farmId, filters, sort, pages),
    queryFn: ({ signal }) =>
      financeApi.events(farmId, saleEventQuery(filters, sort), pages, signal),
    select,
    placeholderData: keepPreviousData,
  });
}

/** «Xidmət / Digər gəlir» (owner Q560 a, pending BR-65): null when the backend has no such read. */
export function useOtherIncomeQuery(farmId: string | null) {
  const { names, farmName } = useRecordNames(farmId);
  const select = useCallback(
    (answer: EventsAnswer | null): SaleList | null =>
      answer &&
      shownList(
        answer,
        answer.items.length,
        (event) => saleRow(event, names, farmName(event.farmId)),
        true,
      ),
    [names, farmName],
  );
  return useQuery({
    queryKey: financeKeys.otherIncome(farmId),
    queryFn: ({ signal }) => financeApi.otherIncome(farmId, signal),
    select,
  });
}

export function useCapexSummaryQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.capexSummary(farmId),
    queryFn: ({ signal }) => financeApi.capexSummary(farmId, signal),
  });
}

/**
 * The filter bar's category options: one per label, carrying the category of every farm under «Bütün bağlar» (the
 * `categoryId` comma list, owner Q559 re-decided b, BR-63).
 */
export function useCategoryFilterOptions(farmId: string | null, kind: FinanceKind) {
  const categories = useFinanceCategoriesQuery(farmId, kind).data ?? [];
  return [...new Set(categories.map((category) => category.name))]
    .map((name) => ({
      name,
      ids: categories
        .filter((category) => category.name === name)
        .map((category) => category.id)
        .join(','),
    }))
    .toSorted((a, b) => a.name.localeCompare(b.name, 'az'));
}

/** The pickers' categories (one farm, or every farm of the session under «Bütün bağlar»), a system row by its label. */
export function useFinanceCategoriesQuery(
  farmId: string | null,
  kind: FinanceKind | 'INCOME' | 'OTHER_INCOME',
) {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  const select = useCallback(
    (rows: Awaited<ReturnType<typeof financeApi.categories>>) =>
      rows.map((row) => ({ id: row.id, farmId: row.farmId, name: finCategoryName(row, t) })),
    [t],
  );
  return useQuery({
    queryKey: financeKeys.categories(farmId, kind),
    queryFn: ({ signal }) =>
      financeApi.categories(farmId ? [farmId] : farms.map((farm) => farm.id), kind, signal),
    select,
  });
}

/** The month's payroll; off for a role without the salaries read (BE SALARIES: Sahib, Mühasib; J7-14). */
export function useSalaryMonthQuery(farmId: string | null, month: string, enabled = true) {
  return useQuery({
    queryKey: financeKeys.salaries(farmId, month),
    queryFn: ({ signal }) => financeApi.salaries(farmId, month, signal),
    enabled,
  });
}

export function useSalaryPreviewQuery(body: SalaryPreviewRequest, enabled: boolean) {
  return useQuery({
    queryKey: financeKeys.salaryPreview(body),
    queryFn: ({ signal }) => financeApi.salaryPreview(body, signal),
    enabled,
  });
}

/** Record detail F6 (FN-4, AN-95), read with the record's farm (`farmId` required; null = «Bütün bağlar»). */
export function useExpenseDetailQuery(id: string, farmId: string | null) {
  const { names, farmName } = useRecordNames(farmId);
  const select = useCallback(
    (raw: ExpenseDetailRaw) => ({
      ...recordDetail(raw, names, farmName(raw.farmId)),
      fuelStock: raw.fuelStock === true,
    }),
    [names, farmName],
  );
  return useQuery({
    queryKey: financeKeys.expenseDetail(id),
    queryFn: ({ signal }) => financeApi.expenseDetail(id, farmId, signal),
    select,
  });
}
