import { allowsOn, isArchived, type Access, type Role } from '@/features/auth';

// UX only, mirrors the backend (rbac-matrix.ts at cdf4568, live scripts/parity/ag/out/ag0-backend.txt): AGRONOMY read
// Owner / Manager / Agronomist / Viewer; create Owner / Agronomist (the Manager does not write one, D26③); the
// execution («İş qeydinə çevir», «Görülüb», `agronomy:execution` UPDATE) Owner / Manager; the evaluation
// (`agronomy:evaluation` UPDATE, owner Q690 a) Owner / Agronomist, as the prototype (P:11837). The farm's levels narrow or widen each.
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'AGRONOMIST', 'VIEWER'];
const WRITERS: readonly Role[] = ['OWNER', 'AGRONOMIST'];
const EXECUTORS: readonly Role[] = ['OWNER', 'MANAGER'];

const rule = (write: boolean, roles: readonly Role[]) =>
  ({ module: 'agronomy', write, roles }) as const;

export function agronomyPermissions(access: Access) {
  // The Sahib's access is one entry for every farm ('all').
  const on = (farmId: string) =>
    access.filter((entry) => entry.farmId === farmId || entry.farmId === 'all');
  const anyFarm = (roles: readonly Role[]) =>
    access.some((entry) => allowsOn(entry, rule(true, roles)));
  // «+ Tövsiyə yaz» when the role writes on the orchard on screen; under «Bütün bağlar» the view hides it and every card
  // write (OQ-2 c, as owner Q397 b took the field-work plan button out there; AG1-23, gate AG G-1).
  const canAdd = anyFarm(WRITERS);
  const writesOn = (farmId: string) =>
    on(farmId).some((entry) => allowsOn(entry, rule(true, WRITERS)));
  return {
    canAdd,
    /** The orchards the «Yeni tövsiyə» form offers in «Bağ» (AG4-10). */
    canAddOn: writesOn,
    /** The orchards whose list the screen reads under «Bütün bağlar». */
    readsOn: (farmId: string) => on(farmId).some((entry) => allowsOn(entry, rule(false, READERS))),
    /** «İş qeydinə çevir» / «Görülüb» on a card of this orchard (AG2-35 .. AG2-40). */
    canExecute: (farmId: string) =>
      on(farmId).some((entry) => allowsOn(entry, rule(true, EXECUTORS))),
    /** «Təsirli oldu» / «Təkrar lazımdır» on a card of this orchard (AG2-31, AG2-37). */
    canEvaluate: writesOn,
    /**
     * The read-only banner (P:285-287): the page offers the role no write at all (no add, no execution, no evaluation:
     * the evaluators are the writers); an archived farm's notice gives its own reason (owner decision 6a).
     */
    isViewOnly: !canAdd && !anyFarm(EXECUTORS) && !isArchived(access),
  };
}
