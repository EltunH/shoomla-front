import { Calculator } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { ComingSoon } from '@/shared/ui';
import type { CashAccounts } from '../types';

const CARD = 'rounded-card-sm border border-border bg-surface px-[18px] py-4';

/** Last kassa count line (P:12544): the backend's date and difference (AN-101). */
function useLastCountText() {
  const { t } = useTranslation();
  return (count: CashAccounts['farms'][number]['lastCount']) => {
    if (!count) return t('finance.cash.notCounted');
    const { difference } = count;
    const result =
      difference === 0
        ? t('finance.cash.countMatched')
        : `${difference > 0 ? '+' : '−'}${formatMoney(Math.abs(difference))}`;
    return t('finance.cash.lastCount', { date: formatDate(count.date), result });
  };
}

/**
 * Kassa cards (FINANCE_SPEC 2.3 item 6, P:2162-2164): «Ümumi kassa qalığı» in «Bütün bağlar», then one card per farm
 * with the backend balance and the last count. «Kassanı say» waits for the kassa count (17o, AN-101).
 */
export function KassaCards({ accounts, canCount }: { accounts: CashAccounts; canCount: boolean }) {
  const { t } = useTranslation();
  const lastCountText = useLastCountText();
  return (
    <div className="mt-[18px] mb-4 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[14px]">
      {accounts.total !== null && (
        <div className={`${CARD} border-l-4 border-l-brand-600`}>
          <div className="text-compact font-medium text-muted">{t('finance.cash.total')}</div>
          <div className="mt-[6px] text-[22px] font-bold text-brand-700 tnum">
            {formatMoney(accounts.total)}
          </div>
          <div className="mt-[3px] text-badge text-subtle">{t('finance.cash.totalHint')}</div>
        </div>
      )}
      {accounts.farms.map((farm) => (
        <div key={farm.farmId} className={CARD}>
          <div className="text-compact font-medium text-muted">
            {t('finance.cash.balanceOf', { farm: farm.farmName })}
          </div>
          <div className="mt-[6px] text-[20px] font-bold text-ink tnum">
            {formatMoney(farm.balance)}
          </div>
          <div className="mt-[3px] text-badge text-subtle">{t('finance.cash.balanceHint')}</div>
          <div className="mt-[10px] flex flex-wrap items-center justify-between gap-2 border-t border-divider pt-[10px]">
            <span className="text-badge text-muted">{lastCountText(farm.lastCount)}</span>
            {canCount && (
              <ComingSoon>
                <button
                  type="button"
                  disabled
                  className="inline-flex min-h-11 items-center gap-[6px] rounded-control border border-border bg-surface px-[13px] text-compact font-semibold text-ink-2"
                >
                  <Calculator aria-hidden className="size-[14px] text-brand-600" />
                  {t('finance.cash.count')}
                </button>
              </ComingSoon>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
