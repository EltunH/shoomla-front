import { hasRole, type Role } from '@/features/auth';

// UX only, mirrors backend RBAC for plantings (3.05 S5:46-58, PLANTINGS_SPEC 1.4): OWNER and MANAGER write plantings
// and losses; VIEWER reads. ACCOUNTANT, AGRONOMIST and OPERATOR do not see the module (prototype matrix). Writers may delete
// a planting; the backend blocks it while work entries exist (AN-39, owner OQ-14 a).
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];

export function plantingPermissions(role: string) {
  return {
    canWrite: hasRole(WRITERS, role),
    // Season close / reopen: Sahib only (R-07a, Q13 a; PM:233). Manager gets 403.
    canManageSeasons: role === 'OWNER',
  };
}
