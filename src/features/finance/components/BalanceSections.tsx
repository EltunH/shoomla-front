import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatMoney } from '@/shared/lib/format';
import { ComingSoon, ErrorState, ListSkeleton } from '@/shared/ui';
import { useBalanceSummaryQuery } from '../api/useFinanceQueries';
import { PayablesSection } from './PayablesSection';
import { ReceivablesSection } from './ReceivablesSection';
import { TodaySection } from './TodaySection';

type Section = 'today' | 'receivable' | 'payable';

/**
 * Section cards of «Kassa & Balanslar» and the picked section (FINANCE_SPEC 2.3 items 1-5, P:2017-2153; T5, Task 21:
 * «Bu gün» by default). Every figure is the backend's (AN-103, AN-104); the inter-farm sections wait for AN-102 (17o).
 */
export function BalanceSections({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const [section, setSection] = useState<Section>('today');
  // The cards wait for the summary; the sections load their own lists at the same time (no request waterfall).
  const summary = useBalanceSummaryQuery(farmId);
  const figures = summary.data;

  const card = (id: Section, label: string, value: string, valueClass: string, sub?: string) => (
    <button
      key={id}
      type="button"
      aria-pressed={section === id}
      onClick={() => setSection(id)}
      // A button centres its content when the grid row stretches it; the prototype's card starts at the top.
      className={cn(
        'flex flex-col justify-start rounded-card px-4 py-[13px] text-left',
        section === id
          ? 'border-[1.5px] border-brand-400 bg-brand-50'
          : 'border border-border bg-surface',
      )}
    >
      <span className="block text-label font-semibold text-muted">{label}</span>
      <span className={cn('mt-1 block text-[19px] font-bold tnum', valueClass)}>{value}</span>
      {sub && (
        <span className="mt-0.5 block text-[11px] font-semibold text-subtle tnum">{sub}</span>
      )}
    </button>
  );
  // Inter-farm debts (transfers + material transfers, NET per pair) are not built: muted cards «tezliklə».
  const interFarm = (label: string) => (
    <ComingSoon key={label} className="*:flex-1">
      <button
        type="button"
        disabled
        className="flex flex-col justify-start rounded-card border border-dashed border-border bg-canvas px-[14px] py-[9px] text-left"
      >
        <span className="block text-label font-semibold text-muted">{label}</span>
        <span className="mt-0.5 block text-input font-semibold text-muted">—</span>
      </button>
    </ComingSoon>
  );

  return (
    <>
      {summary.isError && (
        <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
      )}
      {summary.isPending && <ListSkeleton rows={2} />}
      {figures && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(185px,1fr))] gap-3">
          {card(
            'today',
            t('finance.balances.today'),
            `${formatMoney(figures.today.payable)} / ${formatMoney(figures.today.receivable)}`,
            'text-ink',
            t('finance.balances.todaySub', {
              out: figures.today.payableCount,
              in: figures.today.receivableCount,
            }),
          )}
          {card(
            'receivable',
            t('finance.balances.receivableExternal'),
            formatMoney(figures.receivableExternal),
            'text-info',
          )}
          {interFarm(t('finance.balances.receivableInterFarm'))}
          {card(
            'payable',
            t('finance.balances.payableExternal'),
            formatMoney(figures.payableExternal),
            'text-danger',
          )}
          {interFarm(t('finance.balances.payableInterFarm'))}
        </div>
      )}
      {section === 'today' && <TodaySection farmId={farmId} totals={figures?.today ?? null} />}
      {section === 'receivable' && (
        <ReceivablesSection farmId={farmId} aging={figures?.receivableAging ?? []} />
      )}
      {section === 'payable' && <PayablesSection farmId={farmId} />}
    </>
  );
}
