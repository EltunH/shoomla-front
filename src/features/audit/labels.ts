import type { TFunction } from 'i18next';
import type { AuditEntry } from './schemas';

// The words of the backend codes (map `wiki/prototype/Audit Logic.md` §5, §9, §11). The backend sends codes only
// (`audit.constant.ts:7-37`, the `*_OPERATION` constants, listed by `scripts/parity/lg/lg2-dump-be-operations.cjs`):
// the app names the module and the action, as the prototype's «Modul» and «Əməliyyat» cells do (P:2879-2880).

/** A module code (or a refusal row's permission subject) → its i18n key; the nav modules use the menu's own words. */
const MODULE_KEYS = {
  dashboard: 'shell.nav.dashboard',
  land: 'shell.nav.orchards',
  // Q683 a: the lease lives on the kvartal card.
  tenure: 'shell.nav.orchards',
  plantings: 'shell.nav.plantings',
  'field-work': 'shell.nav.fieldWork',
  materials: 'shell.nav.materials',
  // One code for every finance record: the prototype's kind (Gəlir, Məsrəf, …) needs the backend (LG2-17, AN-349).
  finance: 'shell.nav.finance',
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

/** «Bağlar & Torpaq»; `registry:units` by its part before «:»; a code with no word as sent (Q683 a). */
export function moduleLabel(code: string, t: TFunction) {
  const key = moduleKeys[code] ?? moduleKeys[code.split(':')[0] ?? code];
  return key ? t(key) : code;
}

/**
 * The words of `audit.operations`: whole auth codes (P:16721-16735), then the action by a code's last part
 * (`parcel_created` → «yaradıldı»); the module cell names the object, as the prototype's «Bağlar & Torpaq · yaradıldı».
 */
const OPERATION_KEYS = [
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
const isOperationKey = (value: string): value is OperationKey =>
  (OPERATION_KEYS as readonly string[]).includes(value);

export type OperationTone = 'red' | 'green' | 'grey';

/**
 * The «Əməliyyat» badge: its word and colour (P:10181: «ləğv edildi» / «silindi» red, «təsdiqləndi» green, else grey).
 * A refusal `forbidden_*` is «rədd edildi» (P:7585); a code the app has no word for is shown as sent, grey (B2-7).
 */
export function operationBadge(code: string, t: TFunction): { label: string; tone: OperationTone } {
  if (code.startsWith('forbidden_')) return { label: t('audit.operations.refused'), tone: 'grey' };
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
