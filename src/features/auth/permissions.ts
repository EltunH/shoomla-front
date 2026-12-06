import type { ApiSchemas } from '@/shared/api';
import { MODULES, type ModuleId } from '@/shared/config/routes';
import { roleSchema } from './schemas';
import type { TFunction } from 'i18next';
import type { CurrentUser, MeResponse, Role } from './types';

// UX only: decides which nav items and write buttons are shown. The backend enforces every permission.
// Group RE (owner Q458 b, Müzakirə 2026-11-19 1a .. 1f), RE5: the caller's level per module and its «əlavə icazə» toggles
// come per farm from `/me` (`permissions`, AN-314, pending BR-13); a role the Sahib created has only those. The per-feature
// role lists stay as the backend's rules at the default levels (the Mühasib writes parties with Reyestr «Baxır», Q268 a,
// Q301 a; the Menecer pays wages but writes no other finance record, AC-7; the Sahib's own actions): `allows` narrows them
// where the Sahib lowered a level and widens them where it raised one (P:8586-8587).

export type AccessLevel = 'none' | 'view' | 'full';

const N = 'none';
const V = 'view';
const F = 'full';

/**
 * The levels a new farm starts with (Müzakirə 1e; prototype `_rolePermDefault` P:7864-7869, the Menecer = owner Q3,
 * Q491 a), column order = MODULES order. The backend seeds them (BR-12); the app reads them only as the default the role
 * lists below were written for, and while `/me` sends no `permissions` (BR-13 open).
 */
const DEFAULT_LEVELS: Record<Role, readonly AccessLevel[]> = {
  OWNER: [F, F, F, F, F, F, F, F, F, F, F, F],
  MANAGER: [F, F, F, F, F, F, F, F, F, F, F, F],
  ACCOUNTANT: [V, V, N, N, V, F, N, N, V, V, V, V],
  // fieldWork V: owner answer FW-19 (docs/OWNER_QUESTIONS_2026-11-03.md:443, replaces Q21); backend read AN-184.
  AGRONOMIST: [N, V, N, V, N, N, F, V, N, N, V, N],
  // materials V: the backend gives the Operator READ_ONLY, owner answer Q39 a (prototype default F, P:7755).
  OPERATOR: [N, N, N, F, V, N, N, F, N, N, N, N],
  VIEWER: [V, V, V, V, V, V, V, V, V, V, V, V],
};

/**
 * The «əlavə icazə» toggles and the module each sits under (owner Q483 a). `requiresFull`: on only while the module is
 * «Tam» (Q484 a); the money (Q488 a) and the Reyestr salary and delete (Q575 c) are not bound to it.
 */
export const TOGGLES: readonly { module: ModuleId; key: string; requiresFull: boolean }[] = [
  { module: 'orchards', key: 'DELETE', requiresFull: true },
  { module: 'plantings', key: 'DELETE', requiresFull: true },
  { module: 'fieldWork', key: 'SET_DAY_RATE', requiresFull: true },
  { module: 'fieldWork', key: 'CANCEL_PLAN', requiresFull: true },
  { module: 'fieldWork', key: 'RESOLVE_PHI', requiresFull: true },
  { module: 'materials', key: 'DELETE', requiresFull: true },
  { module: 'finance', key: 'SEE_MONEY', requiresFull: false },
  { module: 'finance', key: 'LOCK_PERIOD', requiresFull: true },
  { module: 'finance', key: 'DELETE', requiresFull: true },
  { module: 'registry', key: 'SET_SALARY', requiresFull: false },
  { module: 'registry', key: 'DELETE', requiresFull: false },
];

export type ToggleId = `${ModuleId}.${string}`;

/**
 * The toggles on for a new farm, before the Tam rule (draft «Toggle defaults», the role lists they replace): the Menecer
 * day rate, plan cancel (Q461 a), PHI (Q37 b), the deletes of land / plantings / materials, money; salary and period
 * close off (W8-26, the Sahib's lock). The Mühasib money, finance delete, salary and Reyestr delete (Q575 c). The
 * Operator plan cancel only (Q461 a; day rate off Q456 b, PHI off). The Aqronom nothing. Baxış money (P:7871, Q488 a).
 */
export const DEFAULT_TOGGLES: Record<Role, readonly ToggleId[]> = {
  OWNER: TOGGLES.map(({ module, key }): ToggleId => `${module}.${key}`),
  MANAGER: [
    'orchards.DELETE',
    'plantings.DELETE',
    'fieldWork.SET_DAY_RATE',
    'fieldWork.CANCEL_PLAN',
    'fieldWork.RESOLVE_PHI',
    'materials.DELETE',
    'finance.SEE_MONEY',
  ],
  ACCOUNTANT: ['finance.SEE_MONEY', 'finance.DELETE', 'registry.SET_SALARY', 'registry.DELETE'],
  AGRONOMIST: [],
  OPERATOR: ['fieldWork.CANCEL_PLAN'],
  VIEWER: ['finance.SEE_MONEY'],
};

/** A system role code (labels `shell.roles.*`), not the id of a role the Sahib created (groups RE3, RE4). */
export const isSystemRole = (role: string): role is Role => roleSchema.safeParse(role).success;

/** Whether the role is one of `roles`; a role the Sahib created is none of them. */
export const hasRole = (roles: readonly Role[], role: string) =>
  roles.some((item) => item === role);

/** The session role's label: a created role's name from `/me` (AN-313), a system role's own text, else «—». */
export const roleLabelOf = (user: Pick<CurrentUser, 'role' | 'roleName'>, t: TFunction) =>
  user.roleName ?? (isSystemRole(user.role) ? t(`shell.roles.${user.role}`) : '—');

/** A role's level on a new farm; a created role sees nothing (P:7869, P:16592). */
export const defaultLevel = (role: string, module: ModuleId): AccessLevel =>
  isSystemRole(role) ? (DEFAULT_LEVELS[role][MODULES.indexOf(module)] ?? N) : N;

/** The caller's rights on one farm: its role there, a level per module and the toggles that are on (AN-314). */
export type FarmAccess = {
  farmId: string;
  role: string;
  modules: Record<ModuleId, AccessLevel>;
  toggles: readonly string[];
  /**
   * The farm is archived: it takes settlement writes only (owner decision 6a, 2026-11-30; BE farm-scope.guard.ts:90-99,
   * 422 F09-1). Every write and toggle is off on it, deny by default; the settlement rights read `settling(access)`.
   */
  archived?: true;
};

/** The farms a screen covers: the header farm, or every farm of the caller under «Bütün bağlar». */
export type Access = readonly FarmAccess[];

/**
 * A module that needs another one's read (owner decision 7a, 2026-11-30: «Sahə işləri» oxusu olmadan suvarma yoxdur; BE
 * grant-rules.ts:104, IRRIGATION's parent is FIELD_WORK): at «Görmür» on the parent the child is «Görmür» too.
 */
const PARENT_OF: Partial<Record<ModuleId, ModuleId>> = { irrigation: 'fieldWork' };

/** The entry with every child module cut to «Görmür» where its parent is «Görmür» (decision 7a). */
export function withParents(entry: FarmAccess): FarmAccess {
  const cut = MODULES.filter((module) => {
    const parent = PARENT_OF[module];
    return (
      parent !== undefined && entry.modules[parent] === 'none' && entry.modules[module] !== 'none'
    );
  });
  if (cut.length === 0) return entry;
  const modules = Object.fromEntries(
    MODULES.map((module) => [module, cut.includes(module) ? N : entry.modules[module]]),
  ) as Record<ModuleId, AccessLevel>;
  return { ...entry, modules };
}

/** A role's rights on a new farm (the seeded defaults, cut by the Tam rule). */
export function defaultAccess(role: string, farmId: string): FarmAccess {
  const modules = Object.fromEntries(
    MODULES.map((module) => [module, defaultLevel(role, module)]),
  ) as Record<ModuleId, AccessLevel>;
  const on: readonly string[] = isSystemRole(role) ? DEFAULT_TOGGLES[role] : [];
  return {
    farmId,
    role,
    modules,
    toggles: TOGGLES.filter(
      (toggle) =>
        on.includes(`${toggle.module}.${toggle.key}`) &&
        (!toggle.requiresFull || modules[toggle.module] === F),
    ).map(({ module, key }) => `${module}.${key}`),
  };
}

// FX1 (docs/inventory/drafts/fx1-me-permissions.md): today's backend sends one organisation-wide row,
// `{subject, actions}[]` (openapi `MeResponseDTO`, backend main cdf4568); the app keeps its per-farm model (owner Q458 b,
// «frontend logic first»; per-farm `/me` asked as BR-13) and gives every farm of `farms` the same entry.
// A module's level from its subject's actions: a write (create / update / void) «Tam», `read` «Baxır», else «Görmür».
// FX3a: the role editor writes the same subjects in the organisation's matrix.
type Subject = ApiSchemas['PermissionSubject'];
export const SUBJECT_OF: Record<ModuleId, Subject> = {
  dashboard: 'dashboard',
  orchards: 'land',
  plantings: 'plantings',
  fieldWork: 'field-work',
  materials: 'materials',
  finance: 'finance',
  agronomy: 'agronomy',
  irrigation: 'irrigation',
  machinery: 'machinery',
  registry: 'registry',
  alerts: 'alerts',
  audit: 'audit',
};

/**
 * The backend's code defaults (rbac-matrix.ts at cdf4568) whose level differs from `DEFAULT_LEVELS`. A cell at this
 * level reads as the app's default, so the role lists decide as they were written (the Menecer pays wages with Maliyyə
 * read in the backend, `finance:wage-payments`); a cell the Sahib changed reads as derived.
 */
const BACKEND_DEFAULTS: Partial<Record<Role, Partial<Record<ModuleId, AccessLevel>>>> = {
  OWNER: { dashboard: V, alerts: V, audit: V },
  MANAGER: { dashboard: V, finance: V, agronomy: V, alerts: V, audit: V },
  ACCOUNTANT: { plantings: V, fieldWork: V },
};

/**
 * Each toggle from its backend cell(s), every one needing the action; not anchored to the app's defaults, because the
 * backend refuses the action without it. Plan cancel is `field-work` VOID (work-entry.controller.ts:118-119); PHI and
 * the period lock are OWNER_ONLY cells (grant-rules.ts:63, :71); the Reyestr delete is the parties', the finance
 * categories' and the staff's (registry/permissions.ts).
 */
export const TOGGLE_CELLS: Record<string, { subjects: readonly Subject[]; action: string }> = {
  'orchards.DELETE': { subjects: ['land'], action: 'void' },
  'plantings.DELETE': { subjects: ['plantings'], action: 'void' },
  'fieldWork.SET_DAY_RATE': { subjects: ['field-work:wage-rates'], action: 'update' },
  'fieldWork.CANCEL_PLAN': { subjects: ['field-work'], action: 'void' },
  'fieldWork.RESOLVE_PHI': { subjects: ['field-work:phi-resolution'], action: 'update' },
  'materials.DELETE': { subjects: ['materials'], action: 'void' },
  'finance.SEE_MONEY': { subjects: ['finance'], action: 'read' },
  'finance.LOCK_PERIOD': { subjects: ['settings:period-lock'], action: 'update' },
  'finance.DELETE': { subjects: ['finance'], action: 'void' },
  'registry.SET_SALARY': { subjects: ['finance:salary-amounts'], action: 'update' },
  'registry.DELETE': {
    subjects: ['registry:parties', 'registry:fin-categories', 'registry:employees'],
    action: 'void',
  },
  // Not a role-editor toggle (not in TOGGLES): the lakes' archive / restore / delete right, the owner's by default and
  // grantable in the backend (grant-rules.ts:105; owner Q590 IQ-13 «by the right»; gate BG4 G-2).
  'irrigation.VOID_LAKES': { subjects: ['registry:lakes'], action: 'void' },
};

const WRITES: readonly string[] = ['create', 'update', 'void'];

type FarmEntries = NonNullable<CurrentUser['permissions']>;
type BackendRow = { subject: string; actions: string[] }[];

/** A cell's level from its actions: a write «Tam», `read` «Baxır», else «Görmür» (FX1; the role editor's `null`, FX3a). */
export const levelOfActions = (actions: readonly string[]): AccessLevel =>
  actions.some((action) => WRITES.includes(action)) ? F : actions.includes('read') ? V : N;

/** The backend row as the same entry on each farm; unknown subjects and actions are ignored. */
function entriesOfRow(role: string, farmIds: readonly string[], row: BackendRow): FarmEntries {
  const actionsOf = (subject: string) =>
    row.find((cell) => cell.subject === subject)?.actions ?? [];
  const modules = Object.fromEntries(
    MODULES.map((module) => {
      const level = levelOfActions(actionsOf(SUBJECT_OF[module]));
      const own = defaultLevel(role, module);
      const backendDefault =
        (isSystemRole(role) ? BACKEND_DEFAULTS[role]?.[module] : undefined) ?? own;
      return [module, level === backendDefault ? own : level];
    }),
  ) as Record<ModuleId, AccessLevel>;
  const toggles = Object.keys(TOGGLE_CELLS).filter((toggle) => {
    const cell = TOGGLE_CELLS[toggle];
    return (
      cell !== undefined &&
      cell.subjects.every((subject) => actionsOf(subject).includes(cell.action))
    );
  });
  return farmIds.map((farmId) => ({ farmId, role, modules, toggles }));
}

/** `/me` in the app's shape (FX1): the backend row spread over the farms, a custom role's name as `roleName`. */
export function currentUserOf({ customRole, permissions, ...user }: MeResponse): CurrentUser {
  const roleName = customRole?.name ?? user.roleName;
  const first = permissions?.[0];
  const entries =
    first !== undefined && 'subject' in first
      ? entriesOfRow(
          user.role,
          user.farms.map((farm) => farm.id),
          permissions as BackendRow,
        )
      : (permissions as FarmEntries | undefined);
  return {
    ...user,
    ...(roleName === undefined ? {} : { roleName }),
    ...(entries === undefined ? {} : { permissions: entries }),
  };
}

/**
 * The rights a screen reads: the Sahib's on every farm (organisation-wide, Müzakirə 1c); else `/me` `permissions` of the
 * header farm, or of every farm under «Bütün bağlar» (null). Without `permissions` (BR-13 open) the role's defaults.
 */
export function accessOf(
  user: Pick<CurrentUser, 'role' | 'farms' | 'permissions'>,
  farmId: string | null,
): Access {
  // An archived farm's entry is marked (owner decision 6a): `/me` `farms` carries the status.
  const marked = (entry: FarmAccess): FarmAccess =>
    user.farms.some((farm) => farm.id === entry.farmId && farm.status === 'ARCHIVED')
      ? { ...entry, archived: true }
      : entry;
  if (user.role === 'OWNER') return [marked(defaultAccess('OWNER', farmId ?? 'all'))];
  const all = user.permissions ?? user.farms.map((farm) => defaultAccess(user.role, farm.id));
  return (farmId === null ? all : all.filter((entry) => entry.farmId === farmId)).map((entry) =>
    marked(withParents(entry)),
  );
}

/** Whether the screen's farm is archived (owner decision 6a): view only, settlement aside. */
export const isArchived = (access: Access) => access.some((entry) => entry.archived === true);

/**
 * The rights of the settlement writes an archived farm still takes (owner decision 6a; the backend's
 * `@AllowsArchivedFarm` list, test/land/archived-farm.spec.ts:21-43): payments, cash operations and their cancel, the
 * cancel / void of an old record, the salary calculation, the cancel of pending work, the Sahib's lock date. The caller
 * opts in per right, as each backend route does.
 */
export const settling = (access: Access): Access =>
  access.map(({ archived: _archived, ...entry }) => entry);

const RANK = { none: 0, view: 1, full: 2 } as const;

/** The highest level of the module over the covered farms: a module is shown when one covered farm shows it (RE5-5). */
export const levelIn = (access: Access, module: ModuleId): AccessLevel =>
  access.reduce<AccessLevel>(
    (best, entry) => (RANK[entry.modules[module]] > RANK[best] ? entry.modules[module] : best),
    N,
  );

export const canSee = (access: Access, module: ModuleId) => levelIn(access, module) !== N;

/** A right held by roles of the backend's rules: the module it belongs to, a write or a read, and its roles. */
export type Rule = { module: ModuleId; write: boolean; roles: readonly Role[] };

/**
 * The rule on one farm. At the role's default level the role list decides. A level the Sahib lowered takes the writes
 * («Baxır» = read only, P:8587) and at «Görmür» the module's own reads (reads that roles without the module make too,
 * like the pickers, and the Reyestr catalogues stay); a level raised above the default (a created role always) adds the
 * rights the other roles hold at that level by default: «Tam» their writes, «Baxır» / «Tam» their reads.
 */
export function allowsOn(entry: FarmAccess, { module, write, roles }: Rule) {
  // An archived farm takes no write unless the caller opted in with `settling` (owner decision 6a).
  if (write && entry.archived) return false;
  const base = hasRole(roles, entry.role);
  if (entry.role === 'OWNER') return base;
  const now = RANK[entry.modules[module]];
  const own = RANK[defaultLevel(entry.role, module)];
  // A read other modules' screens make too (a role without the module is listed for it): the pickers.
  const shared = roles.some((role) => defaultLevel(role, module) === N);
  // A created role has no list of its own: it makes those shared reads like the roles that work on the farm.
  if (now === own) return base || (!write && shared && !isSystemRole(entry.role));
  // Lowered: no writes; at «Görmür» only the shared reads and the Reyestr catalogues the other screens pick from.
  if (now < own) return !write && base && (now > 0 || shared || module === 'registry');
  if (base) return true;
  return roles.some((role) => {
    const level = RANK[defaultLevel(role, module)];
    return role !== 'OWNER' && (write ? now === 2 && level === 2 : level > 0 && level <= now);
  });
}

/** A read on one covered farm is enough; a write needs every covered farm (least privilege under «Bütün bağlar»). */
export const allows = (access: Access, rule: Rule) =>
  access.length > 0 &&
  (rule.write
    ? access.every((entry) => allowsOn(entry, rule))
    : access.some((entry) => allowsOn(entry, rule)));

/**
 * Whether a role sees money (owner rule Q611, 2026-12-06: «Maliyyə haqq-hesab üçündür»). Finance «Baxır» or «Tam» sees
 * it: the role editor shows no «Pul məbləğlərini görür» switch there and a stored «off» reads as on. Below that the
 * switch alone decides (Q488 a); a role that does not see money cannot have Finance opened (the editor's toast, BR-159).
 */
export const seesMoneyWith = (moneySwitch: boolean, financeOpen: boolean) =>
  moneySwitch || financeOpen;

/**
 * A toggle on one farm: the Sahib always; else on, with its module visible (the money toggle needs no module, Q488 a,
 * and Finance «Baxır» turns it on, Q611; the Tam rule is the backend's, it turns a `requiresFull` toggle off below Tam).
 */
export const toggleOn = (entry: FarmAccess, toggle: ToggleId) =>
  // On an archived farm only the money read stays (owner decision 6a); a settlement toggle reads `settling`.
  (!entry.archived || toggle === 'finance.SEE_MONEY') &&
  (entry.role === 'OWNER' ||
    (toggle === 'finance.SEE_MONEY'
      ? seesMoneyWith(entry.toggles.includes(toggle), entry.modules.finance !== N)
      : entry.toggles.includes(toggle) && entry.modules[toggle.split('.')[0] as ModuleId] !== N));

/** A toggle on every covered farm. */
export const allowsToggle = (access: Access, toggle: ToggleId) =>
  access.length > 0 && access.every((entry) => toggleOn(entry, toggle));

/** The Sahib's own actions (season close, period lock, settings, …): the role, not a level. */
export const isOwner = (access: Access) =>
  access.length > 0 && access.every((entry) => entry.role === 'OWNER');

/** The role on every covered farm when it is one, else null. */
export const roleIn = (access: Access) => {
  const [first, ...rest] = access;
  return first && rest.every((entry) => entry.role === first.role) ? first.role : null;
};

/** Landing module after sign-in: Dashboard for the Sahib, else the first visible module (P:16727-16732). */
export function landingModule(access: Access): ModuleId | null {
  if (isOwner(access)) return 'dashboard';
  return MODULES.find((module) => canSee(access, module)) ?? null;
}
