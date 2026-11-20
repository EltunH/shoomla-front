import type { TFunction } from 'i18next';
import { formatDate, formatMoney } from '@/shared/lib/format';
import type { WorkerCategoryRow } from './types';

/** Weekday numbers of a schedule, 0 = Sunday (Bazar) .. 6, in the form's chip order Monday first (P:16372). */
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0] as const;
export type Weekday = (typeof WEEKDAYS)[number];

/** «Ödəniş tipi» (P:9775; owner Q320 b: no «Ayrı qiymət» in the backend, 3.10-registry.md:28). */
export const workerKindText = (row: WorkerCategoryRow, t: TFunction) =>
  t(`registry.catalog.workers.kind.${row.payType}`);

/** «Kişi» (P:8161-8164): «{n} ₼/gün», «—» without a rate (or masked); the app money format (owner Q308 a). */
export const workerRateText = (row: WorkerCategoryRow, t: TFunction) =>
  row.rate ? t('registry.catalog.workers.perDay', { amount: formatMoney(row.rate) }) : '—';

/** «Qadın» (P:9775): its own rate, else «kişi qiyməti» when the men's rate is set, else «—». */
export const workerFemaleText = (row: WorkerCategoryRow, t: TFunction) =>
  row.rateFemale
    ? t('registry.catalog.workers.perDay', { amount: formatMoney(row.rateFemale) })
    : row.rate
      ? t('registry.catalog.workers.maleRate')
      : '—';

/**
 * «Ödəniş qrafiki» (`_payCatLbl` P:7808-7809): «hər {N} gündən bir · {DD.MM.YYYY}-dən», «həftə: {B.e, C.}» (short day
 * names, 0 = Bazar, sorted), else «ümumi».
 */
export function workerScheduleText(
  { paySchedule: schedule }: Pick<WorkerCategoryRow, 'paySchedule'>,
  t: TFunction,
) {
  if (!schedule) return t('registry.catalog.workers.schedule.general');
  if ('everyDays' in schedule) {
    return t('registry.catalog.workers.schedule.everyN', {
      n: schedule.everyDays,
      date: formatDate(schedule.startOn),
    });
  }
  return t('registry.catalog.workers.schedule.weekdays', {
    days: schedule.weekdays
      .map((day) => t(`registry.catalog.workers.dayShort.${day as Weekday}`))
      .join(', '),
  });
}
