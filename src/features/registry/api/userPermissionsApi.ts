import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest, isApiError } from '@/shared/api';
import { MODULES } from '@/shared/config/routes';
import { roleLevelSchema, type RoleLevel, type RoleToggleRow } from './rolesApi';
import { usersKeys } from './usersApi';

/**
 * One user's own row on one farm (Phase UPR, owner Q743 a / Q744 a; BR-185 «Reads», NOT IN BACKEND YET): the user's row
 * when the Sahib saved one, else the role's farm row with `hasOverride: false` and no token. `role` is the user's role
 * on that farm; `modules` / `toggles` the role farm row's shape (BR-10a).
 */
const userPermissionsSchema = z.object({
  userId: z.string(),
  farmId: z.string(),
  role: z.string(),
  hasOverride: z.boolean(),
  modules: z.record(z.enum(MODULES), roleLevelSchema),
  toggles: z.array(
    z.object({
      module: z.enum(MODULES),
      key: z.string(),
      on: z.boolean(),
      requiresFull: z.boolean(),
    }),
  ),
  updatedAt: z.string().nullable(),
});
export type UserPermissions = z.infer<typeof userPermissionsSchema>;

const permissionsKey = (userId: string, farmId: string) =>
  [...usersKeys.all, 'permissions', userId, farmId] as const;
const path = (userId: string) => `/users/${encodeURIComponent(userId)}/permissions`;

/** `GET /v1/users/{id}/permissions?farmId=` (BR-185). */
export function useUserPermissionsQuery(userId: string, farmId: string) {
  return useQuery({
    queryKey: permissionsKey(userId, farmId),
    queryFn: ({ signal }) =>
      apiRequest(path(userId), userPermissionsSchema, { query: { farmId }, signal }),
  });
}

/** The draft the dialog sends: the 12 levels and every toggle pair (BR-185 PUT, no `requiresFull`). */
export type UserPermissionsDraft = {
  modules: Record<(typeof MODULES)[number], RoleLevel>;
  toggles: RoleToggleRow[];
};

/**
 * `PUT /v1/users/{id}/permissions` `{farmId, modules, toggles: [{module, key, on}], updatedAt}` (the whole row, D3) and
 * `DELETE …?farmId=` («Rola qaytar»). Either refreshes the users list (the «roldan fərqli» pill) and the row; a 409
 * reads the row again (BR-185 errors, 3.0.4).
 */
export function useUserPermissionsWrite(userId: string, farmId: string) {
  const queryClient = useQueryClient();
  const settled = () => queryClient.invalidateQueries({ queryKey: usersKeys.all });
  const save = useMutation({
    mutationFn: ({ draft, updatedAt }: { draft: UserPermissionsDraft; updatedAt: string | null }) =>
      apiRequest(path(userId), userPermissionsSchema, {
        method: 'PUT',
        body: {
          farmId,
          modules: draft.modules,
          toggles: draft.toggles.map(({ module, key, on }) => ({ module, key, on })),
          updatedAt,
        },
      }),
    onSettled: (_row, error) =>
      !error || (isApiError(error) && error.status === 409) ? settled() : undefined,
  });
  const reset = useMutation({
    mutationFn: () =>
      apiRequest(path(userId), userPermissionsSchema, { method: 'DELETE', query: { farmId } }),
    onSettled: () => settled(),
  });
  return { save, reset };
}
