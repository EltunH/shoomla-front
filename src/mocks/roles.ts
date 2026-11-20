import { moduleAccess, roleSchema, type Role } from '@/features/auth';
import { MODULES, type ModuleId } from '@/shared/config/routes';

// Mock store of the per-farm role matrix (group RE, owner Q458 b, Müzakirə 2026-11-19 1b; AN-308, AN-309, pending
// BR-10): one matrix per farm, seeded on its first read with the defaults of a new farm (1e; draft «Prototype default
// matrix», the app's levels `moduleAccess`, P:7864-7869; the Menecer's = owner Q3, Q491 a) and the draft's «Toggle
// defaults» (RE2). Each role row of a farm carries its own concurrency token (3.0.4 pattern). The backend writes the
// audit row; the mock keeps it structured.

export type MockRoleLevel = 'NONE' | 'VIEW' | 'FULL';
export type MockRoleToggle = { module: ModuleId; key: string; on: boolean; requiresFull: boolean };
export type MockRoleRow = {
  role: Role;
  updatedAt: string;
  modules: Record<ModuleId, MockRoleLevel>;
  toggles: MockRoleToggle[];
};

const LEVEL = { none: 'NONE', view: 'VIEW', full: 'FULL' } as const;
const SEEDED_AT = '2026-11-20T00:00:00.000Z';

/**
 * Which module carries which «əlavə icazə» (owner Q483 a): field work the day rate, the plan cancel and the PHI close;
 * finance the money amounts (not a write right, Q488 a) and the period close; Reyestr the salary; «Silə bilər» under
 * every module the app deletes in (parcels, plantings, tara types, write-offs, parties / catalogues). The Reyestr salary
 * and delete are not bound to Tam either (Q575 c): the Mühasib keeps them with Reyestr «Baxır» (Q268 a, Q301 a, W8-26).
 */
export const TOGGLE_LAYOUT: readonly { module: ModuleId; key: string; requiresFull: boolean }[] = [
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

/**
 * The toggles on for a new farm, before the Tam rule (draft «Toggle defaults», today's per-feature role lists): the
 * Menecer day rate (`canSetWage`), plan cancel (Q461 a), PHI (Q37 b), the deletes of land / plantings / materials
 * (their writers), money; salary and period close off (W8-26, `canLock` Sahib only). The Mühasib money, finance delete,
 * salary and Reyestr delete (`canWriteSalary`, `DELETERS`). The Operator plan cancel only (Q461 a; day rate off Q456 b,
 * PHI off). The Aqronom nothing. Baxış money. Money = Maliyyə ≥ Baxır (P:7871, Q488 a).
 */
const DEFAULT_ON: Record<Role, readonly string[]> = {
  OWNER: TOGGLE_LAYOUT.map(({ module, key }) => `${module}.${key}`),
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

const matrices = new Map<string, MockRoleRow[]>();

/** «İstifadəçilər · icazə dəyişdi · {role} · {module}: {old} → {new}» (P:10115) + the farm, as data. */
export const roleAudit: {
  farmId: string;
  role: Role;
  module: ModuleId;
  from: MockRoleLevel;
  to: MockRoleLevel;
}[] = [];

/** «İstifadəçilər · icazə dəyişdi · {role} · {module} · {toggle}: verildi | alındı» + the farm, as data (RE2-5). */
export const roleToggleAudit: {
  farmId: string;
  role: Role;
  module: ModuleId;
  key: string;
  on: boolean;
}[] = [];

const defaults = (role: Role) =>
  Object.fromEntries(
    MODULES.map((module) => [module, LEVEL[moduleAccess(role, module)]]),
  ) as Record<ModuleId, MockRoleLevel>;

/** A write toggle is never on while its module is below Tam (owner Q484 a). */
export const allowedOn = (
  toggle: Pick<MockRoleToggle, 'module' | 'requiresFull'>,
  modules: Record<ModuleId, MockRoleLevel>,
) => !toggle.requiresFull || modules[toggle.module] === 'FULL';

/** The farm's matrix, seeded with the new-farm defaults on first use. */
export function roleMatrixOf(farmId: string) {
  let rows = matrices.get(farmId);
  if (!rows) {
    rows = roleSchema.options.map((role) => {
      const modules = defaults(role);
      return {
        role,
        updatedAt: SEEDED_AT,
        modules,
        toggles: TOGGLE_LAYOUT.map((toggle) => ({
          ...toggle,
          on:
            DEFAULT_ON[role].includes(`${toggle.module}.${toggle.key}`) &&
            allowedOn(toggle, modules),
        })),
      };
    });
    matrices.set(farmId, rows);
  }
  return rows;
}

/** A token later than the last one, even within one millisecond. */
export const nextToken = (previous: string) =>
  new Date(Math.max(Date.now(), Date.parse(previous) + 1)).toISOString();

export function resetRoles() {
  matrices.clear();
  roleAudit.length = 0;
  roleToggleAudit.length = 0;
}
