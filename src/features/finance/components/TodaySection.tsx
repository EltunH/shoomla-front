import { ArrowDownLeft, ArrowUpRight, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '@/shared/lib/format';
import { ErrorState, ListSkeleton } from '@/shared/ui';
import { useBalancesTodayQuery } from '../api/useFinanceQueries';
import type { DueRow } from '../types';
import { DueChip, PayButton, TypeChip } from './BalanceBits';

/**
 * «Bu gün» (FINANCE_SPEC 2.3 item 2, P:2026-2070): open debts and nisyə due today or earlier, one row per party, from
 * the backend (AN-103, incl. the R-38 wage pay days). Salary approvals join with the salary modal (17m).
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
  farmId,
  total,
  side,
}: DueCardProps) {
  const { t } = useTranslation();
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
      {rows.length === 0 && (
        <p className="px-[18px] pt-[6px] pb-4 text-compact text-muted">
          {t('finance.balances.nothingToday')}
        </p>
      )}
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
    </section>
  );
}
