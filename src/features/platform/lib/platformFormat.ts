import type { TFunction } from 'i18next';
import { moduleLabel, operationBadge } from '@/features/audit';
import { PRODUCT_KEYS, productName } from '@/features/registry';
import { formatDate } from '@/shared/lib/format';
import type {
  LicencePlan,
  OrgStatus,
  PlatformAlert,
  PlatformAuditRow,
  PlatformSessionMode,
} from '../schemas';

/**
 * The backend's crop codes (BR-173): a planting product's system key, `OTHER` for the orchard's own products. The crop
 * filter offers exactly these (SA-7), never a list fitted to the mock.
 */
export const CROP_CODES = [...PRODUCT_KEYS, 'OTHER'] as const;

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

const DIFF_FIELDS = [
  'plan',
  'farmLimit',
  'startsOn',
  'expiresOn',
  'name',
  'phone',
  'region',
] as const;

/** A `diff` value as text: the backend sends strings and numbers there. */
const text = (value: unknown): string =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : JSON.stringify(value);

function diffValue(field: string, value: unknown, t: TFunction): string {
  if (value === null || value === undefined || value === '') return '—';
  if (field === 'plan') return licencePlanLabel(value as LicencePlan, t);
  if (field === 'status') return orgStatusLabel(value as OrgStatus, t);
  if (field === 'startsOn' || field === 'expiresOn') return formatDate(text(value));
  return text(value);
}

const diffNew = (row: PlatformAuditRow, field: string) =>
  row.diff.find((d) => d.field === field)?.new;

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
      return added === undefined || total === undefined
        ? ''
        : t('platform.audit.detail.extend', { added, total });
    }
    case 'imp_end': {
      const minutes = diffNew(row, 'durationMinutes');
      return minutes === undefined
        ? ''
        : t('platform.audit.detail.minutes', { count: Number(minutes) });
    }
    case 'imp_change':
      return [
        row.sourceModule ? moduleLabel(row.sourceModule, t) : null,
        row.operation ? operationBadge(row.operation, t).label : null,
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
      const change = row.diff.find((d) => d.field === 'status');
      return change
        ? `${diffValue('status', change.old, t)} → ${diffValue('status', change.new, t)}`
        : '';
    }
    default:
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

export function licencePlanLabel(plan: LicencePlan | null, t: TFunction): string {
  if (!plan) return '—';
  return t(`platform.plan.${plan}`);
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

export function formatPlatformAlertText(alert: PlatformAlert, t: TFunction): string {
  const dateStr = alert.date ? formatDate(alert.date) : '—';
  switch (alert.kind) {
    case 'SUSPENDED':
      return alert.reason
        ? t('platform.alerts.SUSPENDED_reason', { reason: alert.reason })
        : t('platform.alerts.SUSPENDED');
    case 'LICENCE_EXPIRED':
      return t('platform.alerts.LICENCE_EXPIRED', { days: alert.days ?? 0, date: dateStr });
    case 'LICENCE_EXPIRING':
      return t('platform.alerts.LICENCE_EXPIRING', { days: alert.days ?? 0, date: dateStr });
    case 'TRIAL_EXPIRED':
      return t('platform.alerts.TRIAL_EXPIRED', { days: alert.days ?? 0, date: dateStr });
    case 'TRIAL_EXPIRING':
      return t('platform.alerts.TRIAL_EXPIRING', { days: alert.days ?? 0, date: dateStr });
    case 'INACTIVE':
      return t('platform.alerts.INACTIVE', { days: alert.days ?? 0 });
    case 'FARM_LIMIT_REACHED':
      return t('platform.alerts.FARM_LIMIT_REACHED', {
        active: alert.activeFarms ?? 0,
        limit: alert.farmLimit ?? 0,
      });
  }
}
