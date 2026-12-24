import { Calculator } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { InfoTip } from '@/shared/ui';
import { moneyText } from '../records';
import type { CashBalance } from '../types';

const CARD = 'rounded-card-sm border border-border bg-surface px-[18px] py-4';

/** A farm card: the session's farm with the backend's box, or null when the answer has no row for it (shown «—»). */
export type KassaCard = { farmId: string; farmName: string; box: CashBalance | null };

/** Last kassa count line (P:12544): the backend's date and difference. */
function useLastCountText() {
  const { t } = useTranslation();
  return (count: CashBalance['lastCount']) => {
    if (!count) return t('finance.cash.notCounted');
    const { difference } = count;
    const result =
      difference === null
        ? '—'
        : difference === 0
          ? t('finance.cash.countMatched')
          : `${difference > 0 ? '+' : '−'}${formatMoney(Math.abs(difference))}`;
    return t('finance.cash.lastCount', { date: formatDate(count.businessDate), result });
  };
}

/**
 * Kassa cards (FINANCE_SPEC 2.3 item 6, P:2162-2164): «Ümumi kassa qalığı» in «Bütün bağlar» (the dashboard's sum,
 * owner Q550 a; `undefined` = not that scope), then one card per farm with the backend balance and the last count;
 * «Kassanı say» opens F8.
 */
export function KassaCards({
  cards,
  total,
  canCount,
  onCount,
}: {
  cards: KassaCard[];
  /** The total's backend figure, `loading`, or `missing` (a failed read, «—»). */
  total?: number | 'loading' | 'missing' | undefined;
  canCount: boolean;
  onCount: (card: KassaCard) => void;
}) {
  const { t } = useTranslation();
  const lastCountText = useLastCountText();
  return (
    <div className="mt-[18px] mb-4 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[14px]">
      {total !== undefined && (
        <div className={`${CARD} border-s-4 border-s-brand-600`}>
          <div className="text-compact font-medium text-muted">{t('finance.cash.total')}</div>
          <div className="mt-[6px] text-[22px] font-bold text-brand-700 tnum">
            {total === 'loading' ? '…' : total === 'missing' ? '—' : formatMoney(total)}
          </div>
        </div>
      )}
      {cards.map((card) => (
        <div key={card.farmId} className={CARD}>
          <div className="flex items-center gap-1.5 text-compact font-medium text-muted">
            {t('finance.cash.balanceOf', { farm: card.farmName })}
            <InfoTip>{t('finance.cash.balanceHint')}</InfoTip>
          </div>
          <div className="mt-[6px] text-[20px] font-bold text-ink tnum">
            {moneyText(card.box?.balance)}
          </div>
          <div className="mt-[10px] flex flex-wrap items-center justify-between gap-2 border-t border-divider pt-[10px]">
            <span className="text-badge text-muted">
              {card.box && lastCountText(card.box.lastCount)}
            </span>
            {canCount && (
              <button
                type="button"
                onClick={() => onCount(card)}
                className="inline-flex min-h-11 items-center gap-[6px] rounded-control border border-border bg-surface px-[13px] text-compact font-semibold text-ink-2 hover:brightness-[0.955]"
              >
                <Calculator aria-hidden className="size-[14px] text-brand-600" />
                {t('finance.cash.count')}
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
