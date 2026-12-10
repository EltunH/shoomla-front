import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { isSystemRole, roleSchema, type Role } from '@/features/auth';
import { apiAllPages, apiRequest, type ApiBody, type ApiSchemas } from '@/shared/api';
import { useClientUuid } from './catalogApi';
import { CUSTOM_ROLE_BASE, invalidateCustomRoles } from './rolesApi';

/** The role on each scope farm when the roles differ per farm (group RE4, owner Q486 a; AN-312, pending BR-11). */
export type FarmRole = { farmId: string; role: string };

/** BR-71 extras of the mock (Q494 a): the backend row has none of them yet. */
type UserExtras = {
  /** Absent when the user has `role` on every farm of its scope. */
  farmRoles?: FarmRole[] | undefined;
  /** The linked İşçilər person and its orchard (AN-262, owner Q326 a). */
  employee?: { id: string; farmId: string } | null | undefined;
  /** The prototype's «Qeyd» (AN-261, owner Q519 b / Q353 a; pending BR-71). */
  note?: string | null | undefined;
  /** The R-53 flags per scope orchard (Q520 a; the dialog reads `GET /v1/users/{id}/cash-permission`, BW8c4). */
  cash?:
    { farmId: string; farmName: string; canPayOut: boolean; canReceive: boolean }[] | undefined;
  /** The per-user rows per scope farm (Phase UPR, owner Q743 a / Q744 a / Q745 a; pending BR-185). */
  farmOverrides?: { farmId: string; hasOverride: boolean; roleChanged: boolean }[] | undefined;
};

/**
 * The role keys of a user write (openapi `role` + `customRoleId`, backend `cdf4568`, A C5): a created role is its base
 * role and its id; a system role alone, with `customRoleId: null` when the user held a created role before (`held`), so
 * a system role of the same base takes it away too.
 */
export function roleFields(
  role: string,
  held?: string,
): { role: Role; customRoleId?: string | null } {
  if (!isSystemRole(role)) return { role: CUSTOM_ROLE_BASE, customRoleId: role };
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
  employee: z.object({ id: z.string(), farmId: z.string() }).nullish(),
  note: z.string().nullish(),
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

/**
 * `role` is then the first farm's (AN-312); the rights per farm come from `/me` `permissions` (RE5, AN-314). `note`:
 * the user note, `null` clears it (AN-261, pending BR-71, owner Q519 b).
 */
type WithExtras = {
  farmRoles?: FarmRole[];
  note?: string | null;
  /** The linked İşçilər person (owner Q622 a, pending BR-71); `null` takes the link away. */
  employeeId?: string | null;
};
type CreateBody = ApiBody<'/v1/users', 'post'> & WithExtras;
type UpdateBody = ApiBody<'/v1/users/{id}', 'patch'> & WithExtras;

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

/** «Yeni istifadəçi»: one `clientUuid` per open form, sent again by a retry (openapi: the same account answers). */
export function useCreateUser() {
  const uuid = useClientUuid();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Omit<CreateBody, 'clientUuid'>) =>
      apiRequest('/users', userRowSchema, {
        method: 'POST',
        body: { ...body, clientUuid: uuid.take() } satisfies CreateBody,
      }),
    onSuccess: () => uuid.done(),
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
