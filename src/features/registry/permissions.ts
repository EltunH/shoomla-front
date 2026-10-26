import type { Role } from '@/features/auth';

// UX only, mirrors backend RBAC for `registry:parties` (PLAN-registry): OWNER full, ACCOUNTANT create/update/void,
// MANAGER create/update, VIEWER read. The prototype's "Mühasib = view only" is superseded (REGISTRY_SPEC G-17).
const WRITERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER'];
const DELETERS: readonly Role[] = ['OWNER', 'ACCOUNTANT'];

export function partyPermissions(role: Role) {
  return { canWrite: WRITERS.includes(role), canDelete: DELETERS.includes(role) };
}
