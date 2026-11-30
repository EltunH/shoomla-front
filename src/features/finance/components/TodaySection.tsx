import { ArrowDownLeft, ArrowUpRight, Check, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '@/shared/lib/format';
import { todayIso } from '@/features/plantings';
import { ErrorState, ListSkeleton } from '@/shared/ui';
import { useBalancesTodayQuery } from '../api/useFinanceQueries';
import { useFinancePermissions } from '../permissions';
import type { BalancesToday, DueRow, PaymentPayee } from '../types';
import { DueChip, PayButton, TypeChip } from './BalanceBits';
import { PaymentDialog } from './PaymentDialog';
import { SalaryDialog } from './SalaryDialog';

/**
 * «Bu gün» (FINANCE_SPEC 2.3 item 2, P:2026-2070): open debts and nisyə due today or earlier, one row per party, from
 * the backend (AN-103, incl. the R-38 wage pay days). Pending salary months come first in «Verəcəyik» and open the
 * salary modal (audit F-2, AN-109).
 */
export function TodaySection({
  farmId,
  totals,
}: {
  farmId: string | null;
  /** The backend's «Bu gün» sums (summary `today`, AN-103); null while the summary loads. */
  totals: { payable: number; receivable: number } | null;
}) {
  const { t } = useTranslation();
  const today = useBalancesTodayQuery(farmId);
  if (today.isError) return <ErrorState error={today.error} onRetry={() => void today.refetch()} />;
  if (!today.data) return <ListSkeleton rows={3} />;
  return (
    <>
      <div className="mt-[14px] grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-[14px]">
        <DueCard
          icon={ArrowUpRight}
          iconClass="text-danger"
          title={t('finance.balances.payToday')}
          totalClass="text-danger"
          note={t('finance.balances.payTodayNote')}
          rows={today.data.payables}
          salaryGroups={today.data.salaryGroups}
          farmId={farmId}
          total={totals?.payable ?? null}
          side="payable"
        />
        <DueCard
          icon={ArrowDownLeft}
          iconClass="text-brand-600"
          title={t('finance.balances.collectToday')}
          totalClass="text-brand-700"
          note={t('finance.balances.collectTodayNote')}
          rows={today.data.receivables}
          farmId={farmId}
          total={totals?.receivable ?? null}
          side="receivable"
        />
      </div>
      <p className="mt-[10px] text-badge text-muted">{t('finance.balances.scheduleHint')}</p>
    </>
  );
}

type DueCardProps = {
  icon: LucideIcon;
  iconClass: string;
  title: string;
  totalClass: string;
  note: string;
  rows: DueRow[];
  /** «Verəcəyik» only: the pending salary months (P:2074-2081); outside the card total (P:9262). */
  salaryGroups?: BalancesToday['salaryGroups'];
  farmId: string | null;
  /** Null while the summary is still loading. */
  total: number | null;
  side: 'payable' | 'receivable';
};

function DueCard({
  icon: Icon,
  iconClass,
  title,
  totalClass,
  note,
  rows,
  salaryGroups = [],
  farmId,
  total,
  side,
}: DueCardProps) {
  const { t } = useTranslation();
  // Gate G-1: the salary rows are SALARIES READ (Sahib, Mühasib; AN-126), so «Təsdiqlə» needs finance write, like the
  // Məsrəf banner (OQ-25 a). The salary calculation and a payment settle: an archived farm takes them (owner 6a).
  const { canSettle } = useFinancePermissions();
  const [salary, setSalary] = useState<{ farmId: string; month: string } | null>(null);
  const [payee, setPayee] = useState<PaymentPayee | null>(null);
  return (
    <section className="min-w-0 overflow-hidden rounded-card border border-border bg-surface">
      <header className="flex flex-wrap items-center justify-between gap-[10px] border-b border-divider px-[18px] py-[14px]">
        <h3 className="flex items-center gap-2 text-input font-semibold text-ink">
          <Icon aria-hidden className={`size-4 ${iconClass}`} />
          {title}
        </h3>
        <span className={`text-input font-bold tnum ${totalClass}`}>
          {total === null ? '' : formatMoney(total)}
        </span>
      </header>
      <p className="px-[18px] py-2 text-badge leading-normal text-muted">{note}</p>
      {rows.length === 0 && salaryGroups.length === 0 && (
        <p className="px-[18px] pt-[6px] pb-4 text-compact text-muted">
          {t('finance.balances.nothingToday')}
        </p>
      )}
      {salaryGroups.map((group) => (
        // P:2074-2081: amber row, before the debts.
        <div
          key={`${group.farmId}-${group.month}`}
          data-salary-group=""
          className="flex items-center gap-[10px] border-t border-canvas bg-warning-tint px-[18px] py-[11px]"
        >
          <div className="min-w-0 flex-1">
            <div className="text-body font-semibold text-ink">
              {t('finance.balances.salaryGroup', {
                month: t(
                  `finance.salary.months.m${group.month.slice(5, 7)}` as 'finance.salary.months.m01',
                ),
                year: group.month.slice(0, 4),
                count: group.count,
              })}
            </div>
            <div className="mt-[3px] flex flex-wrap items-center gap-[6px] text-[11px] text-muted">
              <span className="inline-block rounded-[6px] bg-warning-soft px-[9px] py-[2px] text-[11px] font-semibold text-warning-strong">
                {t('finance.balances.salaryChip')}
              </span>
              <DueChip overdueDays={group.overdueDays} />
              <span>
                {[farmId === null ? group.farmName : null, t('finance.balances.salarySub')]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          </div>
          <span className="flex-none text-control font-bold text-warning-strong tnum">
            {formatMoney(group.amount)}
          </span>
          {canSettle && (
            <button
              type="button"
              onClick={() => setSalary({ farmId: group.farmId, month: group.month })}
              className="inline-flex min-h-11 flex-none cursor-pointer items-center gap-[5px] rounded-[8px] border border-warning-border bg-surface px-3 text-label font-semibold whitespace-nowrap text-warning-strong hover:brightness-[0.955]"
            >
              <Check aria-hidden className="size-3" />
              {t('finance.balances.approve')}
            </button>
          )}
        </div>
      ))}
      {rows.map((row) => {
        const sub = [
          farmId === null ? row.farmName : null,
          side === 'payable'
            ? t('finance.balances.records', { count: row.openCount })
            : t('finance.balances.nisyeRecords', { count: row.openCount }),
          row.partyTotal > row.amount
            ? t(side === 'payable' ? 'finance.balances.partyOwes' : 'finance.balances.partyDue', {
                amount: formatMoney(row.partyTotal),
              })
            : null,
          row.schedule
            ? t('finance.balances.scheduleOf', {
                schedule: t(`finance.balances.periods.${row.schedule.period}`),
              })
            : null,
        ]
          .filter(Boolean)
          .join(' · ');
        return (
          <div
            key={`${row.partyId}-${row.farmId}`}
            className="flex items-center gap-[10px] border-t border-canvas px-[18px] py-[11px]"
          >
            <div className="min-w-0 flex-1">
              <div className="text-body font-semibold text-ink">{row.partyName}</div>
              <div className="mt-[3px] flex flex-wrap items-center gap-[6px] text-[11px] text-muted">
                <TypeChip type={row.partyType} />
                <DueChip overdueDays={row.overdueDays} />
                <span>{sub}</span>
              </div>
            </div>
            <span className="flex-none text-control font-bold text-ink tnum">
              {formatMoney(row.amount)}
            </span>
            <PayButton
              payee={{
                ...row,
                direction: side === 'payable' ? 'OUT' : 'IN',
                open: row.partyTotal,
              }}
            />
          </div>
        );
      })}
      {salary && (
        <SalaryDialog
          farmId={salary.farmId}
          month={salary.month}
          today={todayIso()}
          onPay={(next) => {
            setSalary(null);
            setPayee(next);
          }}
          onClose={() => setSalary(null)}
        />
      )}
      {payee && <PaymentDialog payee={payee} onClose={() => setPayee(null)} />}
    </section>
  );
}
