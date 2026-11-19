import type { Role } from '@/features/auth';
import type { CatalogSegment } from './api/catalogApi';

// UX only, mirrors backend RBAC for `registry:parties` (PLAN-registry): OWNER full, ACCOUNTANT create/update/void,
// MANAGER create/update, VIEWER read. The prototype's "Mühasib = view only" is superseded (REGISTRY_SPEC G-17).
const WRITERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER'];
const DELETERS: readonly Role[] = ['OWNER', 'ACCOUNTANT'];

export function partyPermissions(role: Role) {
  return { canWrite: WRITERS.includes(role), canDelete: DELETERS.includes(role) };
}

// UX only, `registry:catalog` (AN-207): the Owner and the Manager write the catalogue tabs, the Accountant and the
// Viewer read them (the nav matrix and the prototype's Mühasib / Baxış = 1, P:7864-7869; owner Q201 a). Only the Owner
// deletes: backend vault 3.10-registry.md:52-58 «Y D S» / Menecer «Y D», footnote ¹ (:67) «Menecer S = YOX» (owner
// 2026-09-24 §10); products and product categories follow the same rule.
const CATALOG_WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
const CATALOG_DELETERS: readonly Role[] = ['OWNER'];

// UX only, «Tənzimləmələr» (S3 RS4a): the Sahib and the Manager write, the Accountant and the Viewer read (owner Q340 a,
// 04-rollar-rbac.md:141-146); the backend PATCH still has the Manager `RBAC_PENDING` (3.16-cross-cutting.md:105, AN-271).
const SETTINGS_WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
export const canWriteSettings = (role: Role) => SETTINGS_WRITERS.includes(role);

/**
 * «Maliyyə kateqoriyaları» and «İşçilər» follow the parties' rights (vault 3.10-registry.md:60, :50, footnote ³ :69,
 * owner D26①): the Accountant creates, edits and deletes too (Q268 a, Q301 a), the Manager without delete.
 */
export function catalogPermissions(role: Role, segment?: CatalogSegment) {
  if (segment === 'categories' || segment === 'staff') return partyPermissions(role);
  return { canWrite: CATALOG_WRITERS.includes(role), canDelete: CATALOG_DELETERS.includes(role) };
}
