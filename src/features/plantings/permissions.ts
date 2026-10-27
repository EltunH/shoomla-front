import type { Role } from '@/features/auth';

// UX only, mirrors backend RBAC for plantings (3.05 S5:46-58, PLANTINGS_SPEC 1.4): OWNER and MANAGER write plantings
// and losses; VIEWER reads. ACCOUNTANT, AGRONOMIST and OPERATOR do not see the module (prototype matrix). Delete stays
// off until the backend guards plantings referenced by harvest or work entries (PLANTINGS_SPEC P-28, AN-39).
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];

export function plantingPermissions(role: Role) {
  return {
    canWrite: WRITERS.includes(role),
    // Season close / reopen: Sahib only (R-07a, Q13 a; PM:233). Manager gets 403.
    canManageSeasons: role === 'OWNER',
  };
}
