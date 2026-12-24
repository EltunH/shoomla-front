import {
  allows,
  allowsToggle,
  isArchived,
  isOwner,
  settling,
  type Access,
  type Role,
} from '@/features/auth';

// UX only, mirrors backend RBAC for field work (3.06 S6:50-62, PLAN-field-work F-o, F-12). The backend enforces it. The
// role lists are the rules at the default levels; the farm's levels and «əlavə icazə» toggles narrow or widen them
// (group RE5, `allows`, `allowsToggle`).
const PLANNERS: readonly Role[] = ['OWNER', 'MANAGER', 'OPERATOR'];
const MANAGERS: readonly Role[] = ['OWNER', 'MANAGER'];
const STAFF_READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'OPERATOR', 'VIEWER'];
// Every role that sees «Sahə işləri» reads the whole attendance tab, day records and month sheet (owner FW-19,
// Q121 a; prototype tab without a role check): AN-186, AN-187. Money stays masked by `seesMoney`.

export function fieldWorkPermissions(access: Access) {
  const plans = allows(access, { module: 'fieldWork', write: true, roles: PLANNERS });
  return {
    /** Morning plan and evening «Tamamla»: Operator completes any pending line of its farm (D26⑤). */
    canPlan: plans,
    canComplete: plans,
    /**
     * Cancel of a pending line: «Planı ləğv edə bilər» (owner Q461 a; FW-19, P:11049; backend AN-185, BR-17); an
     * archived farm's pending work too (owner decision 6a, `POST /work-entries/:id/cancel` takes it).
     */
    canCancel: allowsToggle(settling(access), 'fieldWork.CANCEL_PLAN'),
    /** Water fact written or corrected from the detail: Sahib and Menecer (owner Q30 b; prototype S M O, P:8588 + P:15315). */
    // The backend asks the system role on the farm, not the level (BE work-entry.service.ts:418-421).
    canWriteWater:
      allows(access, { module: 'fieldWork', write: true, roles: MANAGERS }) &&
      access.every((entry) => MANAGERS.some((role) => role === entry.role)),
    /** PHI harvest lot «Partiya həll edildi» / «Geri al»: «PHI-ni bağlaya bilər» (owner Q37 b, BR-16; P:15306). */
    canResolvePhi: allowsToggle(access, 'fieldWork.RESOLVE_PHI'),
    /**
     * The wage step at «Tamamla»: whoever completes and sees money names who ordered the work. The backend ignores the
     * choice of a role that sees none, its wage is owed (work-completion.service.ts:799-806). «Verildi» needs the wage
     * payment right as well (`financePermissions.canPayWages`).
     */
    canSetWage: plans && allowsToggle(access, 'finance.SEE_MONEY'),
    /** The day workers' rate and the piece pay of a plan: «Günlük haqqı dəyişə bilər» (owner Q456 b, Z-13, BR-18). */
    canSetRate: allowsToggle(access, 'fieldWork.SET_DAY_RATE'),
    /**
     * The employees list (`GET /v1/employees`): every role but the Agronomist, who has no catalogue read (BR-14; BE
     * rbac-matrix.ts:266); its screens name people from the names their records hold (BW8c3 C3-3).
     */
    readsStaff: allows(access, { module: 'registry', write: false, roles: STAFF_READERS }),
    /** Rates and wage figures: «Pul məbləğlərini görür» (R-63, P:7871, owner Q488 a). */
    seesMoney: allowsToggle(access, 'finance.SEE_MONEY'),
    /** Daily attendance record: written by S M O (briqadir, PF F-w). */
    canWriteAttendance: plans,
    /** PENDING -> CONFIRMED: Sahib only (PF F-u); not on an archived farm (owner decision 6a). */
    canApproveAttendance: isOwner(access) && !isArchived(access),
  };
}
