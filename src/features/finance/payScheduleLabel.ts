import type { TFunction } from 'i18next';
import { formatDate } from '@/shared/lib/format';
import type { PaySchedule } from './types';

const dayName = (t: TFunction, day: number) =>
  t(`registry.settings.payDays.${String(day)}` as 'registry.settings.payDays.0');

/**
 * `paySchedLbl` (P:7808-7809, map Kassa :83-84) of a served schedule: «hər {n} gündən bir · {dmy}-dən», «həftə: {days}»,
 * «həftəlik · C.», «2 həftəlik · C.», «aylıq · ay sonu».
 */
export function payScheduleLabel(t: TFunction, schedule: PaySchedule) {
  if ('everyDays' in schedule) {
    return t('finance.balances.payLabel.everyDays', {
      count: schedule.everyDays,
      date: formatDate(schedule.startOn),
    });
  }
  if ('weekdays' in schedule) {
    return t('finance.balances.payLabel.weekdays', {
      days: schedule.weekdays.map((day) => dayName(t, day)).join(', '),
    });
  }
  return t(`finance.balances.payLabel.${schedule.period}`, { day: dayName(t, schedule.weekday) });
}
