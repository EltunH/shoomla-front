import type { Role } from '@/features/auth';

// UX only, mirrors backend RBAC for finance (FINANCE_SPEC 1.3; FINANCE_BACKEND 2). The backend enforces it. Menecer
// sees the module (owner Q3) but writes only wage and employee payments; Baxış reads; Aqronom and Operator have none.
export function financePermissions(role: Role) {
  return {
    /** Events, sales, cash operations, payments, salaries, voids: `NavModule.FINANCE` CREATE / VOID (S · Mü). */
    canWrite: role === 'OWNER' || role === 'ACCOUNTANT',
    /** `finance:wage-payments`: «Ödə» on wage and employee debts (S · Mü · Me). */
    canPayWages: role === 'OWNER' || role === 'ACCOUNTANT' || role === 'MANAGER',
    /** Season close, period lock, «İlkin sərmayə»: Sahib only. */
    isOwner: role === 'OWNER',
  };
}
