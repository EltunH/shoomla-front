import { allows, allowsToggle, isArchived, levelIn, type Access, type Role } from '@/features/auth';

// UX only, mirrors the backend's IRRIGATION subject (rbac-matrix.ts:156-391): Owner / Manager / Operator read, write and
// void (cancel a log); Agronomist / Viewer read; the Accountant has none (no nav, P:7864-7869). The farm's levels narrow
// or widen it (group RE5, `allows`); no irrigation without field-work read (decision 7a, `accessOf`).
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER', 'OPERATOR'];

export function irrigationPermissions(access: Access, farmId: string | null) {
  const writes = allows(access, { module: 'irrigation', write: true, roles: WRITERS });
  // The lakes are the Reyestr's catalogue (`registry:lakes`, BE subject-module.ts:46): its level decides, not this module's.
  const writesLakes = allows(access, { module: 'registry', write: true, roles: WRITERS });
  return {
    /** «Suvarma yaz», «Ləğv» (P:10312 `_irCanW`); «Bütün bağlar» is view only (owner OQ-2 c, Q407 b). */
    canWrite: writes && farmId !== null,
    /** «Yeni göl», «Redaktə». */
    canWriteLakes: writesLakes && farmId !== null,
    /**
     * A lake's «Sil / Arxiv» and «Geri qaytar» (P:10460 `lkIsSahib`): `/me`'s `irrigation.VOID_LAKES` toggle, by the
     * backend's defaults on for the Sahib, the Menecer and the Operator (owner Q590 IQ-13: by the right, not the role name;
     * gate BG4 G-2). It adds to the lakes' edit right only, and is off while Irrigation is «Görmür» (BE farm-cells.ts:231).
     */
    canVoidLakes: writesLakes && allowsToggle(access, 'irrigation.VOID_LAKES') && farmId !== null,
    /**
     * The shell's read-only banner (P:8587): a «Baxır» level or a role without the writes; an archived farm's notice
     * gives its own reason (owner decision 6a).
     */
    isViewOnly: (levelIn(access, 'irrigation') === 'view' || !writes) && !isArchived(access),
    /** The same banner on the «Göllər» tab. */
    isLakesViewOnly: !writesLakes && !isArchived(access),
  };
}
