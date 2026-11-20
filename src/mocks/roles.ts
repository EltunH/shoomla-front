import { moduleAccess, roleSchema, type Role } from '@/features/auth';
import { MODULES, type ModuleId } from '@/shared/config/routes';

// Mock store of the per-farm role matrix (group RE, owner Q458 b, Müzakirə 2026-11-19 1b; AN-308, pending BR-10): one
// matrix per farm, seeded on its first read with the defaults of a new farm (1e; draft «Prototype default matrix», the
// app's levels `moduleAccess`, P:7864-7869; the Menecer's = owner Q3, Q491 a). Each role row of a farm carries its own
// concurrency token (3.0.4 pattern). The backend writes the audit row; the mock keeps it structured.

export type MockRoleLevel = 'NONE' | 'VIEW' | 'FULL';
export type MockRoleRow = {
  role: Role;
  updatedAt: string;
  modules: Record<ModuleId, MockRoleLevel>;
};

const LEVEL = { none: 'NONE', view: 'VIEW', full: 'FULL' } as const;
const SEEDED_AT = '2026-11-20T00:00:00.000Z';

const matrices = new Map<string, MockRoleRow[]>();

/** «İstifadəçilər · icazə dəyişdi · {role} · {module}: {old} → {new}» (P:10115) + the farm, as data. */
export const roleAudit: {
  farmId: string;
  role: Role;
  module: ModuleId;
  from: MockRoleLevel;
  to: MockRoleLevel;
}[] = [];

const defaults = (role: Role) =>
  Object.fromEntries(
    MODULES.map((module) => [module, LEVEL[moduleAccess(role, module)]]),
  ) as Record<ModuleId, MockRoleLevel>;

/** The farm's matrix, seeded with the new-farm defaults on first use. */
export function roleMatrixOf(farmId: string) {
  let rows = matrices.get(farmId);
  if (!rows) {
    rows = roleSchema.options.map((role) => ({
      role,
      updatedAt: SEEDED_AT,
      modules: defaults(role),
    }));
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
}
