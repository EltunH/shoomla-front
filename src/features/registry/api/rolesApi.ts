import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { isSystemRole } from '@/features/auth';
import { apiRequest, isApiError } from '@/shared/api';
import { MODULES, type ModuleId } from '@/shared/config/routes';
import { useClientUuid } from './catalogApi';

/** A role's level in one nav module: görmür / baxır (yalnız oxu) / tam (P:7878, P:10099-10103). */
export const roleLevelSchema = z.enum(['NONE', 'VIEW', 'FULL']);
export type RoleLevel = z.infer<typeof roleLevelSchema>;

/**
 * `GET /v1/roles?farmId=` (group RE1, owner Q458 b, Müzakirə 2026-11-19 1b): the six roles of one farm, a level for
 * every nav module (an exhaustive record: a module missing from the answer is a contract error, not a blank cell), the
 * «əlavə icazə» toggles of the modules (group RE2, Müzakirə 1a; AN-309) and the row's concurrency token. The Sahib's
 * only (`@Requires(USERS, READ)`, role.controller.ts:21). NOT IN BACKEND YET in this shape (AN-308, AN-309, pending
 * BR-10: today no `farmId`, no toggles, subject × action sets over 11 modules, AN-267).
 */
export const roleRowSchema = z.object({
  // One of the six system codes, or the id of a role the Sahib created (group RE3, owner Q482 a; AN-310).
  role: z.string(),
  updatedAt: z.string(),
  modules: z.record(z.enum(MODULES), roleLevelSchema),
  toggles: z.array(
    z.object({
      module: z.enum(MODULES),
      // A string, not an enum: a key the app has no label for yet is left out of the modal, not a broken matrix (RE2-16).
      key: z.string(),
      on: z.boolean(),
      // A write right: off and locked while its module is below Tam (owner Q484 a); «Pul məbləğlərini görür» (Q488 a)
      // and the Reyestr salary and delete (Q575 c) are not bound to it.
      requiresFull: z.boolean(),
    }),
  ),
});
export type RoleRow = z.infer<typeof roleRowSchema>;

/**
 * The «əlavə icazə» toggles the app has labels for (Müzakirə 2026-11-19 1a): günlük haqqı (Z-13), planı ləğv, PHI, pul
 * məbləğləri (R-63), dövrü bağlamaq, maaş (W8-26), silmə. Which module carries which, and its value, are the API's
 * (owner Q483 a; AN-309, pending BR-10).
 */
export const ROLE_TOGGLES = [
  'SET_DAY_RATE',
  'CANCEL_PLAN',
  'RESOLVE_PHI',
  'SEE_MONEY',
  'LOCK_PERIOD',
  'SET_SALARY',
  'DELETE',
] as const;
export type RoleToggle = (typeof ROLE_TOGGLES)[number];
export const isRoleToggle = (key: string): key is RoleToggle =>
  (ROLE_TOGGLES as readonly string[]).includes(key);

const rolesKey = (farmId: string) => ['roles', farmId] as const;
const customRolesKey = ['custom-roles'] as const;

/**
 * `GET /v1/custom-roles` (group RE3, owner Q482 a, «Tövsiyəm»): the roles the Sahib created, the organisation's, in
 * creation order, each with the number of users holding it on any farm (the backend counts; Müzakirə 1d). NOT IN
 * BACKEND YET (AN-310, pending BR-10).
 */
export const customRoleSchema = z.object({
  id: z.string(),
  name: z.string(),
  userCount: z.number().int(),
});
export type CustomRole = z.infer<typeof customRoleSchema>;

export function useCustomRolesQuery() {
  return useQuery({
    queryKey: customRolesKey,
    queryFn: ({ signal }) => apiRequest('/custom-roles', z.array(customRoleSchema), { signal }),
  });
}

/** A role's label: a system role's own text, a created role's name, «—» while it is unknown. */
export function useRoleLabel() {
  const { t } = useTranslation();
  const custom = useCustomRolesQuery();
  return (role: string) =>
    isSystemRole(role)
      ? t(`shell.roles.${role}`)
      : (custom.data?.find((item) => item.id === role)?.name ?? '—');
}

/** A created role changes the columns of every farm and the user form: both are read again. */
function useInvalidateRoles() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['roles'] }),
      queryClient.invalidateQueries({ queryKey: customRolesKey }),
    ]);
}

/** A user's role changes a role's user count (RE3-19). */
export const invalidateCustomRoles = (queryClient: ReturnType<typeof useQueryClient>) =>
  queryClient.invalidateQueries({ queryKey: customRolesKey });

/**
 * «Yeni rol» `POST /v1/custom-roles` `{clientUuid, name}` → the role (P:16591-16592; AN-310): one `clientUuid` per open
 * form, sent again by a retry; a folded duplicate of any role name answers 409 DUPLICATE.
 */
export function useCreateRole() {
  const uuid = useClientUuid();
  const invalidate = useInvalidateRoles();
  return useMutation({
    mutationFn: (name: string) =>
      apiRequest('/custom-roles', customRoleSchema, {
        method: 'POST',
        body: { clientUuid: uuid.take(), name },
      }),
    onSuccess: () => {
      uuid.done();
      return invalidate();
    },
  });
}

/**
 * «Rolu sil» `DELETE /v1/custom-roles/{id}` → the role (P:10119-10120; AN-310): a role with users answers 422 rule
 * `role-in-use` with `details.userCount` (Müzakirə 1d). Either way the lists are read again.
 */
export function useDeleteRole() {
  const invalidate = useInvalidateRoles();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/custom-roles/${encodeURIComponent(id)}`, customRoleSchema, {
        method: 'DELETE',
      }),
    onSettled: () => invalidate(),
  });
}

/** The user count of a `role-in-use` refusal, or null for any other error. */
export function roleInUseCount(error: unknown) {
  if (!isApiError(error) || error.rule !== 'role-in-use') return null;
  const { details } = error;
  return typeof details === 'object' &&
    details !== null &&
    'userCount' in details &&
    typeof details.userCount === 'number'
    ? details.userCount
    : null;
}

export function useRolesQuery(farmId: string | null) {
  return useQuery({
    queryKey: rolesKey(farmId ?? ''),
    queryFn: ({ signal }) =>
      apiRequest('/roles', z.array(roleRowSchema), { query: { farmId: farmId ?? '' }, signal }),
    enabled: farmId !== null,
  });
}

/**
 * «Başqa bağdan köçür» `POST /v1/roles/copy` `{sourceFarmId, farmId}` → the target farm's matrix (group RE4, Müzakirə
 * 2026-11-19 1e; AN-311, pending BR-12): every role's levels and toggles from the source farm, all or nothing, the
 * Sahib's row kept; the backend writes the audit row. The answer replaces the farm's matrix.
 */
export function useCopyRoles(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sourceFarmId: string) =>
      apiRequest('/roles/copy', z.array(roleRowSchema), {
        method: 'POST',
        body: { sourceFarmId, farmId },
      }),
    onSuccess: (rows) => queryClient.setQueryData(rolesKey(farmId), rows),
  });
}

/** One cell of a role on the farm: its level in a module, or one of the module's toggles. */
export type RoleWrite = { role: string; module: ModuleId; updatedAt: string } & (
  { level: RoleLevel } | { toggle: RoleToggle; on: boolean }
);

/**
 * `PUT /v1/roles/{role}/modules/{module}` `{farmId, level, updatedAt}` (AN-308) or
 * `PUT /v1/roles/{role}/modules/{module}/toggles/{key}` `{farmId, on, updatedAt}` (AN-309), both pending BR-10 → the
 * role's row on that farm with its levels and toggles: below Tam the backend has turned the module's write toggles off
 * (owner Q484 a). The backend writes the audit row with the farm (P:10115). The answer replaces the row; a 409 (another
 * session changed the role) re-reads the farm's matrix.
 */
export function useRoleWrite(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ role, module, updatedAt, ...cell }: RoleWrite) =>
      'toggle' in cell
        ? apiRequest(`/roles/${role}/modules/${module}/toggles/${cell.toggle}`, roleRowSchema, {
            method: 'PUT',
            body: { farmId, on: cell.on, updatedAt },
          })
        : apiRequest(`/roles/${role}/modules/${module}`, roleRowSchema, {
            method: 'PUT',
            body: { farmId, level: cell.level, updatedAt },
          }),
    onSuccess: (row) =>
      queryClient.setQueryData<RoleRow[]>(rolesKey(farmId), (rows) =>
        rows?.map((current) => (current.role === row.role ? row : current)),
      ),
    onSettled: (_row, error) =>
      !error || (isApiError(error) && error.status === 409)
        ? queryClient.invalidateQueries({ queryKey: rolesKey(farmId) })
        : undefined,
  });
}
