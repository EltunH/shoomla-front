import { Users } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { todayIso } from '@/features/plantings';
import { useNewStaff } from '@/features/registry';
import { cn } from '@/shared/lib/cn';
import { formatMoney } from '@/shared/lib/format';
import { ErrorState, Select } from '@/shared/ui';
import { isMissingRead } from '../api/financeApi';
import { useExpenseSummaryQuery, useSalaryMonthQuery } from '../api/useFinanceQueries';
import type { PaymentPayee } from '../types';
import { PaymentDialog } from './PaymentDialog';
import { SalaryDialog } from './SalaryDialog';

/**
 * «Ümumi məsrəf» (FINANCE_SPEC 2.2 item 1, P:1709-1714): the live expense total of a calendar year or of every year;
 * the current year by default (owner 19.10). Total and years are the backend's (AN-94).
 */
export function ExpenseTotalCard({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const [year, setYear] = useState(() => todayIso().slice(0, 4));
  const summary = useExpenseSummaryQuery(farmId, year);
  const years = summary.data?.years ?? [year];

  return (
    <section className="flex flex-wrap items-center justify-between gap-[14px] rounded-card-sm border border-s-4 border-border border-s-caution bg-surface px-[18px] py-4">
      <div className="min-w-0">
        <h2 className="text-compact font-medium text-muted">{t('finance.expenses.total')}</h2>
        {/* The summary route is pending (BR-62): its 404 / 422 is «—», another failure offers a retry. */}
        {summary.isError && !isMissingRead(summary.error) ? (
          <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
        ) : (
          <div
            className={cn(
              'mt-1.5 text-page-title font-bold text-caution tnum',
              // Another year asked: the last total stays dimmed until its answer.
              summary.isPlaceholderData && 'opacity-60',
            )}
            aria-busy={summary.isPlaceholderData}
          >
            {summary.data ? formatMoney(summary.data.total) : '—'}
          </div>
        )}
        <div className="mt-[3px] text-badge text-muted tnum">
          {t('finance.expenses.totalSub', {
            period:
              year === 'all'
                ? t('finance.expenses.allYearsLower')
                : t('finance.expenses.yearOf', { year }),
          })}
        </div>
      </div>
      <Select
        value={year}
        onChange={(event) => setYear(event.target.value)}
        title={t('finance.expenses.year')}
        aria-label={t('finance.expenses.year')}
        className="w-auto min-h-11 cursor-pointer rounded-control px-3 py-0 text-input font-semibold"
      >
        {years.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
        <option value="all">{t('finance.expenses.allYears')}</option>
      </Select>
    </section>
  );
}

/**
 * «Aylıq maaşlar» (FINANCE_SPEC 2.2 item 2, P:1715-1722, P:11923): monthly staff of the scope and how many have this
 * month's salary record (W4a `GET /v1/finance/salaries`). «Maaş hesabla» opens F10; adding staff comes with the employee
 * registry.
 */
export function SalaryBanner({
  farmId,
  canWrite,
  canRead,
}: {
  farmId: string | null;
  canWrite: boolean;
  /** The salaries read (Sahib, Mühasib): another role is not asked and sees the line with «—» (J7-14, Q603). */
  canRead: boolean;
}) {
  const { t } = useTranslation();
  const month = todayIso().slice(0, 7);
  const salaries = useSalaryMonthQuery(farmId, month, canRead);
  const data = salaries.data;
  const noStaff = data?.staffCount === 0;
  const dash = '—';
  const [isOpen, setIsOpen] = useState(false);
  // The dialog's last chosen month survives a close for this page (P:12051, P:11962; OC gate R2-3).
  const [salaryMonth, setSalaryMonth] = useState(month);
  const [payee, setPayee] = useState<PaymentPayee | null>(null);
  const staff = useNewStaff();

  return (
    <section className="rounded-card border border-border bg-surface px-[18px] py-[15px]">
      <div className="flex flex-wrap items-center gap-[10px]">
        <Users aria-hidden className="size-4 flex-none text-brand-600" />
        <div className="min-w-[220px] flex-1">
          <h2 className="text-input font-semibold text-ink">{t('finance.expenses.salaryTitle')}</h2>
          <p className="mt-0.5 text-badge text-subtle">
            {!canRead
              ? t('finance.expenses.salaryLine', { count: dash, month, done: dash, left: dash })
              : salaries.isError
                ? t('finance.expenses.salaryError')
                : data
                  ? noStaff
                    ? t('finance.expenses.salaryNoStaff')
                    : t('finance.expenses.salaryLine', {
                        count: data.staffCount,
                        month,
                        // The pending counts (BR-69b, AN-126): «—» when the backend does not send them.
                        done: data.calculatedCount ?? dash,
                        left: data.pendingCount ?? dash,
                      })
                  : ' '}
          </p>
        </div>
        {staff.canAdd && farmId !== null && data && noStaff && (
          // The worker form «Aylıq maaşlı» for this orchard (P:1756-1761, P:12054; audit F-15, S3 RS1b).
          <button
            type="button"
            onClick={() => staff.open(farmId)}
            className="flex-none rounded-control border border-border bg-surface px-[15px] py-[9px] text-compact leading-[normal] font-semibold text-ink-2 hover:bg-canvas"
          >
            {t('finance.expenses.addStaff')}
          </button>
        )}
        {canWrite && data && !noStaff && (
          <button
            type="button"
            // One salary run is one farm (S8:214); the payer is checked per farm.
            disabled={farmId === null}
            title={farmId === null ? t('finance.salary.pickFarm') : undefined}
            onClick={() => setIsOpen(true)}
            className="flex-none rounded-control bg-brand-600 px-[15px] py-[9px] text-compact leading-[normal] font-semibold text-white hover:bg-brand-700 disabled:bg-disabled"
          >
            {t('finance.expenses.calculateSalary')}
          </button>
        )}
      </div>
      {isOpen && farmId !== null && (
        <SalaryDialog
          farmId={farmId}
          month={salaryMonth}
          onMonthChange={setSalaryMonth}
          today={todayIso()}
          onPay={(next) => {
            setIsOpen(false);
            setPayee(next);
          }}
          onClose={() => setIsOpen(false)}
        />
      )}
      {payee && <PaymentDialog payee={payee} onClose={() => setPayee(null)} />}
      {staff.dialog}
    </section>
  );
}
