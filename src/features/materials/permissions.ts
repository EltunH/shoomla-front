import { hasRole, type Role } from '@/features/auth';

// UX only, mirrors backend RBAC for materials (MATERIALS_SPEC 1.3; PMt:13, PMt:47, S7:135-153). The backend enforces
// it. Operator reads only (Q39 default: the backend gives READ_ONLY, the prototype hides the same buttons); Mühasib and
// Baxış read; Aqronom does not see the module.
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
// Named, not «every role but …»: a role the Sahib created sees no money until RE5 reads its levels (group RE4).
const MONEY_READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];

export function materialPermissions(role: string) {
  return {
    /** «Alış», «Sayım», «Transfer», «Toplu qiymət»: Sahib and Menecer. */
    canWrite: hasRole(WRITERS, role),
    /** Stock value, prices and purchases: roles with finance read (`canSeeMoney`, P:7762; CV:206). */
    seesMoney: hasRole(MONEY_READERS, role),
  };
}
