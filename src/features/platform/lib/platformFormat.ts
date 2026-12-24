import type { TFunction } from 'i18next';
import { changeLine, moduleLabel, operationBadge } from '@/features/audit';
import { PRODUCT_KEYS, productName } from '@/features/registry';
import { exportCapOf } from '@/shared/lib/exportCap';
import { formatDate, formatMoney, formatNumber, formatUpTo } from '@/shared/lib/format';
import type {
  OrgStatus,
  PlatformAlert,
  PlatformAuditRow,
  PlatformOrgAuditEntry,
  PlatformSessionMode,
} from '../schemas';

/**
 * The backend's crop codes (BR-173): a planting product's system key, `OTHER` for the orchard's own products. The crop
 * filter offers exactly these (SA-7), never a list fitted to the mock.
 */
export const CROP_CODES = [...PRODUCT_KEYS, 'OTHER'] as const;

/** «Sessiyalar»: every `imp_*` journal code (P:1039 `startsWith('imp')`, P:1019; BR-164). */
export const SESSION_ACTIONS = 'imp_start,imp_extend,imp_end,imp_expire,imp_change';

/** A refused export: over the backend's cap (BR-165 422 `details.cap`) the cap is named, else the general failure. */
export function platformExportError(error: unknown, t: TFunction): string {
  const cap = exportCapOf(error);
  return cap !== null
    ? t('platform.common.exportCapped', { cap: formatNumber(cap) })
    : t('platform.customers.exportFailed');
}

/**
 * The backend's average ₼/kq × 10⁴ with two decimals, e.g. 21876 -> «2,19 ₼/kq» (the prototype's `avg` = `fmt(x, 2)`,
 * P:846; SI-4). Platform screens only: the finance `formatPerKg` keeps its four decimals. `unit: false` for a table
 * whose header names the unit (P:146 «₼ / kq»; AGV G-9).
 */
export function formatPlatformPerKg(
  valueE4: number,
  { unit = true }: { unit?: boolean } = {},
): string {
  const rate = Math.round(valueE4 / 100) / 100;
  const text = formatNumber(rate);
  const value = Number.isInteger(rate) ? `${text},00` : text;
  if (!unit) return value;
  return `${value} ₼/kq`;
}

/** Tons (up to two decimals) without the unit, for a table whose header names it (P:146 «Yığım, t»; AGV G-9). */
export function formatBareTons(gram: number): string {
  return formatUpTo(gram / 1_000_000, 2);
}

/** Whole manat without the sign, for a table whose header names it (P:146 «Satış, ₼»; AGV G-9). */
export function formatBareManat(qepik: number): string {
  return formatNumber(Math.round(qepik / 100));
}

/** A system product by its word, `OTHER` as «Digər», any other code by the backend's name (BR-181), else as sent. */
export function cropLabel(
  code: string,
  t: TFunction,
  names: Readonly<Record<string, string>> = {},
): string {
  if (code === 'OTHER') return t('platform.crops.OTHER');
  return productName({ systemKey: code, name: names[code] ?? code }, t);
}

export function sessionModeLabel(mode: PlatformSessionMode, t: TFunction): string {
  return mode === 'A' ? t('platform.session.modeA') : t('platform.session.modeB');
}

/** «mm:ss» left until `expiresAt` (the prototype's countdown, P:551-559). */
export function formatCountdown(expiresAt: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.parse(expiresAt) - nowMs) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// B-24 (Q733): an old row's `plan` / `startsOn` / `expiresOn` parts have no word any more and are left out.
const DIFF_FIELDS = ['farmLimit', 'name', 'phone', 'region'] as const;

/** A `diff` value as text: the backend sends strings and numbers there. */
const text = (value: unknown): string =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : JSON.stringify(value);

function diffValue(field: string, value: unknown, t: TFunction): string {
  if (value === null || value === undefined || value === '') return '—';
  if (field === 'status') return orgStatusLabel(value as OrgStatus, t);
  if (field === 'trialUntil' || field === 'paidUntil') return formatDate(text(value));
  return text(value);
}

const diffNew = (row: PlatformAuditRow, field: string) =>
  row.diff.find((d) => d.field === field)?.new;

/** «field: old → new» of one diff part (C-12 «ödənilib», C-13 «sınaq»), none when the row lacks it. */
function datePart(row: PlatformAuditRow, field: 'paidUntil' | 'trialUntil', t: TFunction) {
  const change = row.diff.find((d) => d.field === field);
  return change
    ? t(`platform.audit.detail.${field}`, {
        from: diffValue(field, change.old, t),
        to: diffValue(field, change.new, t),
      })
    : null;
}

/**
 * A payment row (C-12, Q748 a; BR-170 «Journal»): «Ödəniş 250,50 ₼ · ödənilib: old → new · qəbz: …», a void «Ödəniş
 * ləğv edildi …». Told apart by the row's `operation` («Backend points» 2), never guessed from the diff.
 */
function paymentDetail(row: PlatformAuditRow, voided: boolean, t: TFunction): string {
  const amount = diffNew(row, 'amount');
  const reference = diffNew(row, 'reference');
  return [
    t(voided ? 'platform.audit.detail.paymentVoided' : 'platform.audit.detail.payment', {
      amount: typeof amount === 'number' ? formatMoney(amount) : '—',
    }),
    datePart(row, 'paidUntil', t),
    reference ? t('platform.audit.detail.reference', { reference: text(reference) }) : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** BR-162: the row was written by the customer-panel extend / end route (`via: CUSTOMER_PANEL`). */
const fromCustomerPanel = (row: PlatformAuditRow) => diffNew(row, 'via') === 'CUSTOMER_PANEL';

/**
 * The journal row's «Detal» (P:423, P:940; BR-165 «formatted from diff / operation / sourceModule»), in the prototype's
 * words (P:757-798, P:1102). Session minutes come from the backend's `diff` (BR-184), never from the app's clock.
 */
export function formatPlatformAuditDetail(row: PlatformAuditRow, t: TFunction): string {
  switch (row.action) {
    case 'imp_start':
      return row.mode === 'B'
        ? t('platform.audit.detail.impStartB')
        : row.mode === 'A'
          ? t('platform.audit.detail.impStartA')
          : '';
    case 'imp_extend': {
      const added = diffNew(row, 'extendedMinutes');
      const total = diffNew(row, 'totalMinutes');
      if (added === undefined || total === undefined) return '';
      const extend = t('platform.audit.detail.extend', { added, total });
      // BR-162: an extension from the customer panel says so (FMS P:7567).
      return fromCustomerPanel(row)
        ? `${extend}${t('platform.audit.detail.viaCustomerPanel')}`
        : extend;
    }
    case 'imp_end':
    case 'imp_expire': {
      const minutes = diffNew(row, 'durationMinutes');
      if (minutes === undefined) return '';
      const key =
        row.action === 'imp_expire'
          ? 'expired'
          : fromCustomerPanel(row)
            ? 'endedFromCustomerPanel' // FMS P:7570
            : 'minutes';
      return t(`platform.audit.detail.${key}`, { count: Number(minutes) });
    }
    case 'imp_change':
      return [
        row.sourceModule ? moduleLabel(row.sourceModule, t) : null,
        row.operation ? operationBadge(row.operation, t).label : null,
        row.docNo,
        // A refusal is journalled under the operation it refused; a `forbidden_*` one already says so.
        row.errorCode !== null && !row.operation?.startsWith('forbidden_')
          ? t('audit.operations.refused')
          : null,
        row.rule,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'export': {
      const kind = diffNew(row, 'kind');
      const count = diffNew(row, 'rowCount');
      return kind === undefined || count === undefined
        ? ''
        : t('platform.audit.detail.rows', {
            kind: t(`platform.audit.detail.kind.${text(kind)}`, { defaultValue: text(kind) }),
            count: Number(count),
          });
    }
    case 'note': {
      const note = diffNew(row, 'text');
      return note === undefined ? '' : text(note);
    }
    case 'status': {
      // C-13 (BR-168): the trial date after the status; a trial extension has the date alone.
      const change = row.diff.find((d) => d.field === 'status');
      return [
        change
          ? `${diffValue('status', change.old, t)} → ${diffValue('status', change.new, t)}`
          : null,
        datePart(row, 'trialUntil', t),
      ]
        .filter(Boolean)
        .join(' · ');
    }
    default:
      if (row.action === 'lic' && row.operation === 'organization_payment_recorded') {
        return paymentDetail(row, false, t);
      }
      if (row.action === 'lic' && row.operation === 'organization_payment_voided') {
        return paymentDetail(row, true, t);
      }
      // The farm limit and any other row by their diff.
      return row.diff
        .filter((d) => (DIFF_FIELDS as readonly string[]).includes(d.field))
        .map((d) =>
          d.old === null && row.action === 'org_create'
            ? diffValue(d.field, d.new, t)
            : t('platform.audit.detail.change', {
                field: t(`platform.audit.detail.fields.${d.field as (typeof DIFF_FIELDS)[number]}`),
                from: diffValue(d.field, d.old, t),
                to: diffValue(d.field, d.new, t),
              }),
        )
        .join(' · ');
  }
}

/** «detail · səbəb: …» in one cell, as P:423-424. */
export function formatPlatformAuditDetailWithReason(row: PlatformAuditRow, t: TFunction): string {
  const detail = formatPlatformAuditDetail(row, t);
  const reason = row.reason ? t('platform.audit.detail.reasonSuffix', { reason: row.reason }) : '';
  const text = `${detail}${reason}`.replace(/^ · /, '');
  return text || '—';
}

export function orgStatusLabel(status: OrgStatus, t: TFunction): string {
  return t(`platform.status.${status}`);
}

export function orgStatusTone(status: OrgStatus): 'success' | 'info' | 'danger' {
  if (status === 'ACTIVE') return 'success';
  if (status === 'TRIAL') return 'info';
  return 'danger';
}

/** İcmal alert row head «Hesab dondurulub — Zaqatala …» (SA P:105, P:719-730; SA-14). */
export function formatPlatformAlertTitle(alert: PlatformAlert, customer: string, t: TFunction) {
  return t('platform.alerts.row', { title: t(`platform.alerts.title.${alert.kind}`), customer });
}

/** İcmal alert row sub line: the reason, the days and date, or the limit (SA P:721-728; SA-14). */
export function formatPlatformAlertSub(alert: PlatformAlert, t: TFunction): string {
  if (alert.kind === 'SUSPENDED') return alert.reason ?? t('platform.alerts.sub.SUSPENDED');
  return t(`platform.alerts.sub.${alert.kind}`, {
    days: alert.days ?? 0,
    date: alert.date ? formatDate(alert.date) : '—',
    active: alert.activeFarms ?? 0,
    limit: alert.farmLimit ?? 0,
  });
}

/**
 * A customer-journal row's «module · action» (P:284) in words; the support entry the backend writes on a mode-A start
 * (`platform_session_started`, DOC3 BR-167) by the platform's own word, any other code by the audit labels.
 */
export function formatOrgAuditAction(row: PlatformOrgAuditEntry, t: TFunction): string {
  const action = t(`platform.profile.activity.ops.${row.operation}`, {
    defaultValue: operationBadge(row.operation, t).label,
  });
  return `${moduleLabel(row.sourceModule, t)} · ${action}`;
}

/** Who wrote a customer-journal row: the user, «Sistem», or the vendor with the administrator's name. */
export function formatOrgAuditActor(row: PlatformOrgAuditEntry, t: TFunction): string {
  if (row.actorKind === 'SYSTEM') return t('audit.actor.system');
  if (row.actorKind === 'USER') return row.actorName ?? '—';
  const vendor = t('audit.actor.platform');
  return row.platformAdminName ? `${vendor} (${row.platformAdminName})` : vendor;
}

/** A customer-journal row's change (P:284 `e.diff`) as the tenant audit writes it, with the reason last. */
export function formatOrgAuditChange(
  row: PlatformOrgAuditEntry,
  t: TFunction,
  farms: readonly { id: string; name: string }[],
): string {
  return changeLine(
    {
      id: row.id,
      occurredAt: row.occurredAt,
      actorKind: row.actorKind,
      actorId: null,
      actorName: row.actorName,
      actorRole: null,
      farmId: null,
      sourceModule: row.sourceModule,
      sourceEntityId: null,
      operation: row.operation,
      diff: row.diff,
      reason: row.reason,
      docNo: null,
      errorCode: null,
      rule: null,
      names: {},
      namesApproximate: false,
    },
    t,
    farms,
  );
}

/** The journal action pill tone (P:936): sessions blue, licence / status amber, admin green, else grey. */
export function auditActionTone(action: string): 'info' | 'pending' | 'success' | 'neutral' {
  if (action.startsWith('imp')) return 'info';
  if (action === 'lic' || action === 'status') return 'pending';
  if (action.startsWith('admin')) return 'success';
  return 'neutral';
}
