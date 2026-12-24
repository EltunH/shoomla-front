import { allows, defaultLevel, isArchived, levelIn, type Access, type Role } from '@/features/auth';

// UX only, mirrors the backend's MACHINERY subject (rbac-matrix.ts:145-383): Owner FULL, Manager READ_WRITE, Accountant
// and Viewer READ_ONLY, Agronomist and Operator NONE. The farm's levels narrow or widen it (group RE5, `allows`).
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];

/** The `GET /v1/machines` read (the other modules' readers without it name machines from `/machines/options`). */
export const readsMachines = (access: Access) =>
  allows(access, { module: 'machinery', write: false, roles: READERS });

/**
 * Delete of a machine or a tank, void of a fuel purchase (`machinery` VOID): the Sahib, and a role raised to Machinery
 * «Tam» (a created role always); not the Menecer, whose default «Tam» has no VOID (BE farm-cells.ts:197, rbac-matrix.ts).
 */
export const voidsMachinery = (access: Access) =>
  allows(access, { module: 'machinery', write: true, roles: WRITERS }) &&
  access.every(
    (entry) => entry.role === 'OWNER' || defaultLevel(entry.role, 'machinery') !== 'full',
  );

export function machineryPermissions(access: Access, farmId: string | null) {
  const writes = allows(access, { module: 'machinery', write: true, roles: WRITERS });
  return {
    /**
     * The add buttons and every card write (P:8587-8588 `_cwCur`); none for a read-only role (TX-Q5: owner Q161 b,
     * Q393 a, Q122 a) and none under «Bütün bağlar» (owner OQ-2 c, Q397 b, Q407 b).
     */
    canWrite: writes && farmId !== null,
    /** The read-only banner (P:285-287): a «Baxır» level or a role without the writes; an archived farm has its own. */
    isViewOnly: (levelIn(access, 'machinery') === 'view' || !writes) && !isArchived(access),
  };
}
