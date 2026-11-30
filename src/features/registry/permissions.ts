import { allows, allowsToggle, isArchived, isOwner, type Access, type Role } from '@/features/auth';
import type { CatalogSegment } from './api/catalogApi';

// UX only, mirrors backend RBAC for `registry:parties` (PLAN-registry): OWNER full, ACCOUNTANT create/update/void,
// MANAGER create/update, VIEWER read. The prototype's "Mühasib = view only" is superseded (REGISTRY_SPEC G-17). The
// role lists are the rules at the default levels; the farm's levels and toggles narrow or widen them (group RE5): the
// Mühasib writes with Reyestr «Baxır» because that is its default (Q268 a, Q301 a, Q575 c).
const WRITERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER'];

export function partyPermissions(access: Access) {
  return {
    canWrite: allows(access, { module: 'registry', write: true, roles: WRITERS }),
    /** Reyestr «Silə bilər» (Müzakirə 1a; on for the Sahib and the Mühasib by default, Q575 c). */
    canDelete: allowsToggle(access, 'registry.DELETE'),
  };
}

// UX only, `registry:catalog` (AN-207): the Owner and the Manager write the catalogue tabs, the Accountant and the
// Viewer read them (the nav matrix and the prototype's Mühasib / Baxış = 1, P:7864-7869; owner Q201 a). Only the Owner
// deletes: backend vault 3.10-registry.md:52-58 «Y D S» / Menecer «Y D», footnote ¹ (:67) «Menecer S = YOX» (owner
// 2026-09-24 §10); products and product categories follow the same rule. The Reyestr «Silə bilər» toggle is the
// parties', categories' and staff's delete (RE5 deviation RE5-D3), not the catalogue's.
const CATALOG_WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];

// UX only, «Tənzimləmələr» (S3 RS4a, BW4): by default only the Sahib writes; the Manager, the Accountant and the
// Viewer read (owner Q340 b, ⑧ sources/wiki/Decisions.md:22; the backend PATCH is owner only). No toggle opens it yet
// (owner question Q578; AN-12, AN-271). An archived farm's settings are not written (owner decision 6a: the backend
// takes only its lock date and lock notice there, which the period-lock dialog writes).
export const canWriteSettings = (access: Access) => isOwner(access) && !isArchived(access);

// UX only, a person's salary amount, pay day and the move into or out of monthly pay (W8-26, OWNER-QERARLAR-2.md:359;
// vault `finance:salary-amounts`): «Maaşı dəyişə bilər», on for the Sahib and the Accountant by default (Q575 c); the
// Manager keeps the rest of the staff edit and the create with a salary (04-rollar-rbac.md:104). The backend refuses
// the Manager with 403 `3.10.5-pending-salary`.
export const canWriteSalary = (access: Access) => allowsToggle(access, 'registry.SET_SALARY');

/**
 * «Maliyyə kateqoriyaları» and «İşçilər» follow the parties' rights (vault 3.10-registry.md:60, :50, footnote ³ :69,
 * owner D26①): the Accountant creates, edits and deletes too (Q268 a, Q301 a), the Manager without delete.
 */
export function catalogPermissions(access: Access, segment?: CatalogSegment) {
  if (segment === 'categories' || segment === 'staff') return partyPermissions(access);
  return {
    canWrite: allows(access, { module: 'registry', write: true, roles: CATALOG_WRITERS }),
    canDelete: isOwner(access) && !isArchived(access),
  };
}
