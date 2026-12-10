import {
  DEFAULT_TOGGLES,
  defaultAccess,
  defaultLevel,
  roleSchema,
  seesMoneyWith,
  TOGGLES,
  withParents,
  type FarmAccess,
  type Role,
} from '@/features/auth';
import { MODULES, type ModuleId } from '@/shared/config/routes';
import type { BackendLevel } from './backendRoles';
import { USERS, type MockRoleId, type MockUser } from './fixtures';
import { ACCOUNTS } from './users';

// Mock store of the per-farm role matrix (group RE, owner Q458 b, Müzakirə 2026-11-19 1b; AN-308, AN-309, pending
// BR-10): one matrix per farm, seeded on its first read with the defaults of a new farm (1e; draft «Prototype default
// matrix», the app's `defaultLevel`, P:7864-7869; the Menecer's = owner Q3, Q491 a) and the draft's «Toggle
// defaults» (RE2). Each role row of a farm carries its own concurrency token (3.0.4 pattern). The backend writes the
// audit row; the mock keeps it structured. The roles the Sahib creates (group RE3, owner Q482 a; AN-310) are the
// organisation's: a column of «Görmür» on each of its farms, removed from all of them on delete.

export type MockRoleLevel = 'NONE' | 'VIEW' | 'FULL';
export type MockRoleToggle = { module: ModuleId; key: string; on: boolean; requiresFull: boolean };
export type MockRoleRow = {
  role: MockRoleId;
  updatedAt: string;
  modules: Record<ModuleId, MockRoleLevel>;
  toggles: MockRoleToggle[];
};

const LEVEL = { none: 'NONE', view: 'VIEW', full: 'FULL' } as const;
const SEEDED_AT = '2026-11-20T00:00:00.000Z';

/**
 * Which module carries which «əlavə icazə» (owner Q483 a; the app's `TOGGLES`): field work the day rate, the plan cancel
 * and the PHI close; finance the money amounts (not a write right, Q488 a) and the period close; Reyestr the salary;
 * «Silə bilər» under every module the app deletes in. The Reyestr salary and delete are not bound to Tam either (Q575 c).
 */
export const TOGGLE_LAYOUT = TOGGLES;

const matrices = new Map<string, MockRoleRow[]>();

/** «İstifadəçilər · icazə dəyişdi · {role} · {module}: {old} → {new}» (P:10115) + the farm, as data. */
export const roleAudit: {
  farmId: string;
  role: MockRoleId;
  module: ModuleId;
  from: MockRoleLevel;
  to: MockRoleLevel;
}[] = [];

/** «İstifadəçilər · icazə dəyişdi · {role} · {module} · {toggle}: verildi | alındı» + the farm, as data (RE2-5). */
export const roleToggleAudit: {
  farmId: string;
  role: MockRoleId;
  module: ModuleId;
  key: string;
  on: boolean;
}[] = [];

const defaults = (role: Role) =>
  Object.fromEntries(
    MODULES.map((module) => [module, LEVEL[defaultLevel(role, module)]]),
  ) as Record<ModuleId, MockRoleLevel>;

export const isMoneySwitch = (toggle: Pick<MockRoleToggle, 'module' | 'key'>) =>
  toggle.module === 'finance' && toggle.key === 'SEE_MONEY';

/** Whether the role sees money (owner rule Q611, `seesMoneyWith`): its money switch, or Finance above «Görmür». */
export const rowSeesMoney = (row: Pick<MockRoleRow, 'modules' | 'toggles'>) =>
  seesMoneyWith(row.toggles.find(isMoneySwitch)?.on ?? false, row.modules.finance !== 'NONE');

/** A write toggle is never on while its module is below Tam (owner Q484 a). */
export const allowedOn = (
  toggle: Pick<MockRoleToggle, 'module' | 'requiresFull'>,
  modules: Record<ModuleId, MockRoleLevel>,
) => !toggle.requiresFull || modules[toggle.module] === 'FULL';

/**
 * A role the Sahib created (RE3): the organisation's (owner Q482 a), in creation order. `baseRole` and `updatedAt` are
 * the backend's (FX3a, `CreateCustomRoleRequestDTO.baseRole`, `CustomRoleRefResponseDTO.updatedAt`).
 */
export type MockCustomRole = {
  id: `role-${string}`;
  orgId: string;
  name: string;
  baseRole: Role;
  updatedAt: string;
};
export const customRoles: MockCustomRole[] = [];

/**
 * Today's backend matrix (FX3a): the organisation's stored levels per system role (key `{orgId}:{role}`) and per created
 * role (key: its id), as `PUT /v1/roles/{role}/permissions` and `PUT /v1/custom-roles/{id}/permissions` write them.
 */
export const orgOverrides = new Map<string, Map<string, BackendLevel>>();

/** «Reyestr · yaradıldı · — → rol: {name} (…)» (P:16592) and «İstifadəçilər · silindi · rol: {name}» (P:10120), as data. */
export const customRoleAudit: { action: 'created' | 'deleted'; name: string }[] = [];

/** The organisation of a farm: the one of an account that holds it. */
const orgOfFarm = (farmId: string) => {
  const holder = USERS.find((user) => user.farms.some((farm) => farm.id === farmId));
  return holder ? ACCOUNTS[holder.id]?.orgId : undefined;
};

/** A created role's row: «Görmür» in every module (P:7869, P:16592 «default: heç nə görmür»), every toggle off. */
const blankRow = (role: MockRoleId, updatedAt: string): MockRoleRow => ({
  role,
  updatedAt,
  modules: Object.fromEntries(MODULES.map((module) => [module, LEVEL.none])) as Record<
    ModuleId,
    MockRoleLevel
  >,
  toggles: TOGGLE_LAYOUT.map((toggle) => ({ ...toggle, on: false })),
});

/** The farm's matrix, seeded with the new-farm defaults on first use; the organisation's created roles last. */
export function roleMatrixOf(farmId: string) {
  let rows = matrices.get(farmId);
  if (!rows) {
    const orgId = orgOfFarm(farmId);
    const created = customRoles.filter((role) => role.orgId === orgId);
    rows = roleSchema.options.map((role): MockRoleRow => {
      const modules = defaults(role);
      return {
        role,
        updatedAt: SEEDED_AT,
        modules,
        toggles: TOGGLE_LAYOUT.map((toggle) => ({
          ...toggle,
          on:
            DEFAULT_TOGGLES[role].includes(`${toggle.module}.${toggle.key}`) &&
            allowedOn(toggle, modules),
        })),
      };
    });
    rows.push(...created.map((role) => blankRow(role.id, SEEDED_AT)));
    matrices.set(farmId, rows);
  }
  return rows;
}

/** A new role of the organisation: a «Görmür» column on every farm of it (owner Q482 a). */
export function addCustomRole(orgId: string, name: string, baseRole: Role) {
  const now = new Date().toISOString();
  const role: MockCustomRole = {
    id: `role-${crypto.randomUUID()}`,
    orgId,
    name,
    baseRole,
    updatedAt: now,
  };
  customRoles.push(role);
  for (const [farmId, rows] of matrices)
    if (orgOfFarm(farmId) === orgId) rows.push(blankRow(role.id, now));
  customRoleAudit.push({ action: 'created', name });
  return role;
}

/** The role and its levels and toggles on every farm (P:10119-10120). */
export function removeCustomRole(role: MockCustomRole) {
  customRoles.splice(customRoles.indexOf(role), 1);
  orgOverrides.delete(role.id);
  for (const [farmId, rows] of matrices)
    matrices.set(
      farmId,
      rows.filter((row) => row.role !== role.id),
    );
  customRoleAudit.push({ action: 'deleted', name: role.name });
}

/** «Başqa bağdan köçür» (Müzakirə 1e; AN-311, pending BR-12): the source farm and the farm it was copied to, as data. */
export const roleCopyAudit: { sourceFarmId: string; farmId: string }[] = [];

/**
 * The source farm's levels and toggles onto every role of the target farm but the Sahib's, all or nothing; each copied
 * row gets a new token (3.0.4). Answers the target's matrix.
 */
export function copyMatrix(sourceFarmId: string, farmId: string) {
  const source = roleMatrixOf(sourceFarmId);
  const rows = roleMatrixOf(farmId).map((row) => {
    const from = source.find((item) => item.role === row.role);
    if (row.role === 'OWNER' || !from) return row;
    return {
      ...row,
      updatedAt: nextToken(row.updatedAt),
      modules: { ...from.modules },
      toggles: from.toggles.map((toggle) => ({ ...toggle })),
    };
  });
  matrices.set(farmId, rows);
  roleCopyAudit.push({ sourceFarmId, farmId });
  return rows;
}

/** The user's role on a farm: its farm role when the roles differ per farm (RE4, owner Q486 a), else its role. */
export const roleOn = (user: MockUser, farmId: string) =>
  user.farmRoles?.find((item) => item.farmId === farmId)?.role ?? user.role;

/** Every role the user holds on any farm (the backend's user count, Müzakirə 1d). */
export const rolesHeld = (user: MockUser) =>
  user.farmRoles?.map((item) => item.role) ?? [user.role];

/**
 * The per-user rows (Phase UPR, owner Q743 a / Q744 a; pending BR-185), key `{userId}:{farmId}`: the whole row the
 * Sahib saved, and the role it was saved under (`roleChanged` = that role differs from the user's role there now, Q745 a).
 */
export const userRows = new Map<string, MockRoleRow>();
export const userRowKey = (userId: string, farmId: string) => `${userId}:${farmId}`;

/** The role's row of the farm for the user's role there (BR-185 «else the role's farm row»). */
export const roleRowFor = (user: MockUser, farmId: string) =>
  roleMatrixOf(farmId).find((item) => item.role === roleOn(user, farmId));

/** The user's effective row on a farm: its own row when present, else its role's (BR-185 «Effective rights»). */
export const effectiveRow = (user: MockUser, farmId: string) =>
  userRows.get(userRowKey(user.id, farmId)) ?? roleRowFor(user, farmId);

/** Whether the user's role on the farm sees a module (P:16727-16732, owner Q490 a); the Sahib sees every one. */
export function seesAModule(user: MockUser, farmId: string) {
  const role = roleOn(user, farmId);
  if (role === 'OWNER') return true;
  const row = effectiveRow(user, farmId);
  return row !== undefined && Object.values(row.modules).some((level) => level !== 'NONE');
}

/** A created role's name; null for a system role (the app labels it). */
export const customRoleName = (role: MockRoleId) =>
  customRoles.find((item) => item.id === role)?.name ?? null;

/** A token later than the last one, even within one millisecond. */
export const nextToken = (previous: string) =>
  new Date(Math.max(Date.now(), Date.parse(previous) + 1)).toISOString();

export function resetRoles() {
  matrices.clear();
  roleAudit.length = 0;
  roleToggleAudit.length = 0;
  customRoles.length = 0;
  orgOverrides.clear();
  customRoleAudit.length = 0;
  roleCopyAudit.length = 0;
  userRows.clear();
}

const LOWER = { NONE: 'none', VIEW: 'view', FULL: 'full' } as const;

/**
 * The user's rights on a farm (group RE5, AN-314): its role there and its effective row (its own row, BR-185, else that
 * role's row of the farm's matrix); the Sahib every right. The guard, the money masks and `/me` read it.
 */
export function accessOn(user: MockUser, farmId: string): FarmAccess {
  const role = roleOn(user, farmId);
  if (role === 'OWNER') return defaultAccess('OWNER', farmId);
  const row = effectiveRow(user, farmId);
  // The backend cuts a child subject whose parent is off (grant-rules.ts:104, decision 7a).
  return withParents({
    farmId,
    role,
    modules: Object.fromEntries(
      MODULES.map((module) => [module, LOWER[row?.modules[module] ?? 'NONE']]),
    ) as FarmAccess['modules'],
    toggles: (row?.toggles ?? [])
      .filter((toggle) => toggle.on)
      .map((toggle) => `${toggle.module}.${toggle.key}`),
  });
}

/** `/me` `permissions` of one farm in the wire shape (AN-314): levels as the matrix sends them, the toggles that are on. */
export function permissionOf(user: MockUser, farmId: string) {
  const access = accessOn(user, farmId);
  return {
    farmId,
    role: access.role,
    modules: Object.fromEntries(MODULES.map((module) => [module, LEVEL[access.modules[module]]])),
    toggles: access.toggles.map((toggle) => {
      const [module = '', key = ''] = toggle.split('.');
      return { module, key };
    }),
  };
}
