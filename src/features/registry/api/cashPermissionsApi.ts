import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest, queryRoots } from '@/shared/api';
import { catalogKeys } from './catalogApi';
import { usersKeys } from './usersApi';

/**
 * «Kassa icazəsi» write (AN-259, names inferred): R-53 permission = person × orchard × direction (Backend Handoff.md
 * :302), the Sahib only; the answer is the person's two flags on that orchard.
 */
export const cashPermissionSchema = z.object({
  personType: z.enum(['EMPLOYEE', 'USER']),
  personId: z.string(),
  farmId: z.string(),
  canPayOut: z.boolean(),
  canReceive: z.boolean(),
});
export type CashPermission = z.infer<typeof cashPermissionSchema>;

export type CashPermissionChange = {
  personType: CashPermission['personType'];
  personId: string;
  farmId: string;
  direction: 'OUT' | 'IN';
  allowed: boolean;
};

/**
 * One flag of one person on one orchard. A change reaches every payer / receiver picker (field work, finance,
 * materials read the people of `/v1/employees`) and the lists that show the summary.
 */
export function useSetCashPermission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CashPermissionChange) =>
      apiRequest('/cash-permissions', cashPermissionSchema, { method: 'PUT', body }),
    onSuccess: () =>
      Promise.all(
        [catalogKeys.tab('staff'), usersKeys.all, queryRoots.fieldWork, queryRoots.finance].map(
          (queryKey) => queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}
