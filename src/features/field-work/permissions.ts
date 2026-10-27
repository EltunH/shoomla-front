import type { Role } from '@/features/auth';

// UX only, mirrors backend RBAC for field work (3.06 S6:50-62, PLAN-field-work F-o, F-12). The backend enforces it.
const PLANNERS: readonly Role[] = ['OWNER', 'MANAGER', 'OPERATOR'];
const MANAGERS: readonly Role[] = ['OWNER', 'MANAGER'];

export function fieldWorkPermissions(role: Role) {
  return {
    /** Morning plan and evening «Tamamla»: Operator completes any pending line of its farm (D26⑤). */
    canPlan: PLANNERS.includes(role),
    canComplete: PLANNERS.includes(role),
    /** Cancel of a pending line: Sahib and Menecer only. */
    canCancel: MANAGERS.includes(role),
    /** Wage step (Verildi / Veriləcək, persons, capex) and rate override; Operator's wage is always PAYABLE (R-21). */
    canSetWage: MANAGERS.includes(role),
    /** Rates and wage figures: hidden from roles without finance read (PF F-12). */
    seesMoney: role !== 'OPERATOR' && role !== 'AGRONOMIST',
  };
}
