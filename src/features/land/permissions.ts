import type { Role } from '@/features/auth';

// UX only, mirrors backend RBAC for land (3.03 S3:38-48, LAND_SPEC 1.4): OWNER and MANAGER write; ACCOUNTANT and
// VIEWER read everything; AGRONOMIST and OPERATOR may read the parcel list only (detail, rows, history, farm rollup
// answer 403). Long term these come from the API (docs/API_NEEDS.md AN-12).
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
const LIST_ONLY: readonly Role[] = ['AGRONOMIST', 'OPERATOR'];

export function landPermissions(role: Role) {
  const isListOnly = LIST_ONLY.includes(role);
  return {
    canWrite: WRITERS.includes(role),
    canOpenDetail: !isListOnly,
    canSeeRollup: !isListOnly,
  };
}
