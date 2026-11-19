import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { roleSchema } from '@/features/auth';
import { apiRequest } from '@/shared/api';
import { MODULES } from '@/shared/config/routes';

/** A role's level in one nav module: görmür / baxır (yalnız oxu) / tam (P:7878, P:10099-10103). */
export const roleLevelSchema = z.enum(['NONE', 'VIEW', 'FULL']);
export type RoleLevel = z.infer<typeof roleLevelSchema>;

/**
 * `GET /v1/roles` (3.02-users.md:70, :121): the read-only reference of the six static roles, a level for every nav
 * module (an exhaustive record: a module missing from the answer is a contract error, not a blank cell). The Sahib's
 * only (:57). NOT IN BACKEND YET in this shape (docs/API_NEEDS.md AN-267: the backend matrix is action sets over 11
 * modules, 04-rollar-rbac.md:67-79), names (inferred).
 */
export const roleRowSchema = z.object({
  role: roleSchema,
  modules: z.record(z.enum(MODULES), roleLevelSchema),
});
export type RoleRow = z.infer<typeof roleRowSchema>;

export function useRolesQuery() {
  return useQuery({
    queryKey: ['roles'],
    queryFn: ({ signal }) => apiRequest('/roles', z.array(roleRowSchema), { signal }),
  });
}
