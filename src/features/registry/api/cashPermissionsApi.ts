import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest, queryRoots, type ApiBody, type ApiQuery, type ApiSchemas } from '@/shared/api';
import { staffRowSchema } from '../schemas';
import type { KassaFarm } from '../kassaText';
import { catalogKeys } from './catalogApi';
import { usersKeys } from './usersApi';

/**
 * «Kassa icazəsi» (R-53, BW8c4): a grant is person × orchard × direction, the Owner only (openapi
 * `FinanceSubject.CASH_PERMISSIONS`). Both flags go at once: an employee on its own orchard
 * (`PUT /v1/employees/{id}/cash-permission`, answer the employee row), a system user per scope orchard
 * (`GET / PUT /v1/users/{id}/cash-permission`, answer `UserCashPermissionResponseDTO`).
 */
const userCashSchema: z.ZodType<ApiSchemas['UserCashPermissionResponseDTO']> = z.object({
  userId: z.string(),
  farmId: z.string(),
  cashPay: z.boolean(),
  cashReceive: z.boolean(),
});

export type CashPerson = 'EMPLOYEE' | 'USER';

type EmployeeCashBody = ApiBody<'/v1/employees/{id}/cash-permission', 'put'>;
type UserCashBody = ApiBody<'/v1/users/{id}/cash-permission', 'put'>;

export type CashPermissionChange = EmployeeCashBody &
  UserCashBody & {
    personType: CashPerson;
    personId: string;
  };

type Flags = Pick<KassaFarm, 'canPayOut' | 'canReceive'>;

const userPath = (id: string) => `/users/${encodeURIComponent(id)}/cash-permission`;

async function setCash({ personType, personId, ...body }: CashPermissionChange): Promise<Flags> {
  if (personType === 'EMPLOYEE') {
    const row = await apiRequest(
      `/employees/${encodeURIComponent(personId)}/cash-permission`,
      staffRowSchema,
      { method: 'PUT', body: body satisfies EmployeeCashBody },
    );
    return { canPayOut: row.canPayOut, canReceive: row.canReceive };
  }
  const grant = await apiRequest(userPath(personId), userCashSchema, {
    method: 'PUT',
    body: body satisfies UserCashBody,
  });
  return { canPayOut: grant.cashPay, canReceive: grant.cashReceive };
}

/**
 * Both flags of one person on one orchard. A change reaches every payer / receiver picker (field work, finance,
 * materials read the people of `/v1/employees`) and the lists that show the summary.
 */
export function useSetCashPermission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setCash,
    onSuccess: () =>
      Promise.all(
        [catalogKeys.tab('staff'), usersKeys.all, queryRoots.fieldWork, queryRoots.finance].map(
          (queryKey) => queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}

/**
 * A system user's grants on each scope orchard (`GET /v1/users/{id}/cash-permission?farmId`, one read per orchard):
 * the orchards in scope order with the backend's flags; `loading` until every read answered, `failed` when one did not.
 */
export function useUserCashFarms(userId: string, farms: readonly { id: string; name: string }[]) {
  const reads = useQueries({
    queries: farms.map((farm) => ({
      queryKey: [...usersKeys.all, 'cash', userId, farm.id] as const,
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        apiRequest(userPath(userId), userCashSchema, {
          query: { farmId: farm.id } satisfies ApiQuery<'/v1/users/{id}/cash-permission', 'get'>,
          signal,
        }),
    })),
  });
  return {
    farms: farms.map((farm, index): KassaFarm => ({
      farmId: farm.id,
      farmName: farm.name,
      canPayOut: reads[index]?.data?.cashPay === true,
      canReceive: reads[index]?.data?.cashReceive === true,
    })),
    loading: reads.some((read) => read.isPending),
    failed: reads.some((read) => read.isError),
  };
}
