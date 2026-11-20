import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { roleSchema, type Role } from '@/features/auth';
import { apiAllPages, apiCommand, apiRequest, type ApiBody } from '@/shared/api';

/**
 * «Sistem girişi & Rollar» users (backend 3.02-users.md :59-72, the Sahib's only): one row per account of the
 * organisation. `status` is the backend's derived value (:102, owner Q323 b); `farms` the scope's orchards with names
 * (every orchard for «Bütün bağlar»); `cash` the R-53 flags per scope orchard (AN-259, empty for a Sahib, always
 * allowed); `employee` the linked İşçilər person and its orchard (AN-262, owner Q326 a); `note` AN-261. NOT IN BACKEND YET as one row
 * shape (docs/API_NEEDS.md AN-260), names (inferred).
 */
export const userRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  allFarms: z.boolean(),
  farms: z.array(z.object({ id: z.string(), name: z.string() })),
  status: z.enum(['ACTIVE', 'DEACTIVATED', 'LOCKED', 'INVITED']),
  lockedUntil: z.string().nullable(),
  employee: z.object({ id: z.string(), farmId: z.string() }).nullable(),
  note: z.string().nullable(),
  /** Z-20: the Sahib let this person move the period lock forward (openapi `UserResponseDTO`). */
  periodLockDelegate: z.boolean(),
  // BR-71 extra (the backend has no per-row summary; the dialog reads `GET /v1/users/{id}/cash-permission`, BW8c4).
  cash: z
    .array(
      z.object({
        farmId: z.string(),
        farmName: z.string(),
        canPayOut: z.boolean(),
        canReceive: z.boolean(),
      }),
    )
    .optional(),
  updatedAt: z.string(),
});
export type UserRow = z.infer<typeof userRowSchema>;

/** The form's fields (3.02-users.md:92-93); the e-mail on a create only (:64). */
export type UserFields = {
  name: string;
  role: Role;
  allFarms: boolean;
  farmIds: string[];
  note: string | null;
};

export const usersKeys = {
  all: ['users'] as const,
  list: () => [...usersKeys.all, 'list'] as const,
};

const one = (id: string) => `/users/${encodeURIComponent(id)}`;

export function useUsersQuery() {
  return useQuery({
    queryKey: usersKeys.list(),
    queryFn: ({ signal }) => apiAllPages('/users', userRowSchema, {}, signal),
  });
}

/** Every write refreshes the list (status, scope, flags are the backend's). */
function useUsersMutation<V, R>(mutationFn: (variables: V) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: usersKeys.all }),
  });
}

export const useCreateUser = () =>
  useUsersMutation((body: UserFields & { email: string }) =>
    apiRequest('/users', userRowSchema, { method: 'POST', body }),
  );

export const useUpdateUser = () =>
  useUsersMutation(({ id, body }: { id: string; body: UserFields & { updatedAt: string } }) =>
    apiRequest(one(id), userRowSchema, { method: 'PATCH', body }),
  );

/** deactivate / activate / unlock answer the row; reset-password / resend-invite send an e-mail (204). */
export type UserAction = 'deactivate' | 'activate' | 'unlock' | 'reset-password' | 'resend-invite';
export const useUserAction = () =>
  useUsersMutation(({ id, action }: { id: string; action: UserAction }) =>
    apiCommand(`${one(id)}/${action}`, { method: 'POST' }),
  );

type DelegateBody = ApiBody<'/v1/users/{id}/period-lock-delegate', 'put'>;

/** Z-20 period-lock delegate (openapi `PUT /v1/users/{id}/period-lock-delegate`, owner Q501 a). */
export const useSetPeriodLockDelegate = () =>
  useUsersMutation(({ id, ...body }: DelegateBody & { id: string }) =>
    apiRequest(`${one(id)}/period-lock-delegate`, userRowSchema, { method: 'PUT', body }),
  );
