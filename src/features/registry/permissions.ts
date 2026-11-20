import { hasRole, type Role } from '@/features/auth';
import type { CatalogSegment } from './api/catalogApi';

// UX only, mirrors backend RBAC for `registry:parties` (PLAN-registry): OWNER full, ACCOUNTANT create/update/void,
// MANAGER create/update, VIEWER read. The prototype's "Mühasib = view only" is superseded (REGISTRY_SPEC G-17).
const WRITERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER'];
const DELETERS: readonly Role[] = ['OWNER', 'ACCOUNTANT'];

export function partyPermissions(role: string) {
  return { canWrite: hasRole(WRITERS, role), canDelete: hasRole(DELETERS, role) };
}

// UX only, `registry:catalog` (AN-207): the Owner and the Manager write the catalogue tabs, the Accountant and the
// Viewer read them (the nav matrix and the prototype's Mühasib / Baxış = 1, P:7864-7869; owner Q201 a). Only the Owner
// deletes: backend vault 3.10-registry.md:52-58 «Y D S» / Menecer «Y D», footnote ¹ (:67) «Menecer S = YOX» (owner
// 2026-09-24 §10); products and product categories follow the same rule.
const CATALOG_WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
const CATALOG_DELETERS: readonly Role[] = ['OWNER'];

// UX only, «Tənzimləmələr» (S3 RS4a, BW4): by default only the Sahib writes; the Manager, the Accountant and the
// Viewer read (owner Q340 b, ⑧ sources/wiki/Decisions.md:22; the backend PATCH is owner only). The Sahib opening it to
// the Manager per orchard is the role editor (Q458 b, AN-12, AN-271).
const SETTINGS_WRITERS: readonly Role[] = ['OWNER'];
export const canWriteSettings = (role: string) => hasRole(SETTINGS_WRITERS, role);

// UX only, a person's salary amount, pay day and the move into or out of monthly pay (W8-26, OWNER-QERARLAR-2.md:359;
// vault `finance:salary-amounts`): the Sahib and the Accountant; the Manager keeps the rest of the staff edit and the
// create with a salary (04-rollar-rbac.md:104). The backend refuses the Manager with 403 `3.10.5-pending-salary`.
const SALARY_WRITERS: readonly Role[] = ['OWNER', 'ACCOUNTANT'];
export const canWriteSalary = (role: string) => hasRole(SALARY_WRITERS, role);

/**
 * «Maliyyə kateqoriyaları» and «İşçilər» follow the parties' rights (vault 3.10-registry.md:60, :50, footnote ³ :69,
 * owner D26①): the Accountant creates, edits and deletes too (Q268 a, Q301 a), the Manager without delete.
 */
export function catalogPermissions(role: string, segment?: CatalogSegment) {
  if (segment === 'categories' || segment === 'staff') return partyPermissions(role);
  return { canWrite: hasRole(CATALOG_WRITERS, role), canDelete: hasRole(CATALOG_DELETERS, role) };
}
