import { allows, allowsToggle, isOwner, type Access, type Role } from '@/features/auth';
import { useAccess, useSelectedFarm } from '@/features/farm-scope';

// UX only, mirrors backend RBAC for finance (FINANCE_SPEC 1.4; S8:52-68, S9:40-57, S16:165). The backend enforces it.
// The role lists are the rules at the default levels; the farm's levels and toggles narrow or widen them (group RE5).
const WRITERS: readonly Role[] = ['OWNER', 'ACCOUNTANT'];
const WAGE_PAYERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER'];

export function financePermissions(access: Access) {
  const owner = isOwner(access);
  return {
    /** Events, sales, cash operations, payments, voids, salaries: Sahib and Mühasib. */
    canWrite: allows(access, { module: 'finance', write: true, roles: WRITERS }),
    /** Menecer pays wage and employee debts only (`finance:wage-payments`, AC-7, owner Q3). */
    canPayWages: allows(access, { module: 'finance', write: true, roles: WAGE_PAYERS }),
    /** Period lock and its reopening: Sahib only (S16:166). */
    canLock: owner,
    /** «Dövrü bağlaya bilər»: the lock moved forward only, by the role on the farm (owner Q489 a; BR-10). */
    canLockForward: allowsToggle(access, 'finance.LOCK_PERIOD'),
    /** Close / reopen a load (Göndərmə): Sahib only, like the lots (R-42, P:16019). */
    canCloseShipment: owner,
    /** Close / reopen a storage lot (R-42, P:12242). */
    canCloseLot: owner,
    /** «İlkin sərmayə»: Sahib only (N2, P:10807). */
    canEditCapital: owner,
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
    canWrite: false,
    canPayWages: false,
    canLock: false,
    canLockForward: false,
    canCloseShipment: false,
    canCloseLot: false,
    canEditCapital: false,
  };
}
