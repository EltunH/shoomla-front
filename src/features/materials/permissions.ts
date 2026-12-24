import {
  accessOf,
  allows,
  allowsToggle,
  settling,
  type Access,
  type CurrentUser,
  type Role,
} from '@/features/auth';

// UX only, mirrors backend RBAC for materials (MATERIALS_SPEC 1.3; PMt:13, PMt:47, S7:135-153). The backend enforces
// it. Operator reads only (Q39 default: the backend gives READ_ONLY, the prototype hides the same buttons); Mühasib and
// Baxış read; Aqronom does not see the module. The farm's levels and toggles narrow or widen it (group RE5).
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];

export function materialPermissions(access: Access) {
  return {
    /** «Alış», «Sayım», «Transfer», «Toplu qiymət»: Sahib and Menecer. */
    canWrite: allows(access, { module: 'materials', write: true, roles: WRITERS }),
    /**
     * A tara type's delete and a purchase's void: also «Silə bilər» (owner Q580 a; BG1b G-31); read without the archive
     * mark, the void being a settlement write there (owner decision 6a).
     */
    canDelete: allowsToggle(settling(access), 'materials.DELETE'),
    /** Stock value, prices and purchases: «Pul məbləğlərini görür» (`canSeeMoney`, P:7762; CV:206; owner Q488 a). */
    seesMoney: allowsToggle(access, 'finance.SEE_MONEY'),
  };
}

/** «Haraya» of a transfer: the caller's other farms where the caller may write stock (not archived, MATERIALS CREATE). */
export const transferTargets = (user: CurrentUser, fromFarmId: string) =>
  user.farms.filter(
    (farm) => farm.id !== fromFarmId && materialPermissions(accessOf(user, farm.id)).canWrite,
  );
