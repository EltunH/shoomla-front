import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { roleSchema, type Role } from '@/features/auth';
import { apiRequest, isApiError } from '@/shared/api';
import { MODULES, type ModuleId } from '@/shared/config/routes';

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
  role: roleSchema,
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

export function useRolesQuery(farmId: string | null) {
  return useQuery({
    queryKey: rolesKey(farmId ?? ''),
    queryFn: ({ signal }) =>
      apiRequest('/roles', z.array(roleRowSchema), { query: { farmId: farmId ?? '' }, signal }),
    enabled: farmId !== null,
  });
}

/** One cell of a role on the farm: its level in a module, or one of the module's toggles. */
export type RoleWrite = { role: Role; module: ModuleId; updatedAt: string } & (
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
