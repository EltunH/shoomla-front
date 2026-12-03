import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatMoney } from '@/shared/lib/format';
import { ErrorState, ListSkeleton } from '@/shared/ui';
import { useBalanceSummaryQuery } from '../api/useFinanceQueries';
import type { InterFarmPair } from '../types';
import { InterFarmSection } from './InterFarmSection';
import { PayablesSection } from './PayablesSection';
import { ReceivablesSection } from './ReceivablesSection';
import { TodaySection } from './TodaySection';

type Section = 'today' | 'receivable' | 'receivableInterFarm' | 'payable' | 'payableInterFarm';

/**
 * Section cards of «Kassa & Balanslar» and the picked section (FINANCE_SPEC 2.3 items 1-5, P:2017-2153; T5, Task 21:
 * «Bu gün» by default). Every figure is the backend's (AN-103, AN-104, inter-farm AN-102).
 */
export function BalanceSections({
  farmId,
  onReturn,
}: {
  farmId: string | null;
  /** Writers only: «Qaytar» of an inter-farm debt opens the reverse transfer. */
  onReturn?: ((pair: InterFarmPair) => void) | undefined;
}) {
  const { t } = useTranslation();
  // The Registry balance link opens «Alacaq — kənar» / «Verəcək — kənar» (`kbSec` arK / apK, P:9788).
  const [params, setParams] = useSearchParams();
  const [section, setSection] = useState<Section>(() => {
    const asked = params.get('section');
    return asked === 'receivable' || asked === 'payable' ? asked : 'today';
  });
  // The cards wait for the summary; the sections load their own lists at the same time (no request waterfall).
  const summary = useBalanceSummaryQuery(farmId);
  const figures = summary.data;
  // The summary is pending (BR-62): the backend's 404, or its 422 of the path read as `/balances/{partyId}` (D-j6),
  // is no figure: the cards show «—» and stay clickable.
  const isMissing =
    summary.isError &&
    isApiError(summary.error) &&
    (summary.error.status === 404 || summary.error.status === 422);
  const money = (value: number | undefined) => (value === undefined ? '—' : formatMoney(value));

  // A zero inter-farm card is compact and muted, still clickable (P:12688-12691, owner 07.10).
  const card = (
    id: Section,
    label: string,
    value: string,
    valueClass: string,
    sub?: string,
    isMuted = false,
  ) => (
    <button
      key={id}
      type="button"
      aria-pressed={section === id}
      onClick={() => {
        setSection(id);
        // The link's section is a starting point only: another pick drops it, so a reload does not reopen it.
        if (params.has('section') || params.has('type')) {
          setParams(
            (current) => {
              current.delete('section');
              // The dashboard's «İşçilərə borc» type filter belongs to the linked section (DS2-14).
              current.delete('type');
              return current;
            },
            { replace: true },
          );
        }
      }}
      // A button centres its content when the grid row stretches it; the prototype's card starts at the top.
      className={cn(
        'flex flex-col justify-start rounded-card text-start',
        isMuted ? 'px-[14px] py-[9px]' : 'px-4 py-[13px]',
        section === id
          ? 'border-[1.5px] border-brand-400 bg-brand-50'
          : isMuted
            ? 'border border-dashed border-border bg-canvas'
            : 'border border-border bg-surface',
      )}
    >
      <span className="block text-label font-semibold text-muted">{label}</span>
      <span
        className={cn(
          'block tnum',
          isMuted ? 'mt-0.5 text-input font-semibold text-muted' : 'mt-1 text-[19px] font-bold',
          !isMuted && valueClass,
        )}
      >
        {value}
      </span>
      {sub && (
        <span className="mt-0.5 block text-[11px] font-semibold text-subtle tnum">{sub}</span>
      )}
    </button>
  );

  return (
    <>
      {summary.isError && !isMissing && (
        <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
      )}
      {summary.isPending && <ListSkeleton rows={2} />}
      {(figures || isMissing) && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(185px,1fr))] gap-3">
          {card(
            'today',
            t('finance.balances.today'),
            `${money(figures?.today.payable)} / ${money(figures?.today.receivable)}`,
            'text-ink',
            figures
              ? t('finance.balances.todaySub', {
                  out: figures.today.payableCount,
                  in: figures.today.receivableCount,
                })
              : undefined,
          )}
          {card(
            'receivable',
            t('finance.balances.receivableExternal'),
            money(figures?.receivableExternal),
            'text-info',
          )}
          {card(
            'receivableInterFarm',
            t('finance.balances.receivableInterFarm'),
            money(figures?.receivableInterFarm),
            'text-info',
            undefined,
            figures?.receivableInterFarm === 0,
          )}
          {card(
            'payable',
            t('finance.balances.payableExternal'),
            money(figures?.payableExternal),
            'text-danger',
          )}
          {card(
            'payableInterFarm',
            t('finance.balances.payableInterFarm'),
            money(figures?.payableInterFarm),
            'text-danger',
            undefined,
            figures?.payableInterFarm === 0,
          )}
        </div>
      )}
      {section === 'today' && <TodaySection farmId={farmId} totals={figures?.today ?? null} />}
      {section === 'receivable' && (
        <ReceivablesSection farmId={farmId} aging={figures?.receivableAging ?? null} />
      )}
      {section === 'payable' && <PayablesSection farmId={farmId} />}
      {(section === 'receivableInterFarm' || section === 'payableInterFarm') && (
        <InterFarmSection
          farmId={farmId}
          side={section === 'receivableInterFarm' ? 'receivable' : 'payable'}
          total={
            figures
              ? section === 'receivableInterFarm'
                ? figures.receivableInterFarm
                : figures.payableInterFarm
              : null
          }
          onReturn={onReturn}
        />
      )}
    </>
  );
}
