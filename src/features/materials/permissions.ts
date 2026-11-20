import { allows, allowsToggle, type Access, type Role } from '@/features/auth';

// UX only, mirrors backend RBAC for materials (MATERIALS_SPEC 1.3; PMt:13, PMt:47, S7:135-153). The backend enforces
// it. Operator reads only (Q39 default: the backend gives READ_ONLY, the prototype hides the same buttons); Mühasib and
// Baxış read; Aqronom does not see the module. The farm's levels and toggles narrow or widen it (group RE5).
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];

export function materialPermissions(access: Access) {
  return {
    /** «Alış», «Sayım», «Transfer», «Toplu qiymət»: Sahib and Menecer. */
    canWrite: allows(access, { module: 'materials', write: true, roles: WRITERS }),
    /** Stock value, prices and purchases: «Pul məbləğlərini görür» (`canSeeMoney`, P:7762; CV:206; owner Q488 a). */
    seesMoney: allowsToggle(access, 'finance.SEE_MONEY'),
  };
}
