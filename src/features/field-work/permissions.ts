import type { Role } from '@/features/auth';

// UX only, mirrors backend RBAC for field work (3.06 S6:50-62, PLAN-field-work F-o, F-12). The backend enforces it.
const PLANNERS: readonly Role[] = ['OWNER', 'MANAGER', 'OPERATOR'];
const MANAGERS: readonly Role[] = ['OWNER', 'MANAGER'];
// Baxış and Aqronom read the attendance tab too (owner FW-19, AN-186; backend PF F-11 / F-w do not list them).
const REPORT_READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER', 'AGRONOMIST'];
const DAY_READERS: readonly Role[] = [...REPORT_READERS, 'OPERATOR'];

export function fieldWorkPermissions(role: Role) {
  return {
    /** Morning plan and evening «Tamamla»: Operator completes any pending line of its farm (D26⑤). */
    canPlan: PLANNERS.includes(role),
    canComplete: PLANNERS.includes(role),
    /** Cancel of a pending line: S M O (owner answer FW-19, prototype `_cwCur` P:11049; backend AN-185). */
    canCancel: PLANNERS.includes(role),
    /** Water fact written or corrected from the detail: Sahib and Menecer (owner Q30 b; prototype S M O, P:8588 + P:15315). */
    canWriteWater: MANAGERS.includes(role),
    /** PHI harvest lot «Partiya həll edildi» / «Geri al»: Sahib and Menecer (owner Q37 b; prototype Sahib, P:15306). */
    canResolvePhi: MANAGERS.includes(role),
    /** Wage step (Verildi / Veriləcək, persons, capex) and rate override; Operator's wage is always PAYABLE (R-21). */
    canSetWage: MANAGERS.includes(role),
    /** Rates and wage figures: hidden from roles without finance read (PF F-12). */
    seesMoney: role !== 'OPERATOR' && role !== 'AGRONOMIST',
    /** Monthly attendance sheet: S Mü M (PF F-11) and Baxış, Aqronom (owner FW-19, AN-186). */
    canReadAttendanceReport: REPORT_READERS.includes(role),
    /** Daily attendance record: written by S M O (briqadir), read by S Mü M O (PF F-w) and Baxış, Aqronom (FW-19). */
    canReadAttendance: DAY_READERS.includes(role),
    canWriteAttendance: PLANNERS.includes(role),
    /** PENDING -> CONFIRMED: Sahib only (PF F-u). */
    canApproveAttendance: role === 'OWNER',
  };
}
