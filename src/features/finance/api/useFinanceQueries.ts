import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import { useCurrentUser } from '@/features/auth';
import { EMPTY_SALE_FILTERS } from '../records';
import { useMayaSeasons } from '../store/useMayaSeasonViewStore';
import type {
  SalaryPreviewRequest,
  ShipmentFilters,
  StorageLotFilters,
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
} from '../types';
import { LONG_LIST_FIRST, financeApi, financeKeys, pickBalances } from './financeApi';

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

/** Ziyan journal (AN-110); the last answer stays while a filter reloads. */
export function useWriteOffsQuery(farmId: string | null, filters: WriteOffFilters) {
  return useQuery({
    queryKey: financeKeys.writeOffs(farmId, filters),
    queryFn: ({ signal }) => financeApi.writeOffs(farmId, filters, signal),
    placeholderData: keepPreviousData,
  });
}

/** Göndərmələr (AN-112); the last answer stays while a filter or the next page loads. */
export function useShipmentsQuery(farmId: string | null, filters: ShipmentFilters, limit: number) {
  return useQuery({
    queryKey: financeKeys.shipments(farmId, filters, limit),
    queryFn: ({ signal }) => financeApi.shipments(farmId, filters, limit, signal),
    placeholderData: keepPreviousData,
  });
}

/** A sale's load card (AN-112); its record says it is a load (`isShipment`). */
export function useShipmentCardQuery(id: string) {
  return useQuery({
    queryKey: financeKeys.shipmentCard(id),
    queryFn: ({ signal }) => financeApi.shipmentCard(id, signal),
  });
}

/** Saxlama lotları (AN-111); the last answer stays while a filter reloads. */
export function useStorageLotsQuery(farmId: string | null, filters: StorageLotFilters) {
  return useQuery({
    queryKey: financeKeys.storageLots(farmId, filters),
    queryFn: ({ signal }) => financeApi.storageLots(farmId, filters, signal),
    placeholderData: keepPreviousData,
  });
}

/** Products and varieties of the lot form (AN-111). */
export function useStorageLotOptionsQuery(farmId: string, isPurchase: boolean) {
  return useQuery({
    queryKey: financeKeys.storageLotOptions(farmId, isPurchase),
    queryFn: farmId
      ? ({ signal }) => financeApi.storageLotOptions(farmId, isPurchase, signal)
      : skipToken,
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

/** A lot's card (AN-111). */
export function useStorageLotQuery(id: string) {
  return useQuery({
    queryKey: financeKeys.storageLot(id),
    queryFn: ({ signal }) => financeApi.storageLot(id, signal),
  });
}

/** Inter-farm NET debts (AN-102). */
export function useInterFarmQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.interFarm(farmId),
    queryFn: ({ signal }) => financeApi.interFarm(farmId, signal),
  });
}

/** «Bu gün» (owner Q557 a): payroll-today, the due credits and the salary months not booked. */
export function useTodayQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.today(farmId),
    queryFn: ({ signal }) => financeApi.today(farmId, signal),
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

/**
 * One group of Məsrəf (or, with `kind`, Sərmayə) rows; `enabled` false for «Ödəniləsilər» when the role cannot pay (the
 * rows go to the one list).
 */
export function useExpensesQuery(
  farmId: string | null,
  group: ExpenseGroup,
  filters: ExpenseFilters,
  limit: number,
  { enabled = true, kind = 'EXPENSE' }: { enabled?: boolean; kind?: FinanceKind } = {},
) {
  return useQuery({
    queryKey: financeKeys.expenses(farmId, kind, group, filters, limit),
    queryFn: ({ signal }) => financeApi.expenses(farmId, kind, group, filters, limit, signal),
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

export function useMayaExplainQuery(farmId: string | null, filters: MayaFilters, limit: number) {
  const seasons = useMayaSeasons();
  return useQuery({
    queryKey: financeKeys.mayaExplain(farmId, filters, limit, seasons),
    // The answer carries its filters: a previous answer on screen must not read under the new ones.
    queryFn: async ({ signal }) => ({
      ...(await financeApi.mayaExplain(farmId, filters, limit, seasons, signal)),
      filters,
    }),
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
  filters: Omit<MayaFilters, 'categoryId'>,
) {
  const seasons = useMayaSeasons();
  return useQuery({
    queryKey: financeKeys.mayaCategories(farmId, filters, seasons),
    queryFn: ({ signal }) => financeApi.mayaCategories(farmId, filters, seasons, signal),
    placeholderData: keepPreviousData,
  });
}

export function useIncomeSummaryQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.incomeSummary(farmId),
    queryFn: ({ signal }) => financeApi.incomeSummary(farmId, signal),
  });
}

export function useProductBalanceQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.productBalance(farmId),
    queryFn: ({ signal }) => financeApi.productBalance(farmId, signal),
  });
}

export function useSalesQuery(
  farmId: string | null,
  filters: SaleFilters,
  sort: SaleSort,
  limit: number,
) {
  return useQuery({
    queryKey: financeKeys.sales(farmId, filters, sort, limit),
    queryFn: ({ signal }) => financeApi.sales(farmId, 'SALES', filters, sort, limit, signal),
    placeholderData: keepPreviousData,
  });
}

/** «Xidmət / Digər gəlir» (AN-97): no filters in the prototype. */
export function useOtherIncomeQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.otherIncome(farmId),
    queryFn: ({ signal }) =>
      financeApi.sales(farmId, 'OTHER', EMPTY_SALE_FILTERS, null, LONG_LIST_FIRST, signal),
  });
}

export function useCapexSummaryQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.capexSummary(farmId),
    queryFn: ({ signal }) => financeApi.capexSummary(farmId, signal),
  });
}

export function useFinanceCategoriesQuery(
  farmId: string | null,
  kind: FinanceKind | 'INCOME' | 'OTHER_INCOME',
) {
  return useQuery({
    queryKey: financeKeys.categories(farmId, kind),
    queryFn: ({ signal }) => financeApi.categories(farmId, kind, signal),
  });
}

export function useSalaryMonthQuery(farmId: string | null, month: string) {
  return useQuery({
    queryKey: financeKeys.salaries(farmId, month),
    queryFn: ({ signal }) => financeApi.salaries(farmId, month, signal),
  });
}

export function useSalaryPreviewQuery(body: SalaryPreviewRequest, enabled: boolean) {
  return useQuery({
    queryKey: financeKeys.salaryPreview(body),
    queryFn: ({ signal }) => financeApi.salaryPreview(body, signal),
    enabled,
  });
}

/** Record detail F6 (FN-4, AN-95). */
export function useExpenseDetailQuery(id: string) {
  return useQuery({
    queryKey: financeKeys.expenseDetail(id),
    queryFn: ({ signal }) => financeApi.expenseDetail(id, signal),
  });
}
