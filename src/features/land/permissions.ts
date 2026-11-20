import { hasRole, type Role } from '@/features/auth';

// UX only, mirrors backend RBAC for land (3.03 S3:38-48, LAND_SPEC 1.4): OWNER and MANAGER write; ACCOUNTANT,
// VIEWER and AGRONOMIST read the whole module (owner LND-27, AN-178); OPERATOR has no land module. Long term these
// come from the API (docs/API_NEEDS.md AN-12).
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];

export function landPermissions(role: string) {
  return { canWrite: hasRole(WRITERS, role) };
}
