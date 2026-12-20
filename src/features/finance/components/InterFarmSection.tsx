import { ArrowLeftRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { ErrorState, InfoTip, ListSkeleton } from '@/shared/ui';
import { useInterFarmQuery } from '../api/useFinanceQueries';
import { isMissingRoute } from '../records';
import type { InterFarmPair } from '../types';
import { SECTION_CARD } from './BalanceBits';

type Side = 'receivable' | 'payable';

/**
 * «Alacaq / Verəcək — bağlararası» (FINANCE_SPEC 2.3 item 5, P:2120-2153, logic P:12569-12580): what farms owe each
 * other, NET per pair from kassa and material transfers (AN-102, mocked). «Qaytar» opens the reverse transfer, filled.
 */
export function InterFarmSection({
  farmId,
  side,
  total,
  onReturn,
}: {
  farmId: string | null;
  side: Side;
  total: number | null;
  /** Writers only: the reverse transfer (debtor → creditor) with the NET amount. */
  onReturn?: ((pair: InterFarmPair) => void) | undefined;
}) {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  const inScope = (id: string) => farms.some((farm) => farm.id === id);
  const list = useInterFarmQuery(farmId);
  const rows = list.data?.[side];
  const isReceivable = side === 'receivable';

  return (
    <section className={SECTION_CARD}>
      <header className="flex items-center justify-between gap-[10px] border-b border-divider px-[18px] py-[14px]">
        <div className="flex items-center gap-1.5">
          <h3 className="flex flex-wrap items-center gap-2 text-input font-semibold text-ink">
            <ArrowLeftRight
              aria-hidden
              className={cn('size-4', isReceivable ? 'text-info-accent' : 'text-danger')}
            />
            {t(`finance.interFarm.${side}.title`)}
          </h3>
          <InfoTip>
            <span className="flex flex-col gap-1.5">
              <span>{t(`finance.interFarm.${side}.sub`)}</span>
              <span>{t(`finance.interFarm.${side}.footer`)}</span>
            </span>
          </InfoTip>
        </div>
        <span
          className={cn(
            'text-input font-bold tnum',
            isReceivable ? 'text-brand-700' : 'text-danger',
          )}
        >
          {total === null ? '' : formatMoney(total)}
        </span>
      </header>
      {/* The read is pending (BR-62): its 404 is «—», another failure offers a retry. */}
      {list.isError &&
        (isMissingRoute(list.error) ? (
          <p className="px-[18px] py-4 text-compact text-muted">—</p>
        ) : (
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        ))}
      {list.isPending && <ListSkeleton rows={2} />}
      {rows?.length === 0 && (
        <p className="px-[18px] py-4 text-compact text-muted">
          {t(`finance.interFarm.${side}.empty`)}
        </p>
      )}
      {rows?.map((pair) => (
        <div
          key={`${pair.creditorFarmId}-${pair.debtorFarmId}`}
          className="flex flex-wrap items-center gap-[10px] border-t border-canvas px-[18px] py-3"
        >
          <div className="min-w-[220px] flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-body font-semibold text-ink">
                {t('finance.interFarm.owes', {
                  debtor: pair.debtorName,
                  creditor: pair.creditorName,
                })}
              </span>
              <span
                className={cn(
                  'inline-block rounded-[6px] px-[9px] py-0.5 text-[11px] font-semibold',
                  isReceivable
                    ? 'bg-brand-100 text-brand-700'
                    : 'bg-danger-soft text-danger-strong',
                )}
              >
                {t(`finance.interFarm.${side}.tag`)}
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-subtle">
              {t('finance.interFarm.last', {
                date: pair.lastDate ? formatDate(pair.lastDate) : '—',
              })}
              {pair.returned > 0 &&
                ` · ${t('finance.interFarm.gross', {
                  sent: formatMoney(pair.sent),
                  returned: formatMoney(pair.returned),
                })}`}
            </div>
          </div>
          <span className="flex-none text-input font-bold text-ink tnum">
            {formatMoney(pair.amount)}
          </span>
          {onReturn && inScope(pair.debtorFarmId) && inScope(pair.creditorFarmId) && (
            <button
              type="button"
              onClick={() => onReturn(pair)}
              title={t(`finance.interFarm.${side}.returnTitle`)}
              className="inline-flex flex-none items-center gap-[5px] rounded-[8px] border border-brand-200 bg-brand-50 px-[11px] py-1.5 text-label font-semibold whitespace-nowrap text-brand-700 hover:brightness-[0.955]"
            >
              <ArrowLeftRight aria-hidden className="size-3" />
              {t('finance.interFarm.return')}
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
