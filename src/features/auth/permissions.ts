import { MODULES, type ModuleId } from '@/shared/config/routes';
import type { Role } from './types';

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

export function moduleAccess(role: Role, module: ModuleId): AccessLevel {
  return MATRIX[role][MODULES.indexOf(module)] ?? 'none';
}

export function canSee(role: Role, module: ModuleId) {
  return moduleAccess(role, module) !== 'none';
}

/** Landing module after sign-in: Dashboard for the owner, otherwise the first visible module (prototype L16516). */
export function landingModule(role: Role): ModuleId | null {
  if (role === 'OWNER') return 'dashboard';
  return MODULES.find((module) => canSee(role, module)) ?? null;
}
