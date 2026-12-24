import { ArrowDownLeft, Eye } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { ErrorState, InfoTip, ListSkeleton } from '@/shared/ui';
import { useBalancesQuery } from '../api/useFinanceQueries';
import type { AgeBucket, BalanceRow, BalanceSummary } from '../types';
import { useFinancePermissions } from '../permissions';
import { HiddenDebts, LateChip, PayButton, SECTION_CARD } from './BalanceBits';
import { OpeningBalanceButton } from './OpeningBalanceDialog';
import { PartyBalanceDialog } from './PartyBalanceDialog';

/** Aging chip colours (P:9165): 0-30 green, 31-60 amber, 61-90 orange, 90+ red; picked = stronger wash + border. */
const AGE_TONES: Record<AgeBucket, { idle: string; picked: string }> = {
  AGE_0_30: {
    idle: 'bg-brand-600/8 text-brand-600',
    picked: 'border-brand-600 bg-brand-600/15 text-brand-600',
  },
  AGE_31_60: {
    idle: 'bg-aging-mid/8 text-aging-mid',
    picked: 'border-aging-mid bg-aging-mid/15 text-aging-mid',
  },
  AGE_61_90: {
    idle: 'bg-caution/8 text-caution',
    picked: 'border-caution bg-caution/15 text-caution',
  },
  AGE_OVER_90: {
    idle: 'bg-danger/8 text-danger',
    picked: 'border-danger bg-danger/15 text-danger',
  },
};
const CHIP =
  'inline-flex items-center rounded-full border px-[9px] py-[3px] text-[10.5px] font-bold tnum';

type ReceivablesSectionProps = {
  farmId: string | null;
  /** Bucket figures from the pending summary (BR-62, AN-104); null while it loads or when it is missing. */
  aging: BalanceSummary['receivableAging'] | null;
};

const BUCKETS: readonly AgeBucket[] = ['AGE_0_30', 'AGE_31_60', 'AGE_61_90', 'AGE_OVER_90'];
const AGING_OF: Record<AgeBucket, 'age0To30' | 'age31To60' | 'age61To90' | 'ageOver90'> = {
  AGE_0_30: 'age0To30',
  AGE_31_60: 'age31To60',
  AGE_61_90: 'age61To90',
  AGE_OVER_90: 'ageOver90',
};

/**
 * «Alacaq — kənar tərəflər» (FINANCE_SPEC 2.3 item 3, P:2071-2090): parties that owe us, with clickable aging chips
 * (D-20). Rows from `GET /v1/balances?side=RECEIVABLE` (+ employees holding an advance); a chip keeps the rows with
 * something open at that age (`aging`, owner Q555 a). The chip sums are the pending summary's, the total «—» (BR-62).
 */
export function ReceivablesSection({ farmId, aging }: ReceivablesSectionProps) {
  const { t } = useTranslation();
  const { seesMoney } = useFinancePermissions();
  const [bucket, setBucket] = useState<AgeBucket | null>(null);
  const [detail, setDetail] = useState<BalanceRow | null>(null);
  const list = useBalancesQuery(farmId, { side: 'RECEIVABLE', bucket });
  // The same read unfiltered (one request): the chips stay while one is picked.
  const every = useBalancesQuery(farmId, { side: 'RECEIVABLE' });
  // Without the summary: the ages the rows have open, their sums «—».
  const shown: { bucket: AgeBucket; amount: number | null }[] = aging
    ? aging.filter((item) => item.amount > 0)
    : BUCKETS.filter((item) =>
        every.data?.items.some((row) => (row.aging?.[AGING_OF[item]] ?? 0) > 0),
      ).map((item) => ({ bucket: item, amount: null }));

  return (
    <section className={SECTION_CARD}>
      <header className="border-b border-divider px-[18px] py-[14px]">
        <div className="flex items-center justify-between gap-[10px]">
          <div className="flex items-center gap-1.5">
            <h3 className="flex items-center gap-2 text-input font-semibold text-ink">
              <ArrowDownLeft aria-hidden className="size-4 text-brand-600" />
              {t('finance.balances.receivableTitle')}
            </h3>
            <InfoTip>{t('finance.balances.receivableSub')}</InfoTip>
          </div>
          <div className="flex items-center gap-[10px]">
            <OpeningBalanceButton direction="RECEIVABLE" />
            {/* The total of the shown parties is not in `/v1/balances` (Q555 a, BR-62): «—». */}
            <span className="text-input font-bold text-brand-700 tnum">{list.data ? '—' : ''}</span>
          </div>
        </div>
        {shown.length > 0 && (
          <div className="mt-[9px] flex flex-wrap gap-[6px]">
            {bucket && (
              <button
                type="button"
                onClick={() => setBucket(null)}
                className={cn(CHIP, 'border-transparent bg-divider text-ink-3')}
              >
                {t('finance.balances.allAges')}
              </button>
            )}
            {shown.map((item) => (
              <button
                key={item.bucket}
                type="button"
                aria-pressed={bucket === item.bucket}
                onClick={() => setBucket(bucket === item.bucket ? null : item.bucket)}
                className={cn(
                  CHIP,
                  bucket === item.bucket
                    ? AGE_TONES[item.bucket].picked
                    : cn('border-transparent', AGE_TONES[item.bucket].idle),
                )}
              >
                {t('finance.balances.ageChip', {
                  age: t(`finance.balances.ages.${item.bucket}`),
                  amount: item.amount === null ? '—' : formatMoney(item.amount),
                })}
              </button>
            ))}
          </div>
        )}
      </header>
      {list.isError && <ErrorState error={list.error} onRetry={() => void list.refetch()} />}
      {!seesMoney ? <HiddenDebts /> : list.isPending && <ListSkeleton rows={3} />}
      {list.data?.items.length === 0 && (
        <p className="px-[18px] py-4 text-compact text-muted">
          {t('finance.balances.receivableEmpty')}
        </p>
      )}
      <div
        className={cn(list.isPlaceholderData && 'opacity-60')}
        aria-busy={list.isPlaceholderData}
      >
        {list.data?.items.map((row) => (
          // A click anywhere on the row opens the party detail (`b.openAr` on the row, P:2120); a mouse target
          // only: the name and the eye buttons are the keyboard path, their clicks bubble to the row.
          // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
          <div
            key={`${row.partyId}-${row.farmId}`}
            onClick={() => setDetail(row)}
            title={t('finance.balances.rowTitle')}
            className="flex cursor-pointer items-center gap-[10px] border-t border-canvas px-[18px] py-[11px] hover:bg-canvas"
          >
            <button type="button" className="min-w-0 flex-1 text-start">
              <span className="block text-body font-semibold text-ink">
                {row.partyName}
                {row.overdueDays !== null && (
                  <LateChip text={t('finance.balances.nisyeLate', { count: row.overdueDays })} />
                )}
              </span>
              <span className="mt-0.5 block text-[11px] text-subtle">
                {farmId === null && `${row.farmName} · `}
                {t('finance.balances.lastMove', {
                  date: row.lastMovementDate ? formatDate(row.lastMovementDate) : '—',
                  age: row.ageBucket ? t(`finance.balances.ages.${row.ageBucket}`) : '—',
                })}
              </span>
            </button>
            <span className="flex-none text-control font-bold text-danger tnum">
              {formatMoney(row.amount)}
            </span>
            <button
              type="button"
              aria-label={t('finance.balances.details', { party: row.partyName })}
              className="inline-flex flex-none items-center justify-center rounded-lg border border-border bg-surface px-[9px] py-[6px] pointer-coarse:min-h-11"
            >
              <Eye aria-hidden className="size-[14px] text-muted" />
            </button>
            {/* «Ödəniş al» and its dialog (a portal, its clicks bubble through React) open the payment only (P:9224). */}
            {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
            <span className="contents" onClick={(event) => event.stopPropagation()}>
              <PayButton payee={{ ...row, direction: 'IN', open: row.amount }} />
            </span>
          </div>
        ))}
      </div>
      {detail && (
        <PartyBalanceDialog
          farmId={detail.farmId}
          partyId={detail.partyId}
          partyName={detail.partyName}
          onClose={() => setDetail(null)}
        />
      )}
    </section>
  );
}
