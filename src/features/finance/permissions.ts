import { hasRole, useCurrentUser, type Role } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';

// UX only, mirrors backend RBAC for finance (FINANCE_SPEC 1.4; S8:52-68, S9:40-57, S16:165). The backend enforces it.
// Readers (Sahib, Menecer, Mühasib, Baxış) all see money; Aqronom and Operator do not see the module.
const WRITERS: readonly Role[] = ['OWNER', 'ACCOUNTANT'];

export function financePermissions(role: string) {
  return {
    /** Events, sales, cash operations, payments, voids, salaries: Sahib and Mühasib. */
    canWrite: hasRole(WRITERS, role),
    /** Menecer pays wage and employee debts only (`finance:wage-payments`, AC-7, owner Q3). */
    canPayWages: hasRole(WRITERS, role) || role === 'MANAGER',
    /** Period lock: Sahib only (S16:166). */
    canLock: role === 'OWNER',
    /** Close / reopen a load (Göndərmə): Sahib only, like the lots (R-42, P:16019). */
    canCloseShipment: role === 'OWNER',
    /** Close / reopen a storage lot (R-42, P:12242). */
    canCloseLot: role === 'OWNER',
    /** «İlkin sərmayə»: Sahib only (N2, P:10807). */
    canEditCapital: role === 'OWNER',
  };
}

/**
 * The rights on the screen: the role's, with every write off under «Bütün bağlar» (owner OQ-2 c, BW7; the land list,
 * field work and Materiallar do the same). A write needs one orchard picked in the header.
 */
export function useFinancePermissions() {
  const rights = financePermissions(useCurrentUser().role);
  const { isAllFarms } = useSelectedFarm();
  if (!isAllFarms) return rights;
  return {
    canWrite: false,
    canPayWages: false,
    canLock: false,
    canCloseShipment: false,
    canCloseLot: false,
    canEditCapital: false,
  };
}
