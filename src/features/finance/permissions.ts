import {
  allows,
  allowsToggle,
  isArchived,
  isOwner,
  settling,
  type Access,
  type Role,
} from '@/features/auth';
import { useAccess, useSelectedFarm } from '@/features/farm-scope';

// UX only, mirrors backend RBAC for finance (FINANCE_SPEC 1.4; S8:52-68, S9:40-57, S16:165). The backend enforces it.
// The role lists are the rules at the default levels; the farm's levels and toggles narrow or widen them (group RE5).
const WRITERS: readonly Role[] = ['OWNER', 'ACCOUNTANT'];
const WAGE_PAYERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER'];

export function financePermissions(access: Access) {
  const owner = isOwner(access);
  // An archived farm takes settlement only (owner decision 6a): the rights below that read `settling` stay there.
  const ownerWrites = owner && !isArchived(access);
  return {
    /** Events, sales, cash operations, payments, voids, salaries: Sahib and Mühasib. */
    canWrite: allows(access, { module: 'finance', write: true, roles: WRITERS }),
    /**
     * The monthly payroll and its pending months: Sahib and Mühasib (BE `rbac-matrix.ts` SALARIES READ; J7-14). At a
     * Maliyyə lowered to «Baxır» the backend gives no salaries at all (BE farm-cells.ts:106-112): only «Tam» reads them.
     * A read: one covered farm is enough.
     */
    canReadSalaries: settling(access).some((farm) =>
      allows([farm], { module: 'finance', write: true, roles: WRITERS }),
    ),
    /**
     * The settlement part of `canWrite` (payments, cash operations, their cancel, the void of a record, the salary
     * calculation): on an archived farm too (owner decision 6a; BE `@AllowsArchivedFarm`).
     */
    canSettle: allows(settling(access), { module: 'finance', write: true, roles: WRITERS }),
    /**
     * The cancel / void of a finance row (events, sales, payments, cash operations and counts, opening balances, Ziyan):
     * also «Silə bilər» (owner Q580 a; BG1b G-31); a settlement write, so an archived farm's too (6a).
     */
    canDelete: allowsToggle(settling(access), 'finance.DELETE'),
    /** Menecer pays wage and employee debts only (`finance:wage-payments`, AC-7, owner Q3); a payment settles (6a). */
    canPayWages: allows(settling(access), { module: 'finance', write: true, roles: WAGE_PAYERS }),
    /** A tara deposit in or out of the kassa (`finance:tara-deposits`; owner Q757 a): the Menecer too, at «Tam». */
    canWriteTaraDeposits: allows(access, { module: 'finance', write: true, roles: WAGE_PAYERS }),
    /** «Pul məbləğlərini görür»: without it the backend leaves the money out and takes no purchase paid from the box. */
    seesMoney: allowsToggle(access, 'finance.SEE_MONEY'),
    /** Period lock and its reopening: Sahib only (S16:166); an archived farm's too (6a, `PUT …/lock-date`). */
    canLock: owner,
    /** «Dövrü bağlaya bilər»: the lock moved forward only, by the role on the farm (owner Q489 a; BR-10). */
    canLockForward: allowsToggle(access, 'finance.LOCK_PERIOD'),
    /** Close / reopen a load (Göndərmə): Sahib only, like the lots (R-42, P:16019). */
    canCloseShipment: ownerWrites,
    /** Close / reopen a storage lot (R-42, P:12242). */
    canCloseLot: ownerWrites,
    /** «İlkin sərmayə»: Sahib only (N2, P:10807). */
    canEditCapital: ownerWrites,
    /**
     * A crew's pay period (the «Verəcək» chip, owner Q707 a): a pay schedule is the owner's to change (BE
     * `writesPaySchedules`, worker-category.service.ts:222-225); the prototype lets the Mühasib cycle it too (K4).
     */
    canSetPayPeriod: ownerWrites,
  };
}

/**
 * The rights on the screen: the header farm's, with every write off under «Bütün bağlar» (owner OQ-2 c, BW7; the land
 * list, field work and Materiallar do the same). A write needs one orchard picked in the header.
 */
export function useFinancePermissions() {
  const rights = financePermissions(useAccess());
  const { isAllFarms } = useSelectedFarm();
  if (!isAllFarms) return rights;
  return {
    canReadSalaries: rights.canReadSalaries,
    seesMoney: rights.seesMoney,
    canWrite: false,
    canSettle: false,
    canDelete: false,
    canPayWages: false,
    canLock: false,
    canLockForward: false,
    canCloseShipment: false,
    canCloseLot: false,
    canEditCapital: false,
    canSetPayPeriod: false,
  };
}
