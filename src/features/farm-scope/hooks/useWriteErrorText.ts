import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { errorMessageKey, periodLockOf } from '@/shared/api';
import { formatDate } from '@/shared/lib/format';

/**
 * Toast text of a failed dated write: a 423 R-52 names the farm and its lock date like the prototype's `lockToast`
 * (P:7649, S16:176), the one mapper of every form that writes on a day (FINANCE_SPEC 17n); any other error keeps the
 * shared message.
 */
export function useWriteErrorText() {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  return (error: unknown) => {
    const lock = periodLockOf(error);
    const farm = farms.find((item) => item.id === lock?.farmId)?.name;
    return lock && farm
      ? t('common.errors.periodLocked', { farm, date: formatDate(lock.lockDate) })
      : t(errorMessageKey(error));
  };
}
