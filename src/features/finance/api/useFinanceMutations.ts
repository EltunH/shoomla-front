import { useMutation, useQueryClient } from '@tanstack/react-query';
import { partyKeys } from '@/features/registry';
import { isApiError } from '@/shared/api';
import type { CashOperationRequest, PaymentRequest } from '../types';
import { financeApi, financeKeys } from './financeApi';

/**
 * A payment or its void moves the kassa, the cashbook and the payee's balance: every finance read changes, and so does
 * the registry's party balance (AN-2). Also after a 409 (the kassa or the receipt moved meanwhile), so the modal's
 * figures are the live ones.
 */
function useFinanceRefresh() {
  const queryClient = useQueryClient();
  return (error: Error | null) =>
    !error || (isApiError(error) && error.status === 409)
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

export function useCancelPaymentMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      financeApi.cancelPayment(id, reason),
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

export function useCancelCashOperationMutation() {
  const refresh = useFinanceRefresh();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      financeApi.cancelCashOperation(id, reason),
    onSettled: (_data, error) => refresh(error),
  });
}
