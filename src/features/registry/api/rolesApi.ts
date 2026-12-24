import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { isSystemRole, roleSchema, type Role } from '@/features/auth';
import {
  apiRequest,
  errorMessageKey,
  isApiError,
  type ApiBody,
  type ApiSchemas,
} from '@/shared/api';
import { MODULES, type ModuleId } from '@/shared/config/routes';
import { useRetryKey } from '@/shared/hooks/useRetryKey';

/** A role's level in one nav module: görmür / baxır (yalnız oxu) / tam (P:7878, P:10099-10103). */
export const roleLevelSchema = z.enum(['NONE', 'VIEW', 'FULL']);
export type RoleLevel = z.infer<typeof roleLevelSchema>;

/**
 * The base role of a user who holds a created role (`CreateUserRequestDTO.customRoleId` «whose base role is `role`»): the
 * app creates roles without a base (owner Q482 a), which the backend stores as VIEWER (role.service.ts `createCustom`).
 */
export const CUSTOM_ROLE_BASE = 'VIEWER' satisfies Role;

/**
 * `FarmRoleResponseDTO`, a row of `GET /v1/roles?farmId=` (BR-10a; group RE1, owner Q458 b, Müzakirə 2026-11-19 1b): one
 * role of one farm, its level in every nav module, the «əlavə icazə» toggles (Müzakirə 1a), the row's concurrency token
 * and a created role's user count (Müzakirə 1d).
 */
const farmRowSchema = z.object({
  // One of the six system codes, or the id of a role the Sahib created (group RE3, owner Q482 a).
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
  userCount: z.number().int().optional(),
}) satisfies z.ZodType<Omit<ApiSchemas['FarmRoleResponseDTO'], 'toggles'>>;
export type RoleRow = z.infer<typeof farmRowSchema>;

/** One «əlavə icazə» of a role row: its module, key, value and whether it is bound to Tam (owner Q484 a). */
export type RoleToggleRow = RoleRow['toggles'][number];

/**
 * `RoleResponseDTO`, a row of `GET /v1/roles` without a farm and the answer of the created-role writes: the role, and the
 * created role it is (`customRole`, `role` = its base role). Its `permissions` are always empty (W16 T-16.8b), not read.
 */
const roleRefSchema = z.object({
  role: roleSchema,
  customRole: z.object({ id: z.string(), name: z.string() }).nullable(),
});

/**
 * The «əlavə icazə» toggles the app has labels for (Müzakirə 2026-11-19 1a): günlük haqqı (Z-13), planı ləğv, PHI, pul
 * məbləğləri (R-63), dövrü bağlamaq, maaş (W8-26), silmə. Which module carries which, and its value, are the API's
 * (owner Q483 a; BR-10c).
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
// The organisation's rows (no farm): the created roles' names for every screen.
const roleListKey = ['roles', 'organisation'] as const;

/** A role the Sahib created: its id, its name and the system role it is based on (sent beside its id, `roleFields`). */
export type CustomRole = { id: string; name: string; baseRole: Role };

/**
 * The roles the Sahib created (group RE3, owner Q482 a), the organisation's, by name: the rows of `GET /v1/roles` without
 * a farm that carry a `customRole` (role.service.ts `list`).
 */
export function useCustomRolesQuery() {
  return useQuery({
    queryKey: roleListKey,
    queryFn: ({ signal }) => apiRequest('/roles', z.array(roleRefSchema), { signal }),
    select: (rows): CustomRole[] =>
      rows.flatMap(({ role, customRole }) =>
        customRole ? [{ id: customRole.id, name: customRole.name, baseRole: role }] : [],
      ),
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

/** A created role changes the columns of every farm and the user form: every roles read is read again. */
function useInvalidateRoles() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['roles'] });
}

/** A user's role changes a role's user count (RE3-19). */
export const invalidateCustomRoles = (queryClient: ReturnType<typeof useQueryClient>) =>
  queryClient.invalidateQueries({ queryKey: ['roles'] });

/**
 * «Yeni rol» `POST /v1/custom-roles` `{clientUuid, name}` → the role (P:16591-16592; `CreateCustomRoleRequestDTO`): one
 * `clientUuid` per content, sent again by a retry. No `baseRole`: the role starts at «Görmür» on every farm (BR-10b,
 * Q482 a). A name the organisation has is 422 `3.10.5-unique`, the 21st role 422 `3.2.5-role-limit`.
 */
export function useCreateRole() {
  const retryKey = useRetryKey();
  const invalidate = useInvalidateRoles();
  return useMutation({
    mutationFn: (name: string) =>
      apiRequest('/custom-roles', roleRefSchema, {
        method: 'POST',
        body: { clientUuid: retryKey({ name }), name } satisfies ApiBody<
          '/v1/custom-roles',
          'post'
        >,
      }),
    onSuccess: () => {
      retryKey.done();
      return invalidate();
    },
  });
}

/**
 * «Rolu sil» `DELETE /v1/custom-roles/{id}` → the role as deleted (P:10119-10120): a role a user holds is 422
 * `3.2.5-role-used` with `details.userCount` (BR-10d). Either way the lists are read again.
 */
export function useDeleteRole() {
  const invalidate = useInvalidateRoles();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/custom-roles/${encodeURIComponent(id)}`, roleRefSchema, { method: 'DELETE' }),
    onSettled: () => invalidate(),
  });
}

const roleUsedSchema = z.object({ userCount: z.number().int() });
/** The user count of a `3.2.5-role-used` refusal (BR-10d); null for any other error. */
export function roleUsedCount(error: unknown): number | null {
  if (!isApiError(error) || error.rule !== '3.2.5-role-used') return null;
  return roleUsedSchema.safeParse(error.details).data?.userCount ?? null;
}

/**
 * The text of a role write's refusal: 403 on a created role's write = a Sahib without every farm (role.service.ts
 * `assertAllFarms`); a per-farm write (`perFarm`) needs that farm only, so its 403 is the common text (FF-a-3);
 * `4.3-money-finance` (BR-159) and `3.2.5-role-limit` (the 20 roles) their own. Anything else the common text.
 */
export function roleErrorText(error: unknown, t: TFunction, perFarm = false) {
  if (isApiError(error)) {
    if (error.code === 'FORBIDDEN_SCOPE' && !perFarm) return t('registry.roles.errors.allFarms');
    if (error.rule === '4.3-money-finance') return t('registry.roles.errors.moneyOff');
    if (error.rule === '3.2.5-role-limit') return t('registry.roles.errors.limit');
  }
  return t(errorMessageKey(error));
}

export function useRolesQuery(farmId: string | null) {
  return useQuery({
    queryKey: rolesKey(farmId ?? ''),
    queryFn: ({ signal }) =>
      apiRequest('/roles', z.array(farmRowSchema), { query: { farmId: farmId ?? '' }, signal }),
    enabled: farmId !== null,
  });
}

/**
 * «Başqa bağdan köçür» `POST /v1/roles/copy` `{sourceFarmId, farmId}` → the target farm's matrix (group RE4, Müzakirə
 * 2026-11-19 1e; BR-12): every role's levels and toggles from the source farm, all or nothing, the
 * Sahib's row kept; the backend writes the audit row. The answer replaces the farm's matrix.
 */
export function useCopyRoles(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sourceFarmId: string) =>
      apiRequest('/roles/copy', z.array(farmRowSchema), {
        method: 'POST',
        body: { sourceFarmId, farmId } satisfies ApiBody<'/v1/roles/copy', 'post'>,
      }),
    onSuccess: (rows) => queryClient.setQueryData(rolesKey(farmId), rows),
  });
}

/** The cells the money rule reads: a role row, or a user's own row (Phase UPR, BR-185). */
type RowCells = Pick<RoleRow, 'modules' | 'toggles'>;

const isMoneySwitch = (toggle: Pick<RoleToggleRow, 'module' | 'key'>) =>
  toggle.module === 'finance' && toggle.key === 'SEE_MONEY';

/**
 * Owner rule Q611: Finance cannot be opened for a role that does not see money (the editor's toast; the 422
 * `4.3-money-finance` is asked as BR-159), and money goes off only with Finance at «Görmür», so the switch hides above
 * it. A role stored with Finance open and money off (the backend takes it) shows the switch: the Sahib turns it on there.
 */
export const showsSwitch = (row: RowCells, toggle: Pick<RoleToggleRow, 'module' | 'key'>) =>
  !isMoneySwitch(toggle) ||
  row.modules.finance === 'NONE' ||
  row.toggles.find(isMoneySwitch)?.on === false;
export const financeNeedsMoney = (row: RowCells, module: ModuleId, level: RoleLevel) => {
  const money = row.toggles.find(isMoneySwitch);
  return (
    module === 'finance' &&
    level !== 'NONE' &&
    row.modules.finance === 'NONE' &&
    money?.on === false
  );
};

/**
 * Why a toggle cannot be switched on at its module's level (BE `toggleAllowedAt`, farm-permission.defaults.ts:74-82): a
 * write toggle below «Tam» (owner Q484 a), a Reyestr one at «Görmür»; null: it can.
 */
export const toggleLock = (toggle: RoleToggleRow, level: RoleLevel) => {
  if (toggle.requiresFull) return level === 'FULL' ? null : 'needsFull';
  return toggle.module === 'registry' && level === 'NONE' ? 'needsView' : null;
};

/** One cell of a role: its level in a module, or one of the module's toggles. */
export type RoleWrite = { row: RoleRow; module: ModuleId } & (
  { level: RoleLevel } | { toggle: RoleToggle; on: boolean }
);

/**
 * `PUT /v1/roles/{role}/modules/{module}` `{farmId, level, updatedAt}` or `…/toggles/{key}` `{farmId, on, updatedAt}`
 * (BR-10a, BR-10c) → the role's row on that farm: below Tam the backend has turned the module's write toggles off (owner
 * Q484 a); a 409 (another session changed the role) re-reads the farm's matrix. The backend writes the audit row
 * (P:10115). The answer replaces the row.
 */
export function useRoleWrite(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (write: RoleWrite) => {
      const { row, module } = write;
      const path = `/roles/${row.role}/modules/${module}`;
      return 'toggle' in write
        ? apiRequest(`${path}/toggles/${write.toggle}`, farmRowSchema, {
            method: 'PUT',
            body: { farmId, on: write.on, updatedAt: row.updatedAt } satisfies ApiBody<
              '/v1/roles/{role}/modules/{module}/toggles/{key}',
              'put'
            >,
          })
        : apiRequest(path, farmRowSchema, {
            method: 'PUT',
            body: { farmId, level: write.level, updatedAt: row.updatedAt } satisfies ApiBody<
              '/v1/roles/{role}/modules/{module}',
              'put'
            >,
          });
    },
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
