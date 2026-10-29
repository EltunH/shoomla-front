import { Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '@/shared/lib/format';
import { Button, ComingSoon } from '@/shared/ui';
import type { FinanceSummary } from '../types';

type ExpenseCardsProps = {
  summary: FinanceSummary;
  year: string | null;
  onYear: (year: string | null) => void;
  canWrite: boolean;
};

/** Value used by the year select for «Bütün illər» (`xsYear 'all'`, P:10800). */
const ALL_YEARS = 'all';

/**
 * «Ümumi məsrəf» with its year select (P:1709-1714) and the «Aylıq maaşlar» card (P:1715-1722). Every figure is the
 * backend's (AN-95); the salary calculation itself is phase 17k.
 */
export function ExpenseCards({ summary, year, onYear, canWrite }: ExpenseCardsProps) {
  const { t } = useTranslation();
  const { salary } = summary;
  const hasStaff = salary.staffCount > 0;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-[14px] rounded-card-sm border border-l-4 border-border border-l-caution bg-surface px-[18px] py-4">
        <div className="min-w-0">
          <div className="text-compact font-medium text-muted">{t('finance.expenses.total')}</div>
          <div className="mt-[6px] text-[22px] font-bold text-caution tnum">
            {formatMoney(summary.yearTotal)}
          </div>
          <div className="mt-[3px] text-badge text-muted tnum">
            {t('finance.expenses.totalSub', {
              period: year
                ? t('finance.expenses.yearPeriod', { year })
                : t('finance.expenses.allYearsPeriod'),
            })}
          </div>
        </div>
        <select
          aria-label={t('finance.expenses.year')}
          title={t('finance.expenses.year')}
          value={year ?? ALL_YEARS}
          onChange={(event) => onYear(event.target.value === ALL_YEARS ? null : event.target.value)}
          className="min-h-11 rounded-control border border-border bg-surface px-3 text-input font-semibold text-ink"
        >
          {/* A year from the URL the backend has no records for stays selectable, so select and card agree. */}
          {(year && !summary.years.includes(year) ? [year, ...summary.years] : summary.years).map(
            (item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ),
          )}
          <option value={ALL_YEARS}>{t('finance.expenses.allYears')}</option>
        </select>
      </div>

      <div className="rounded-card border border-border bg-surface px-[18px] py-[15px]">
        <div className="flex flex-wrap items-center gap-[10px]">
          <Users aria-hidden className="size-4 flex-none text-brand-600" />
          <div className="min-w-[220px] flex-1">
            <div className="text-input font-semibold text-ink">{t('finance.salary.title')}</div>
            <div className="mt-[2px] text-badge text-subtle">
              {hasStaff
                ? t('finance.salary.banner', {
                    count: salary.staffCount,
                    month: salary.month,
                    done: salary.calculatedCount,
                    left: salary.leftCount,
                  })
                : t('finance.salary.noStaff')}
            </div>
          </div>
          {canWrite && (
            // «İşçi əlavə et» opens the registry staff form (not built); «Maaş hesabla» is phase 17k.
            <ComingSoon>
              {hasStaff ? (
                <Button size="sm" className="px-[15px] py-[9px] text-compact" disabled>
                  {t('finance.salary.calculate')}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  className="px-[15px] py-[9px] text-compact"
                  disabled
                >
                  {t('finance.salary.addStaff')}
                </Button>
              )}
            </ComingSoon>
          )}
        </div>
      </div>
    </>
  );
}
