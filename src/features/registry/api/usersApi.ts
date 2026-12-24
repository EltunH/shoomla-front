import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { isSystemRole, roleSchema, type Role } from '@/features/auth';
import { apiAllPages, apiRequest, type ApiBody, type ApiSchemas } from '@/shared/api';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { CUSTOM_ROLE_BASE, invalidateCustomRoles, type CustomRole } from './rolesApi';

/** The role on each scope farm when the roles differ per farm (group RE4, owner Q486 a; BR-11). */
export type FarmRole = { farmId: string; role: string };

/** Not in the backend contract: absent on its rows. */
type UserExtras = {
  /** The per-user rows per scope farm (Phase UPR, owner Q743 a / Q744 a / Q745 a; pending BR-185). */
  farmOverrides?: { farmId: string; hasOverride: boolean; roleChanged: boolean }[] | undefined;
};

/**
 * The role keys of a user write (openapi `role` + `customRoleId`, backend `cdf4568`, A C5): a created role is its base
 * role (`created`: 422 `3.2.5-custom-role` for another one) and its id; a system role alone, with `customRoleId: null`
 * when the user held a created role before (`held`), so a system role of the same base takes it away too.
 */
export function roleFields(
  role: string,
  held?: string,
  created: readonly CustomRole[] = [],
): { role: Role; customRoleId?: string | null } {
  if (!isSystemRole(role)) {
    const base = created.find((item) => item.id === role)?.baseRole ?? CUSTOM_ROLE_BASE;
    return { role: base, customRoleId: role };
  }
  return held !== undefined && !isSystemRole(held) ? { role, customRoleId: null } : { role };
}

/**
 * «Sistem girişi & Rollar» users: openapi `UserResponseDTO` (the Sahib's only). `status` is the backend's derived
 * value; the scope is `allFarms` or `farmIds` (names from the session orchards, `scopeFarmsOf`); `lastLoginAt` is the
 * «Son giriş» column (owner Q355 b); `active`, `createdAt`, `inviteSentAt` are parsed and not shown. A created role (group RE3, owner Q482 a) comes
 * as `customRoleId` beside its base `role`; the screens keep one role value, the created role's id when there is one.
 */
const userDtoSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  customRoleId: z.string().nullable(),
  active: z.boolean(),
  allFarms: z.boolean(),
  /** Z-20: the Sahib let this person move the period lock forward. */
  periodLockDelegate: z.boolean(),
  status: z.enum(['INACTIVE', 'LOCKED', 'INVITE_PENDING', 'ACTIVE']),
  lockedUntil: z.string().nullish(),
  lastLoginAt: z.string().nullish(),
  inviteSentAt: z.string().nullish(),
  farmIds: z.array(z.string()).optional(),
  farmRoles: z.array(z.object({ farmId: z.string(), role: z.string() })).optional(),
  /** The linked İşçilər person and its orchard (owner Q326 a; BR-71). */
  employee: z.object({ id: z.string(), farmId: z.string() }).nullable(),
  /** The prototype's «Qeyd» (owner Q519 b; BR-71). */
  note: z.string().nullable(),
  /** The R-53 flags per scope orchard; none for a Sahib (always allowed). */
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
  // Read as an optional key (BR-185 not in the backend yet): absent = no user follows anything but its role.
  farmOverrides: z
    .array(z.object({ farmId: z.string(), hasOverride: z.boolean(), roleChanged: z.boolean() }))
    .default([]),
}) satisfies z.ZodType<ApiSchemas['UserResponseDTO'] & UserExtras>;

/** The row for the screens: `role` = the created role's id when the user holds one, else the system role. */
export const userRowSchema = userDtoSchema.transform(
  ({ customRoleId, role, ...row }): typeof row & { role: string } => ({
    ...row,
    role: customRoleId ?? role,
  }),
);
export type UserRow = z.infer<typeof userRowSchema>;

/**
 * The orchards of a row's scope with the session's names (the Sahib's `/me` lists every orchard of the organisation,
 * archived ones too): every orchard for «Bütün bağlar»; an id the session lacks keeps «—».
 */
export function scopeFarmsOf(
  row: Pick<UserRow, 'allFarms' | 'farmIds'>,
  farms: readonly { id: string; name: string }[],
) {
  if (row.allFarms) return farms.map(({ id, name }) => ({ id, name }));
  return (row.farmIds ?? []).map((id) => ({
    id,
    name: farms.find((farm) => farm.id === id)?.name ?? '—',
  }));
}

type CreateBody = ApiBody<'/v1/users', 'post'>;
type UpdateBody = ApiBody<'/v1/users/{id}', 'patch'>;

/** The user's role on a farm: its farm role, else `role` when the farm is in its scope, else null (owner Q487 a). */
export function roleOnFarm(
  row: Pick<UserRow, 'allFarms' | 'farmIds' | 'farmRoles' | 'role'>,
  farmId: string,
) {
  if (row.allFarms) return row.role;
  if (!(row.farmIds ?? []).includes(farmId)) return null;
  return row.farmRoles?.find((item) => item.farmId === farmId)?.role ?? row.role;
}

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

/** Every write refreshes the list (status, scope, flags are the backend's) and the roles' user counts (RE3-19). */
function useUsersMutation<V, R>(mutationFn: (variables: V) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: usersKeys.all }),
        invalidateCustomRoles(queryClient),
      ]),
  });
}

/** «Yeni istifadəçi»: one `clientUuid` per content, sent again by a retry (openapi: the same account answers). */
export function useCreateUser() {
  const retryKey = useRetryKey();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Omit<CreateBody, 'clientUuid'>) =>
      apiRequest('/users', userRowSchema, {
        method: 'POST',
        body: { ...body, clientUuid: retryKey(body) } satisfies CreateBody,
      }),
    onSuccess: () => retryKey.done(),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: usersKeys.all }),
        invalidateCustomRoles(queryClient),
      ]),
  });
}

export const useUpdateUser = () =>
  useUsersMutation(({ id, body }: { id: string; body: UpdateBody }) =>
    apiRequest(one(id), userRowSchema, { method: 'PATCH', body }),
  );

/** Every account action answers the row (openapi `UserResponseDTO`). */
export type UserAction = 'deactivate' | 'activate' | 'unlock' | 'reset-password' | 'resend-invite';
export const useUserAction = () =>
  useUsersMutation(({ id, action }: { id: string; action: UserAction }) =>
    apiRequest(`${one(id)}/${action}`, userRowSchema, { method: 'POST' }),
  );

type DelegateBody = ApiBody<'/v1/users/{id}/period-lock-delegate', 'put'>;

/** Z-20 period-lock delegate (openapi `PUT /v1/users/{id}/period-lock-delegate`, owner Q501 a). */
export const useSetPeriodLockDelegate = () =>
  useUsersMutation(({ id, ...body }: DelegateBody & { id: string }) =>
    apiRequest(`${one(id)}/period-lock-delegate`, userRowSchema, { method: 'PUT', body }),
  );
