import { allows, allowsToggle, type Access, type Role } from '@/features/auth';

// UX only, mirrors backend RBAC for land (3.03 S3:38-48, LAND_SPEC 1.4): OWNER and MANAGER write; ACCOUNTANT,
// VIEWER and AGRONOMIST read the whole module (owner LND-27, AN-178); OPERATOR has no land module. The farm's levels
// narrow or widen the rule (group RE5, AN-314).
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];

export function landPermissions(access: Access) {
  return {
    canWrite: allows(access, { module: 'orchards', write: true, roles: WRITERS }),
    /** The kvartal's delete and archive: also «Silə bilər» (owner Q580 a; BG1b G-31). */
    canDelete: allowsToggle(access, 'orchards.DELETE'),
  };
}
