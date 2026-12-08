import type { TFunction } from 'i18next';
import { formatDate } from '@/shared/lib/format';
import type { LicencePlan, OrgStatus, PlatformAlert } from '../schemas';

const KNOWN_CROPS = [
  'APPLE',
  'CHERRY',
  'PEACH',
  'HAZELNUT',
  'POMEGRANATE',
  'PERSIMMON',
  'WALNUT',
  'OTHER',
] as const;

type KnownCrop = (typeof KNOWN_CROPS)[number];

const KNOWN_CROP_SET = new Set<string>(KNOWN_CROPS);

export function cropLabel(code: string, t: TFunction): string {
  if (KNOWN_CROP_SET.has(code)) return t(`platform.crops.${code as KnownCrop}`);
  return code;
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
