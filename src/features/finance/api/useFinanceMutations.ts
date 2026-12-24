import { useMutation, useQueryClient } from '@tanstack/react-query';
import { materialKeys } from '@/features/materials';
import { plantingKeys } from '@/features/plantings';
import { partyKeys } from '@/features/registry';
import { isApiError, queryRoots, type ApiBody } from '@/shared/api';
import type {
  PurchaseLotRequest,
  StorageLotRequest,
  DamageCancel,
  DamageValueBody,
  WriteOffRequest,
  CashCountRequest,
  CashOperationRequest,
  OpeningBalanceCancel,
  OpeningBalanceRequest,
  ExpenseRequest,
  ExpenseRow,
  IncomeRequest,
  PaymentRequest,
  PayPeriod,
  SaleRequest,
  VoidRequest,
} from '../types';
import { financeApi, financeKeys } from './financeApi';

/**
 * A payment or its void moves the kassa, the cashbook and the payee's balance: every finance read changes, and so does
 * the registry's party balance (AN-2). Also after a 409 (the kassa or the receipt moved meanwhile), a 404 (the
 * record is gone) or a 422 on a load or lot closed meanwhile, or on a count whose kassa moved (`3.9.5-count`), so the
 * screen shows the live state.
 */
function useFinanceRefresh() {
  const queryClient = useQueryClient();
  return (error: Error | null) =>
    !error ||
    (isApiError(error) &&
      (error.status === 409 ||
        error.status === 404 ||
        error.rule === 'ship-closed' ||
        error.rule === 'lot-closed' ||
        error.rule === '3.9.5-count'))
      ? Promise.all([
          queryClient.invalidateQueries({ queryKey: financeKeys.all }),
          !error && queryClient.invalidateQueries({ queryKey: partyKeys.all }),
        ])
      : undefined;
}

export function useCreatePaymentMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: (body: PaymentRequest) => financeApi.createPayment(body),
    onSettled: (_data, error) => refresh(error),
  });
}

/**
 * A crew's pay period (owner Q707 a, pending BR-149): the chip reads it from the payables, so the next click waits for
 * that read; «Bu gün» and the section sums follow without holding the chip.
 */
export function useSetCrewPayPeriodMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      categoryId,
      ...body
    }: {
      categoryId: string;
      farmId: string;
      period: PayPeriod;
    }) => financeApi.setCrewPayPeriod(categoryId, body),
    onSettled: (_data, _error, { farmId }) => {
      void queryClient.invalidateQueries({ queryKey: financeKeys.today(farmId) });
      void queryClient.invalidateQueries({ queryKey: financeKeys.balanceSummary(farmId) });
      return queryClient.invalidateQueries({ queryKey: financeKeys.balances(farmId, 'PAYABLE') });
    },
  });
}

export function useCancelPaymentMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: ({ id, ...body }: VoidRequest & { id: string }) =>
      financeApi.cancelPayment(id, body),
    onSettled: (_data, error) => refresh(error),
  });
}

/** Ziyan record: a store or field material also moves stock to unusable. */
export function useCreateWriteOffMutation() {
  const refresh = useFinanceRefresh();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: WriteOffRequest) => financeApi.createWriteOff(request),
    onSettled: (_data, error, request) =>
      Promise.all([
        refresh(error),
        request.kind !== 'entry' &&
          (!error || (isApiError(error) && error.status === 409)) &&
          Promise.all([
            queryClient.invalidateQueries({ queryKey: materialKeys.farm(request.body.farmId) }),
            queryClient.invalidateQueries({ queryKey: materialKeys.farm(null) }),
          ]),
      ]),
  });
}

/** Ziyan value (AN-110): the journal, its stats and the Gəlir «Ziyan — bu il» line change. */
export function useSetWriteOffValueMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: ({ id, ...body }: DamageValueBody & { id: string }) =>
      financeApi.setWriteOffValue(id, body),
    onSettled: (_data, error) => refresh(error),
  });
}

/**
 * A new lot: own harvest `POST /v1/finance/storage-lots`, a purchase `POST /v1/finance/lots` with its expense, so the
 * money reads change. Both answer the new lot's id and number.
 */
export function useCreateStorageLotMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: (
      lot:
        | { isPurchase: false; body: StorageLotRequest }
        | { isPurchase: true; body: PurchaseLotRequest },
    ) =>
      lot.isPurchase
        ? financeApi.createPurchaseLot(lot.body)
        : financeApi.createStorageLot(lot.body),
    onSettled: (_data, error) => refresh(error),
  });
}

type LotAction = { id: string; farmId: string } & (
  { mode: 'close' } | { mode: 'reopen'; reason: string }
);

/** Close or reopen a lot (Sahib): the remainder's Ziyan row comes or goes, so every finance read changes. */
export function useStorageLotCloseMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: (action: LotAction) =>
      action.mode === 'close'
        ? financeApi.closeStorageLot(action.id, action.farmId).then(() => undefined)
        : financeApi.reopenStorageLot(action.id, action.farmId, action.reason),
    onSettled: (_data, error) => refresh(error),
  });
}

/** Load reminder days (`PUT /v1/finance/sales/{id}/reminder`): the list's amber line changes. */
export function useSetShipmentReminderMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: ({ id, farmId, days }: { id: string; farmId: string; days: number }) =>
      financeApi.setShipmentReminder(id, farmId, days),
    onSettled: (_data, error) => refresh(error),
  });
}

/** Close or reopen a load (`POST /v1/finance/sales/{id}/close|reopen`, Sahib): its figures freeze or go live again. */
export function useShipmentCloseMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: (action: LotAction) =>
      action.mode === 'close'
        ? financeApi.closeShipment(action.id, action.farmId)
        : financeApi.reopenShipment(action.id, action.farmId, action.reason),
    onSettled: (_data, error) => refresh(error),
  });
}

/** Ziyan cancel of a record by hand (`…/damage-entries/{id}/cancel`, a settlement write). */
export function useCancelWriteOffMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: ({ id, ...body }: DamageCancel & { id: string }) =>
      financeApi.cancelWriteOff(id, body),
    onSettled: (_data, error) => refresh(error),
  });
}

/** Kassa count F8 (AN-101): the difference becomes a kassa record, every finance read changes. */
export function useCreateCashCountMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: (body: CashCountRequest) => financeApi.createCashCount(body),
    onSettled: (_data, error) => refresh(error),
  });
}

export function useCreateCashOperationMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: (body: CashOperationRequest) => financeApi.createCashOperation(body),
    onSettled: (_data, error) => refresh(error),
  });
}

export function useCreateExpenseMutation() {
  const refresh = useFinanceRefresh();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ExpenseRequest) => financeApi.createExpense(body),
    onSettled: (_data, error, body) =>
      Promise.all([
        refresh(error),
        // A kvartal line goes to the variety cost price the plantings season shows (S8:26); a Sərmayə stays out of it.
        !error &&
          body.kind === 'EXPENSE' &&
          body.lines &&
          queryClient.invalidateQueries({ queryKey: plantingKeys.farm(body.farmId) }),
      ]),
  });
}

export function useCreateIncomeMutation() {
  const refresh = useFinanceRefresh();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SaleRequest | IncomeRequest) => financeApi.createIncome(body),
    onSettled: (_data, error, body) =>
      Promise.all([
        refresh(error),
        // A pending «qaldı» tara receipt (S3 B11d2, gate G-1 / G-2) or the sale's tara lines (S3 FC2) were written
        // too: every tara list and the form preview (its next `TA-` number) re-read.
        !error &&
          ('categoryId' in body ? body.taraMove : body.taraLines?.length) &&
          queryClient.invalidateQueries({ queryKey: materialKeys.all }),
        // A sale changes what is sold and left of the season the plantings show.
        !error &&
          !('categoryId' in body) &&
          queryClient.invalidateQueries({ queryKey: plantingKeys.farm(body.farmId) }),
      ]),
  });
}

export function useCalculateSalariesMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: financeApi.calculateSalaries,
    onSettled: (_data, error) => refresh(error),
  });
}

export function useSaveMayaForecastMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: financeApi.saveMayaForecast,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: financeKeys.all }),
  });
}

/** «+ İlkin qalıq» (AN-167): the party balances, the list and the Registry re-read after it. */
export function useCreateOpeningBalanceMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: (body: OpeningBalanceRequest) => financeApi.createOpeningBalance(body),
    onSettled: (_data, error) => refresh(error),
  });
}

export function useCancelOpeningBalanceMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: ({ id, ...body }: OpeningBalanceCancel & { id: string }) =>
      financeApi.cancelOpeningBalance(id, body),
    onSettled: (_data, error) => refresh(error),
  });
}

export function useCancelCashOperationMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: ({ id, ...body }: VoidRequest & { id: string }) =>
      financeApi.cancelCashOperation(id, body),
    onSettled: (_data, error) => refresh(error),
  });
}

/** The void of a kassa count (owner Q552 re-decided b, pending BR-68). */
export function useVoidCashCountMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: ({ id, ...body }: VoidRequest & { id: string }) =>
      financeApi.voidCashCount(id, body),
    onSettled: (_data, error) => refresh(error),
  });
}

/**
 * «Tarixi saxla» (AN-108): the record's date moves every list, kassa, Maya and party read. A refusal refetches the
 * detail, so the lock or payment line shows the backend's current figure.
 */
export function useSetBusinessDateMutation() {
  const refresh = useFinanceRefresh();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: { id: string } & ApiBody<'/v1/finance/events/{id}/business-date', 'patch'>) =>
      financeApi.setBusinessDate(id, body),
    // The answer is the detail: the open dialog shows the new date before the refetch lands.
    onSuccess: (detail, { id }) => queryClient.setQueryData(financeKeys.expenseDetail(id), detail),
    onSettled: (_data, error, { id }) =>
      Promise.all([
        refresh(error),
        error && queryClient.invalidateQueries({ queryKey: financeKeys.expenseDetail(id) }),
      ]),
  });
}

/**
 * The supplier write «Yadda saxla» (BR-98, owner Q639 a; NT-2): the record joins the party's debts, so every finance
 * read moves (the row's «Ödə», «Verəcək», the party balances). A refusal refetches the detail (a 409 reads the new stamp).
 */
export function useSetPartyMutation() {
  const refresh = useFinanceRefresh();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: string;
      farmId: string;
      updatedAt: string;
      partyId: string;
    }) => financeApi.setParty(id, body),
    onSuccess: (detail, { id }) => queryClient.setQueryData(financeKeys.expenseDetail(id), detail),
    onSettled: (_data, error, { id }) =>
      Promise.all([
        refresh(error),
        error && queryClient.invalidateQueries({ queryKey: financeKeys.expenseDetail(id) }),
      ]),
  });
}

/**
 * F7 from a Məsrəf row: a typed-in or salary event goes to `/finance/events/{id}/cancel`, a purchase row to the void of
 * its own document: a material or fuel purchase (its stock goes too, so those reads refresh) or a lot.
 */
export function useVoidExpenseMutation() {
  const refresh = useFinanceRefresh();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ row, reason }: { row: ExpenseRow; reason: string }) => {
      // The record's own farm (D-j2): a purchase is voided in its orchard too (OQ-2 c).
      const body = { farmId: row.farmId, reason };
      // A tara purchase has no void of its own: its money record is voided, the receipt stays (P:16312; BE
      // fin-event.service.ts:336).
      if (row.source !== 'PURCHASE' || row.sourceModule === 'tara')
        return financeApi.cancelEvent(row.id, body);
      // The document behind the row is voided; the table offers no × for another module or without the document.
      if (row.sourceId && row.sourceModule === 'lot')
        return financeApi.cancelPurchaseLot(row.sourceId, body);
      if (row.sourceId && row.sourceModule === 'fuel')
        return financeApi.voidFuelPurchase(row.sourceId, body);
      if (row.sourceId && row.sourceModule === 'materials')
        return financeApi.voidPurchase(row.sourceId, body);
      throw new Error(`No void for a purchase of ${String(row.sourceModule)}`);
    },
    onSettled: (_data, error, { row }) =>
      Promise.all([
        refresh(error),
        !error &&
          row.source === 'PURCHASE' &&
          row.sourceModule !== 'lot' &&
          queryClient.invalidateQueries({
            // The tank gets its litres back.
            queryKey: row.sourceModule === 'fuel' ? queryRoots.machinery : materialKeys.all,
          }),
        // A sale's tara comes back with its void; a sale and a kvartal's expense leave the figures the plantings show.
        // The row names neither, so every such void reads them again.
        !error &&
          row.kind === 'INCOME' &&
          queryClient.invalidateQueries({ queryKey: materialKeys.all }),
        !error &&
          row.kind !== 'CAPEX' &&
          queryClient.invalidateQueries({ queryKey: plantingKeys.farm(row.farmId) }),
      ]),
  });
}
