import type { Role } from '@/features/auth';

// UX only, mirrors backend RBAC for `registry:parties` (PLAN-registry): OWNER full, ACCOUNTANT create/update/void,
// MANAGER create/update, VIEWER read. The prototype's "Mühasib = view only" is superseded (REGISTRY_SPEC G-17).
const WRITERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER'];
const DELETERS: readonly Role[] = ['OWNER', 'ACCOUNTANT'];

export function partyPermissions(role: Role) {
  return { canWrite: WRITERS.includes(role), canDelete: DELETERS.includes(role) };
}

// UX only, `registry:catalog` (AN-207): the Owner and the Manager write the catalogue tabs, the Accountant and the
// Viewer read them (the nav matrix and the prototype's Mühasib / Baxış = 1, P:7864-7869; owner Q201 a, planned).
const CATALOG_WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];

export function catalogPermissions(role: Role) {
  return { canWrite: CATALOG_WRITERS.includes(role) };
}
