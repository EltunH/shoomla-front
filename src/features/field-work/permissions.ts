import { hasRole, type Role } from '@/features/auth';

// UX only, mirrors backend RBAC for field work (3.06 S6:50-62, PLAN-field-work F-o, F-12). The backend enforces it.
const PLANNERS: readonly Role[] = ['OWNER', 'MANAGER', 'OPERATOR'];
const MANAGERS: readonly Role[] = ['OWNER', 'MANAGER'];
// Named lists, not «every role but …»: a role the Sahib created gets nothing until RE5 reads its levels (group RE4).
const STAFF_READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'OPERATOR', 'VIEWER'];
const MONEY_READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
// Every role that sees «Sahə işləri» reads the whole attendance tab, day records and month sheet (owner FW-19,
// Q121 a; prototype tab without a role check): AN-186, AN-187. Money stays masked by `seesMoney`.

export function fieldWorkPermissions(role: string) {
  return {
    /** Morning plan and evening «Tamamla»: Operator completes any pending line of its farm (D26⑤). */
    canPlan: hasRole(PLANNERS, role),
    canComplete: hasRole(PLANNERS, role),
    /** Cancel of a pending line: S M O (owner answer FW-19, prototype `_cwCur` P:11049; backend AN-185). */
    canCancel: hasRole(PLANNERS, role),
    /** Water fact written or corrected from the detail: Sahib and Menecer (owner Q30 b; prototype S M O, P:8588 + P:15315). */
    canWriteWater: hasRole(MANAGERS, role),
    /** PHI harvest lot «Partiya həll edildi» / «Geri al»: Sahib and Menecer (owner Q37 b; prototype Sahib, P:15306). */
    canResolvePhi: hasRole(MANAGERS, role),
    /** Wage step (Verildi / Veriləcək, persons, capex) and rate override; Operator's wage is always PAYABLE (R-21). */
    canSetWage: hasRole(MANAGERS, role),
    /**
     * The employees list (`GET /v1/employees`): every role but the Agronomist, who has no catalogue read (BR-14; BE
     * rbac-matrix.ts:266); its screens name people from the names their records hold (BW8c3 C3-3).
     */
    readsStaff: hasRole(STAFF_READERS, role),
    /** Rates and wage figures: hidden from roles without finance read (PF F-12). */
    seesMoney: hasRole(MONEY_READERS, role),
    /** Daily attendance record: written by S M O (briqadir, PF F-w). */
    canWriteAttendance: hasRole(PLANNERS, role),
    /** PENDING -> CONFIRMED: Sahib only (PF F-u). */
    canApproveAttendance: role === 'OWNER',
  };
}
