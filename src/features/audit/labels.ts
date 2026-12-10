import type { TFunction } from 'i18next';
import type { AuditEntry } from './schemas';

// The words of the backend codes (map `wiki/prototype/Audit Logic.md` §5, §9, §11). The backend sends codes only
// (`audit.constant.ts:7-37`, the `*_OPERATION` constants, listed by `scripts/parity/lg/lg2-dump-be-operations.cjs`):
// the app names the module and the action, as the prototype's «Modul» and «Əməliyyat» cells do (P:2879-2880).

/** A module code (or a refusal row's permission subject) → its i18n key; the nav modules use the menu's own words. */
const MODULE_KEYS = {
  dashboard: 'shell.nav.dashboard',
  land: 'shell.nav.orchards',
  // Owner Q716 b: the lease changes have their own word, the orchard screen's «Mülkiyyət / İcarə».
  tenure: 'audit.modules.tenure',
  plantings: 'shell.nav.plantings',
  'field-work': 'shell.nav.fieldWork',
  materials: 'shell.nav.materials',
  // A finance record by its kind once the backend names it (BR-121 proposal, P:16317, P:12227, P:13871); a bare
  // `finance` or a kind the app does not know reads «Maliyyə» (LG2-17, AN-349, LGF2-1).
  finance: 'shell.nav.finance',
  'finance:income': 'audit.modules.financeIncome',
  'finance:expense': 'audit.modules.financeExpense',
  'finance:capex': 'audit.modules.financeCapex',
  'finance:cash': 'audit.modules.financeCash',
  'finance:cost': 'audit.modules.financeCost',
  'finance:damage': 'audit.modules.financeDamage',
  agronomy: 'shell.nav.agronomy',
  irrigation: 'shell.nav.irrigation',
  machinery: 'shell.nav.machinery',
  fuel: 'audit.modules.fuel',
  registry: 'shell.nav.registry',
  'registry:users': 'audit.modules.users',
  alerts: 'shell.nav.alerts',
  audit: 'shell.nav.audit',
  auth: 'audit.modules.auth',
  report: 'audit.modules.report',
  settings: 'audit.modules.settings',
  // Q683 a: the vendor's acts in the organisation (P:7560 «Shoomla dəstək»).
  platform: 'audit.modules.platform',
} as const;

const moduleKeys: Partial<Record<string, (typeof MODULE_KEYS)[keyof typeof MODULE_KEYS]>> =
  MODULE_KEYS;

/** Every module code the app has a word for, with its i18n key (the search looks the words up, LGF1). */
export const moduleWords = Object.entries(MODULE_KEYS);

/**
 * The module codes business rows store (`audit.constant.ts:7-37`), in the menu's order: the «Modul» filter offers one
 * choice per word and sends every code of it (owner Q677 b, OA1).
 */
export const AUDIT_SOURCES = [
  'land',
  'tenure',
  'plantings',
  'field-work',
  'materials',
  'finance',
  'agronomy',
  'irrigation',
  'machinery',
  'fuel',
  'registry:employees',
  'registry:fin-categories',
  'registry:lakes',
  'registry:loss-reasons',
  'registry:materials',
  'registry:parties',
  'registry:products',
  'registry:task-types',
  'registry:units',
  'registry:varieties',
  'registry:worker-categories',
  'registry:users',
  'auth',
  'report',
  'settings:farm',
  'platform',
] as const;

/** «Bağlar & Torpaq»; `registry:units` by its part before «:»; a code with no word as sent (Q683 a). */
export function moduleLabel(code: string, t: TFunction) {
  const key = moduleKeys[code] ?? moduleKeys[code.split(':')[0] ?? code];
  return key ? t(key) : code;
}

/**
 * The words of `audit.operations`: whole auth codes (P:16721-16735), then the action by a code's last part
 * (`parcel_created` → «yaradıldı»); the module cell names the object, as the prototype's «Bağlar & Torpaq · yaradıldı».
 */
export const OPERATION_KEYS = [
  'login',
  'logout',
  'password_reset',
  'refresh_reuse_detected',
  'created',
  'planned',
  'updated',
  'deleted',
  'recorded',
  'changed',
  'voided',
  'cancelled',
  'set',
  'imported',
  'reopened',
  'exported',
  'archived',
  'restored',
  'unlocked',
  'locked',
  'closed',
  'opened',
  'done',
  'completed',
  'approved',
  'counted',
  'ended',
  'filled',
  'serviced',
  'renumbered',
  'delegated',
  'undelegated',
  'seen',
  'carved',
  'reissued',
  'resent',
  'booked',
  'cleared',
  'marked',
  'flagged',
  'resolved',
  'issued',
  'returned',
  'transfer',
  'moved',
  'merged',
  'level',
  'activated',
  'deactivated',
  'requested',
] as const;

type OperationKey = (typeof OPERATION_KEYS)[number];

/**
 * The action words that name exactly one backend code today, with that code (backend `*_OPERATION` constants, e.g.
 * `machinery.constant.ts:10-16`, `users.constant.ts:48-67`; `docs/inventory/drafts/ob-audit-operations-research.md` §3).
 * The real backend filters by one exact code (`audit.repo.ts:61-62`): owner Q718 b offers only these words there until
 * it takes a word (BR-156); a word of many codes is not offered.
 */
const ONE_BACKEND_CODE: Partial<Record<OperationKey, string>> = {
  login: 'login',
  logout: 'logout',
  password_reset: 'password_reset',
  refresh_reuse_detected: 'refresh_reuse_detected',
  restored: 'lake_restored',
  locked: 'period_locked',
  opened: 'season_opened',
  approved: 'attendance_day_approved',
  counted: 'cash_counted',
  ended: 'irrigation_plan_ended',
  filled: 'loss_filled',
  serviced: 'machine_serviced',
  renumbered: 'parcel_renumbered',
  delegated: 'period_lock_delegated',
  undelegated: 'period_lock_undelegated',
  seen: 'period_lock_notice_seen',
  carved: 'planting_carved',
  booked: 'salary_booked',
  cleared: 'season_harvest_done_cleared',
  resolved: 'work_entry_phi_resolved',
  issued: 'seedlings_issued',
  returned: 'seedlings_returned',
  transfer: 'tara_type_created_by_transfer',
  moved: 'trees_moved',
  merged: 'unit_merged',
  level: 'unit_org_level',
  activated: 'user_activated',
  deactivated: 'user_deactivated',
  requested: 'user_reset_requested',
  done: 'agro_task_done',
  completed: 'work_entry_completed',
  marked: 'season_harvest_done_marked',
  flagged: 'work_entry_phi_flagged',
};

/** The one backend code of a choice's words, or `null` when they name none or many (Q718 b). */
export function backendOperation(words: readonly string[]) {
  const [word] = words;
  return words.length === 1 && word !== undefined && isOperationKey(word)
    ? (ONE_BACKEND_CODE[word] ?? null)
    : null;
}
const isOperationKey = (value: string): value is OperationKey =>
  (OPERATION_KEYS as readonly string[]).includes(value);

export type OperationTone = 'red' | 'green' | 'grey';

/**
 * The «Əməliyyat» badge: its word and colour (P:10181: «ləğv edildi» / «silindi» red, «təsdiqləndi» green, else grey).
 * A refusal `forbidden_*` is «rədd edildi» (P:7585); a code the app has no word for is shown as sent, grey (B2-7).
 */
export function operationBadge(code: string, t: TFunction): { label: string; tone: OperationTone } {
  if (code.startsWith('forbidden_')) return { label: t('audit.operations.refused'), tone: 'grey' };
  // The audited support entry (DOC3 BR-167, FMS P:8390 «dəstək girişi»): a word, not a filter choice.
  if (code === 'platform_session_started') {
    return { label: t('audit.operations.supportEntry'), tone: 'grey' };
  }
  const verb = code.split('_').at(-1) ?? code;
  const key = isOperationKey(code) ? code : isOperationKey(verb) ? verb : null;
  if (key === null) return { label: code, tone: 'grey' };
  const tone =
    verb === 'voided' || verb === 'cancelled' || verb === 'deleted'
      ? 'red'
      : verb === 'approved'
        ? 'green'
        : 'grey';
  return { label: t(`audit.operations.${key}`), tone };
}

/** USER the account's name (none: «—»); SYSTEM «Sistem» (P:7863); PLATFORM «Shoomla dəstək» (P:7560). */
export function actorLabel(row: AuditEntry, t: TFunction) {
  if (row.actorKind === 'SYSTEM') return t('audit.actor.system');
  if (row.actorKind === 'PLATFORM') return t('audit.actor.platform');
  return row.actorName ?? '—';
}

/**
 * «Elçin Şəfa» → «EŞ», «resadd@agroshefa.az» → «r»: the first letter of the first two words, case kept (P:10182; the
 * second copy of the rule in `UsersView.tsx`, extract on a third).
 */
export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('');
