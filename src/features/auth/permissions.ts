import { MODULES, type ModuleId } from '@/shared/config/routes';
import { roleSchema } from './schemas';
import type { TFunction } from 'i18next';
import type { CurrentUser, Role } from './types';

// UX only: decides which nav items and write buttons are shown. The backend enforces every permission.
// Source: prototype default matrix `_rolePermDefault` (docs/design/PATTERNS.md "Role-based visibility").
// MANAGER has no prototype default; it mirrors OWNER (owner decision Q3, 2026-10-27). Per-feature write rules still
// follow backend RBAC, e.g. MANAGER cannot delete parties (features/registry/permissions.ts).

export type AccessLevel = 'none' | 'view' | 'full';

const N = 'none';
const V = 'view';
const F = 'full';

// Column order = MODULES order.
const MATRIX: Record<Role, readonly AccessLevel[]> = {
  OWNER: [F, F, F, F, F, F, F, F, F, F, F, F],
  MANAGER: [F, F, F, F, F, F, F, F, F, F, F, F],
  ACCOUNTANT: [V, V, N, N, V, F, N, N, V, V, V, V],
  // fieldWork V: owner answer FW-19 (docs/OWNER_QUESTIONS_2026-11-03.md:443, replaces Q21); backend read AN-184.
  AGRONOMIST: [N, V, N, V, N, N, F, V, N, N, V, N],
  // materials V: the backend gives the Operator READ_ONLY, owner answer Q39 a (prototype default F, P:7755).
  OPERATOR: [N, N, N, F, V, N, N, F, N, N, N, N],
  VIEWER: [V, V, V, V, V, V, V, V, V, V, V, V],
};

/** A system role code (labels `shell.roles.*`), not the id of a role the Sahib created (groups RE3, RE4). */
export const isSystemRole = (role: string): role is Role => roleSchema.safeParse(role).success;

/**
 * Whether the session role is one of `roles`. A role the Sahib created is none of them: it gets no right here until RE5
 * reads the caller's levels (least privilege; the backend decides anyway).
 */
export const hasRole = (roles: readonly Role[], role: string) =>
  roles.some((item) => item === role);

/** The session role's label: a created role's name from `/me` (AN-313), a system role's own text, else «—». */
export const roleLabelOf = (user: Pick<CurrentUser, 'role' | 'roleName'>, t: TFunction) =>
  user.roleName ?? (isSystemRole(user.role) ? t(`shell.roles.${user.role}`) : '—');

export function moduleAccess(role: string, module: ModuleId): AccessLevel {
  return isSystemRole(role) ? (MATRIX[role][MODULES.indexOf(module)] ?? 'none') : 'none';
}

export function canSee(role: string, module: ModuleId) {
  return moduleAccess(role, module) !== 'none';
}

/** Landing module after sign-in: Dashboard for the owner, otherwise the first visible module (prototype L16516). */
export function landingModule(role: string): ModuleId | null {
  if (role === 'OWNER') return 'dashboard';
  return MODULES.find((module) => canSee(role, module)) ?? null;
}
