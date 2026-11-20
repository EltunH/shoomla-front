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
 * every nav module (an exhaustive record: a module missing from the answer is a contract error, not a blank cell) and
 * the row's concurrency token. The Sahib's only (`@Requires(USERS, READ)`, role.controller.ts:21). NOT IN BACKEND YET
 * in this shape (AN-308, pending BR-10: today no `farmId`, subject × action sets over 11 modules, AN-267).
 */
export const roleRowSchema = z.object({
  role: roleSchema,
  updatedAt: z.string(),
  modules: z.record(z.enum(MODULES), roleLevelSchema),
});
export type RoleRow = z.infer<typeof roleRowSchema>;

const rolesKey = (farmId: string) => ['roles', farmId] as const;

export function useRolesQuery(farmId: string | null) {
  return useQuery({
    queryKey: rolesKey(farmId ?? ''),
    queryFn: ({ signal }) =>
      apiRequest('/roles', z.array(roleRowSchema), { query: { farmId: farmId ?? '' }, signal }),
    enabled: farmId !== null,
  });
}

/**
 * `PUT /v1/roles/{role}/modules/{module}` `{farmId, level, updatedAt}` → the role's row on that farm (AN-308, pending
 * BR-10; the backend writes the audit row with the farm, P:10115). The answer replaces the row; a 409 (another session
 * changed the role) re-reads the farm's matrix.
 */
export function useSetRoleLevel(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      role,
      module,
      level,
      updatedAt,
    }: {
      role: Role;
      module: ModuleId;
      level: RoleLevel;
      updatedAt: string;
    }) =>
      apiRequest(`/roles/${role}/modules/${module}`, roleRowSchema, {
        method: 'PUT',
        body: { farmId, level, updatedAt },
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
