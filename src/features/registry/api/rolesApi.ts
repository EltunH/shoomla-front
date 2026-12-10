import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import {
  isSystemRole,
  levelOfActions,
  seesMoneyWith,
  SUBJECT_OF,
  TOGGLE_CELLS,
  TOGGLES,
  type Role,
} from '@/features/auth';
import {
  apiRequest,
  errorMessageKey,
  isApiError,
  type ApiBody,
  type ApiSchemas,
} from '@/shared/api';
import { MODULES, type ModuleId } from '@/shared/config/routes';
import { useClientUuid } from './catalogApi';

/** A role's level in one nav module: görmür / baxır (yalnız oxu) / tam (P:7878, P:10099-10103). */
export const roleLevelSchema = z.enum(['NONE', 'VIEW', 'FULL']);
export type RoleLevel = z.infer<typeof roleLevelSchema>;

/**
 * The base role of a role the Sahib creates and of a user who holds one (`CreateCustomRoleRequestDTO.baseRole`,
 * `CreateUserRequestDTO.customRoleId` «whose base role is `role`»): a created role has no base of its own (owner Q482 a,
 * BR-10b open), so the default of MORNING_QUESTIONS Q588 is used.
 */
export const CUSTOM_ROLE_BASE = 'VIEWER' satisfies Role;

/**
 * `GET /v1/roles?farmId=` per farm (group RE1, owner Q458 b, Müzakirə 2026-11-19 1b): the roles of one farm, a level for
 * every nav module (an exhaustive record), the «əlavə icazə» toggles of the modules (group RE2, Müzakirə 1a; AN-309), the
 * row's concurrency token and a created role's user count (Müzakirə 1d; AN-310). NOT IN BACKEND YET (AN-308, BR-10a).
 */
const farmRowSchema = z.object({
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
  userCount: z.number().int().optional(),
});

/**
 * Today's backend (main cdf4568, FX3a): one row per role of the organisation, `RoleResponseDTO`, the six roles then the
 * created ones (`customRole`, `role` = its base role); per cell the effective actions and the levels the Sahib may set.
 * The keys the editor reads; a subject the app does not know is ignored. The cell's `level` is not read: it is null
 * between two levels and FULL where the owner's cell has no write (dashboard, alerts, audit: FULL = VIEW,
 * role.converter.ts:10-17) though only NONE / VIEW can be set there; the level shown is FX1's, from the actions.
 */
const orgRowSchema = z.object({
  role: z.string(),
  customRole: z.object({ id: z.string(), name: z.string() }).nullable(),
  permissions: z.array(
    z.object({
      subject: z.string(),
      actions: z.array(z.string()),
      levels: z.array(roleLevelSchema),
    }),
  ),
});
type OrgRow = z.infer<typeof orgRowSchema>;

/** One «əlavə icazə» of a role row: its module, key, value and whether it is bound to Tam (owner Q484 a). */
export type RoleToggleRow = { module: ModuleId; key: string; on: boolean; requiresFull: boolean };

/**
 * The editor's row in either shape. `mode` says how a cell is written: `farm` one cell of the farm with the row's token
 * (AN-308 / AN-309), `org` the organisation's cells without a token (`PUT …/permissions`, C10). `levels` are the levels
 * the Sahib may pick per module (org: the cell's `levels`, C9). `userCount` is null when the API sends none (org, BR-10d).
 */
export type RoleRow = {
  role: string;
  name: string | null;
  userCount: number | null;
  modules: Record<ModuleId, RoleLevel>;
  levels: Record<ModuleId, readonly RoleLevel[]>;
  toggles: RoleToggleRow[];
} & ({ mode: 'farm'; updatedAt: string } | { mode: 'org' });

const ALL_LEVELS: readonly RoleLevel[] = ['NONE', 'VIEW', 'FULL'];
const UPPER = { none: 'NONE', view: 'VIEW', full: 'FULL' } as const;
const byModule = <T>(of: (module: ModuleId) => T) =>
  Object.fromEntries(MODULES.map((module) => [module, of(module)])) as Record<ModuleId, T>;

const fromFarm = ({ userCount, ...row }: z.infer<typeof farmRowSchema>): RoleRow => ({
  ...row,
  mode: 'farm',
  name: null,
  userCount: userCount ?? null,
  levels: byModule(() => ALL_LEVELS),
});

/** A module subject is no toggle's own cell (a delete is VOID inside FULL, «pul» the Finance read: BR-10c). */
const MODULE_SUBJECTS: readonly string[] = Object.values(SUBJECT_OF);

/**
 * The organisation row as the editor's (FX3a): a module's level from its subject's cell's actions as FX1 derives it;
 * the toggles that have a cell of their own the Sahib may set (`field-work:wage-rates`, `finance:salary-amounts`), on
 * when the cell has its action (FX1 `TOGGLE_CELLS`).
 */
function fromOrg(row: OrgRow): RoleRow {
  const cellOf = (subject: string) => row.permissions.find((cell) => cell.subject === subject);
  const toggles = TOGGLES.flatMap(({ module, key, requiresFull }) => {
    const rule = TOGGLE_CELLS[`${module}.${key}`];
    const subject = rule?.subjects.length === 1 ? rule.subjects[0] : undefined;
    const cell = subject === undefined ? undefined : cellOf(subject);
    if (!rule || !cell || MODULE_SUBJECTS.includes(cell.subject) || !cell.levels.includes('FULL'))
      return [];
    return [{ module, key, on: cell.actions.includes(rule.action), requiresFull }];
  });
  return {
    mode: 'org',
    role: row.customRole?.id ?? row.role,
    name: row.customRole?.name ?? null,
    userCount: null,
    modules: byModule((module) => UPPER[levelOfActions(cellOf(SUBJECT_OF[module])?.actions ?? [])]),
    levels: byModule((module) => cellOf(SUBJECT_OF[module])?.levels ?? []),
    toggles,
  };
}

/** Either shape of `GET /v1/roles`, as the editor's rows: the answer's shape decides (FX3a, as FX1 did for `/me`). */
const rowsSchema = z
  .union([z.array(farmRowSchema), z.array(orgRowSchema)])
  .transform((rows) => rows.map((row) => ('permissions' in row ? fromOrg(row) : fromFarm(row))));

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
// The organisation's rows (no farm): the created roles' names for every screen (FX3a).
const roleListKey = ['roles', 'organisation'] as const;

/** A role the Sahib created: its id and name. */
export type CustomRole = { id: string; name: string };

/**
 * The roles the Sahib created (group RE3, owner Q482 a), the organisation's, in creation order: the rows of
 * `GET /v1/roles` without a farm that carry a name (FX3a: today's backend lists them after the six, `customRole`; the
 * list route `GET /v1/custom-roles` of AN-310 is gone).
 */
export function useCustomRolesQuery() {
  return useQuery({
    queryKey: roleListKey,
    queryFn: ({ signal }) => apiRequest('/roles', rowsSchema, { signal }),
    select: (rows): CustomRole[] =>
      rows.flatMap((row) => (row.name === null ? [] : [{ id: row.role, name: row.name }])),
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
 * «Yeni rol» `POST /v1/custom-roles` `{clientUuid, name, baseRole}` → the role's row (P:16591-16592; FX3a, openapi
 * `CreateCustomRoleRequestDTO`): one `clientUuid` per open form, sent again by a retry. `baseRole` is Q588's default
 * while the roles read answers the organisation shape (today's backend requires it); once the per-farm rows answer
 * (BR-10a) it is left out, so the role starts at «Görmür» (BR-10b, Q482 a; FF-a-1). A name the organisation has is
 * 422 `3.10.5-unique`, the 21st role 422 `3.2.5-role-limit`.
 */
export function useCreateRole() {
  const uuid = useClientUuid();
  const invalidate = useInvalidateRoles();
  return useMutation({
    mutationFn: ({ name, withBase }: { name: string; withBase: boolean }) =>
      apiRequest('/custom-roles', orgRowSchema, {
        method: 'POST',
        body: withBase
          ? ({
              clientUuid: uuid.take(),
              name,
              baseRole: CUSTOM_ROLE_BASE,
            } satisfies ApiBody<'/v1/custom-roles', 'post'>)
          : { clientUuid: uuid.take(), name },
      }),
    onSuccess: () => {
      uuid.done();
      return invalidate();
    },
  });
}

/**
 * «Rolu sil» `DELETE /v1/custom-roles/{id}` → the role's row as deleted (P:10119-10120; FX3a): a role a user holds is
 * 422 `3.2.5-role-used`, with `details.userCount` only once BR-10d ships. Either way the lists are read again.
 */
export function useDeleteRole() {
  const invalidate = useInvalidateRoles();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/custom-roles/${encodeURIComponent(id)}`, orgRowSchema, { method: 'DELETE' }),
    onSettled: () => invalidate(),
  });
}

/**
 * A `3.2.5-role-used` refusal: `{count}` with the user count when the API sends one (BR-10d), `{count: null}` without;
 * null for any other error.
 */
export function roleUsedRefusal(error: unknown): { count: number | null } | null {
  if (!isApiError(error) || error.rule !== '3.2.5-role-used') return null;
  const { details } = error;
  return {
    count:
      typeof details === 'object' &&
      details !== null &&
      'userCount' in details &&
      typeof details.userCount === 'number'
        ? details.userCount
        : null,
  };
}

const MODULE_OF_SUBJECT = new Map<string, ModuleId>(
  MODULES.map((module) => [SUBJECT_OF[module], module]),
);

/**
 * The text of a role write's refusal (FX3a, role.service.ts:298-358): 403 on an organisation write = a Sahib without
 * every farm (C10); a per-farm write (`perFarm`) needs that farm only, so its 403 is the common text (FF-a-3); 422
 * `4.3-grant` a level the cell does not allow; `4.3-money` / `4.3-parent` name the module the cell needs
 * (`details.needs`); `3.2.5-role-limit` the 20 roles. Anything else the common text.
 */
export function roleErrorText(error: unknown, t: TFunction, perFarm = false) {
  if (isApiError(error)) {
    if (error.code === 'FORBIDDEN_SCOPE' && !perFarm) return t('registry.roles.errors.allFarms');
    if (error.rule === '4.3-grant') return t('registry.roles.errors.grant');
    if (error.rule === '4.3-money-finance') return t('registry.roles.errors.moneyOff');
    if (error.rule === '3.2.5-role-limit') return t('registry.roles.errors.limit');
    if (error.rule === '4.3-money' || error.rule === '4.3-parent') {
      const { details } = error;
      const needs =
        typeof details === 'object' && details !== null && 'needs' in details
          ? MODULE_OF_SUBJECT.get(String(details.needs))
          : undefined;
      return needs
        ? t('registry.roles.errors.needs', { module: t(`shell.nav.${needs}`) })
        : t('registry.roles.errors.grant');
    }
  }
  return t(errorMessageKey(error));
}

export function useRolesQuery(farmId: string | null) {
  return useQuery({
    queryKey: rolesKey(farmId ?? ''),
    // `farmId` asks one farm's matrix (BR-10a); today's backend ignores it and answers the organisation's.
    queryFn: ({ signal }) =>
      apiRequest('/roles', rowsSchema, { query: { farmId: farmId ?? '' }, signal }),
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
      apiRequest('/roles/copy', rowsSchema, {
        method: 'POST',
        body: { sourceFarmId, farmId },
      }),
    onSuccess: (rows) => queryClient.setQueryData(rolesKey(farmId), rows),
  });
}

/** The cells the money rule reads: a role row, or a user's own row (Phase UPR, BR-185). */
type RowCells = Pick<RoleRow, 'modules' | 'toggles'>;

const isMoneySwitch = (toggle: Pick<RoleToggleRow, 'module' | 'key'>) =>
  toggle.module === 'finance' && toggle.key === 'SEE_MONEY';

/**
 * Owner rule Q611 (`seesMoneyWith`): the money switch shows only while Finance is «Görmür», and Finance cannot be opened
 * for a role that does not see money (the editor's toast; the backend's 422 `4.3-money-finance`, BR-159). Today's
 * organisation rows carry no money switch (money is the Finance read there), so they never block.
 */
export const showsSwitch = (row: RowCells, toggle: Pick<RoleToggleRow, 'module' | 'key'>) =>
  !isMoneySwitch(toggle) || row.modules.finance === 'NONE';
export const financeNeedsMoney = (row: RowCells, module: ModuleId, level: RoleLevel) => {
  const money = row.toggles.find(isMoneySwitch);
  return (
    module === 'finance' &&
    level !== 'NONE' &&
    money !== undefined &&
    !seesMoneyWith(money.on, row.modules.finance !== 'NONE')
  );
};

/** One cell of a role: its level in a module, or one of the module's toggles. */
export type RoleWrite = { row: RoleRow; module: ModuleId } & (
  { level: RoleLevel } | { toggle: RoleToggle; on: boolean }
);

type Cells = ApiBody<'/v1/roles/{role}/permissions', 'put'>['cells'];
/** A toggle's own cell; an organisation row shows only toggles that have one (`fromOrg`). */
const toggleCell = (module: ModuleId, key: string, level: 'NONE' | 'FULL'): Cells => {
  const subject: ApiSchemas['PermissionSubject'] | undefined =
    TOGGLE_CELLS[`${module}.${key}`]?.subjects[0];
  return subject ? [{ subject, level }] : [];
};

/**
 * The organisation's cells of one pick (FX3a): the module's subject, or the toggle's own cell (on = FULL, off = NONE). A
 * level below Tam also sends the module's Tam-bound toggles that are on as NONE (owner Q484 a, decision 4a: the backend's
 * parent gate needs only a read, C8).
 */
function cellsOf(write: RoleWrite): Cells {
  const { row, module } = write;
  if ('toggle' in write) return toggleCell(module, write.toggle, write.on ? 'FULL' : 'NONE');
  const bound =
    write.level === 'FULL'
      ? []
      : row.toggles.filter(
          (toggle) => toggle.module === module && toggle.on && toggle.requiresFull,
        );
  return [
    { subject: SUBJECT_OF[module], level: write.level },
    ...bound.flatMap((toggle) => toggleCell(module, toggle.key, 'NONE')),
  ];
}

/** `PUT /v1/roles/{role}/permissions`, or a created role's `PUT /v1/custom-roles/{id}/permissions` (FX3a, C10). */
const orgPath = (role: string) =>
  isSystemRole(role)
    ? `/roles/${role}/permissions`
    : `/custom-roles/${encodeURIComponent(role)}/permissions`;

/**
 * Per farm: `PUT /v1/roles/{role}/modules/{module}` `{farmId, level, updatedAt}` (AN-308) or
 * `PUT /v1/roles/{role}/modules/{module}/toggles/{key}` `{farmId, on, updatedAt}` (AN-309), both pending BR-10a → the
 * role's row on that farm: below Tam the backend has turned the module's write toggles off (owner Q484 a); a 409 (another
 * session changed the role) re-reads the farm's matrix. Organisation (today's backend, FX3a): `{cells}` without a token
 * (C10) → the role's row. The backend writes the audit row (P:10115). The answer replaces the row.
 */
export function useRoleWrite(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (write: RoleWrite) => {
      const { row, module } = write;
      if (row.mode === 'org')
        return apiRequest(orgPath(row.role), orgRowSchema.transform(fromOrg), {
          method: 'PUT',
          body: { cells: cellsOf(write) } satisfies ApiBody<'/v1/roles/{role}/permissions', 'put'>,
        });
      const farmRow = farmRowSchema.transform(fromFarm);
      return 'toggle' in write
        ? apiRequest(`/roles/${row.role}/modules/${module}/toggles/${write.toggle}`, farmRow, {
            method: 'PUT',
            body: { farmId, on: write.on, updatedAt: row.updatedAt },
          })
        : apiRequest(`/roles/${row.role}/modules/${module}`, farmRow, {
            method: 'PUT',
            body: { farmId, level: write.level, updatedAt: row.updatedAt },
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
