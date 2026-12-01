import { allows, allowsToggle, isArchived, isOwner, type Access, type Role } from '@/features/auth';

// UX only, mirrors backend RBAC for plantings (3.05 S5:46-58, PLANTINGS_SPEC 1.4): OWNER and MANAGER write plantings
// and losses; VIEWER reads. ACCOUNTANT, AGRONOMIST and OPERATOR do not see the module (prototype matrix). Writers may delete
// a planting; the backend blocks it while work entries exist (AN-39, owner OQ-14 a). The farm's levels narrow or widen
// the rule (group RE5).
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];

export function plantingPermissions(access: Access) {
  return {
    canWrite: allows(access, { module: 'plantings', write: true, roles: WRITERS }),
    /** A planting's delete and a loss's void: also «Silə bilər» (owner Q580 a; BG1b G-31). */
    canDelete: allowsToggle(access, 'plantings.DELETE'),
    // Season close / reopen: Sahib only (R-07a, Q13 a; PM:233). Manager gets 403. Not on an archived farm (owner 6a).
    canManageSeasons: isOwner(access) && !isArchived(access),
  };
}
