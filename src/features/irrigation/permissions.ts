import { allows, allowsToggle, isArchived, levelIn, type Access, type Role } from '@/features/auth';

// UX only, mirrors the backend's IRRIGATION subject (rbac-matrix.ts:156-391): Owner / Manager / Operator read, write and
// void (cancel a log); Agronomist / Viewer read; the Accountant has none (no nav, P:7864-7869). The farm's levels narrow
// or widen it (group RE5, `allows`); no irrigation without field-work read (decision 7a, `accessOf`).
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER', 'OPERATOR'];

export function irrigationPermissions(access: Access, farmId: string | null) {
  const writes = allows(access, { module: 'irrigation', write: true, roles: WRITERS });
  return {
    /** «Suvarma yaz», «Ləğv» (P:10312 `_irCanW`); «Bütün bağlar» is view only (owner OQ-2 c, Q407 b). */
    canWrite: writes && farmId !== null,
    /**
     * A lake's «Sil / Arxiv» and «Geri qaytar» (P:10460 `lkIsSahib`): the LAKES VOID right, the owner's by default (owner
     * Q590 IQ-13: by the right, not the role name; backend lake.service.ts `refuseCell`): `/me`'s `registry:lakes` VOID
     * cell (auth `TOGGLE_CELLS`; gate BG4 G-2).
     */
    canVoidLakes: allowsToggle(access, 'irrigation.VOID_LAKES') && farmId !== null,
    /**
     * The shell's read-only banner (P:8587): a «Baxır» level or a role without the writes; an archived farm's notice
     * gives its own reason (owner decision 6a).
     */
    isViewOnly: (levelIn(access, 'irrigation') === 'view' || !writes) && !isArchived(access),
  };
}
