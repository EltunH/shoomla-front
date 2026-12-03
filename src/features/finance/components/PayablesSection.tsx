import { ArrowUpRight, CalendarClock } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { ComingSoon, ErrorState, ListSkeleton } from '@/shared/ui';
import { useBalanceSummaryQuery, useBalancesQuery } from '../api/useFinanceQueries';
import { balancePartyTypeSchema } from '../schemas';
import type { BalancePartyType } from '../types';
import { LateChip, PayButton, SECTION_CARD, TypeChip } from './BalanceBits';
import { OpeningBalanceButton } from './OpeningBalanceDialog';

const FILTER_CHIP = 'rounded-lg border px-[10px] py-[5px] text-badge font-semibold';
const DATE_INPUT =
  'rounded-lg border border-border bg-surface px-2 py-1 text-badge text-ink-2 pointer-coarse:text-[16px]';
const SEPARATOR = <span aria-hidden className="mx-0.5 h-[18px] w-px bg-border" />;
const ROW = 'flex items-center gap-[10px] border-t border-canvas px-[18px] py-[11px]';

/**
 * «Verəcək — kənar tərəflər» (FINANCE_SPEC 2.3 item 4, P:2091-2118, logic P:9088-9103): suppliers, monthly employees
 * and crews we owe (`/balances?side=PAYABLE`, `/balances/employees`, the pending crew read BR-78). The type chips and
 * the sort pick from the rows read (owner Q555 a); the section total and the date range's sum are not in the backend
 * (BR-62): «—».
 */
export function PayablesSection({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  // The dashboard's «İşçilərə borc» link starts on its types, comma separated (`apType`, P:14373; DS2-14: «İşçi» and
  // «İşçi / briqada»); like the section, a starting point only: another pick drops it from the link.
  const [params, setParams] = useSearchParams();
  const [types, setTypes] = useState<BalancePartyType[]>(() =>
    (params.get('type') ?? '')
      .split(',')
      .flatMap((item) => balancePartyTypeSchema.safeParse(item).data ?? []),
  );
  const pickType = (next: BalancePartyType | null) => {
    setTypes(next ? [next] : []);
    if (params.has('type')) {
      setParams(
        (current) => {
          current.delete('type');
          return current;
        },
        { replace: true },
      );
    }
  };
  const [sort, setSort] = useState<'amount' | 'date'>('amount');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const list = useBalancesQuery(farmId, { side: 'PAYABLE', types, sort });
  const data = list.data;
  // Owner Q648 b (OD-g-6): the open party-less credit debt is one line without «Ödə», last, of the prototype's type
  // «Təchizatçı» (P:8325; Q675 a).
  const noParty = useBalanceSummaryQuery(farmId).data?.payableNoParty ?? 0;
  const showNoParty =
    data !== undefined && noParty > 0 && types.every((item) => item === 'SUPPLIER');

  return (
    <section className={SECTION_CARD}>
      <header className="flex items-center justify-between gap-[10px] border-b border-divider px-[18px] py-[14px]">
        <h3 className="flex items-center gap-2 text-input font-semibold text-ink">
          <ArrowUpRight aria-hidden className="size-4 text-danger" />
          {t('finance.balances.payableTitle')}
          <span className="text-label font-medium text-muted">
            {t('finance.balances.payableSub')}
          </span>
        </h3>
        <div className="flex items-center gap-[10px]">
          <OpeningBalanceButton direction="PAYABLE" />
          <span className="text-input font-bold text-danger tnum">{data ? '—' : ''}</span>
        </div>
      </header>
      <div className="flex flex-wrap items-center gap-[6px] border-b border-divider px-[18px] py-[10px]">
        {[null, ...(data?.types ?? [])].map((item) => {
          const isOn = item ? types.includes(item) : types.length === 0;
          return (
            <button
              key={item ?? 'all'}
              type="button"
              aria-pressed={isOn}
              onClick={() => pickType(item)}
              className={cn(
                FILTER_CHIP,
                isOn
                  ? 'border-danger bg-danger-tint text-danger-strong'
                  : 'border-border bg-surface text-muted',
              )}
            >
              {item ? t(`finance.balances.types.${item}`) : t('finance.cashbook.all')}
            </button>
          );
        })}
        {SEPARATOR}
        {(['amount', 'date'] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={sort === item}
            onClick={() => setSort(item)}
            className={cn(
              FILTER_CHIP,
              sort === item
                ? 'border-brand-600 bg-brand-50 text-brand-700'
                : 'border-border bg-surface text-muted',
            )}
          >
            {t(`finance.balances.sort.${item}`)}
          </button>
        ))}
        {SEPARATOR}
        <input
          type="date"
          value={from}
          onChange={(event) => setFrom(event.target.value)}
          title={t('finance.balances.from')}
          aria-label={t('finance.balances.from')}
          className={DATE_INPUT}
        />
        <span className="text-[11px] text-subtle">—</span>
        <input
          type="date"
          value={to}
          onChange={(event) => setTo(event.target.value)}
          title={t('finance.balances.to')}
          aria-label={t('finance.balances.to')}
          className={DATE_INPUT}
        />
        {(from || to) && (
          <button
            type="button"
            onClick={() => {
              setFrom('');
              setTo('');
            }}
            className="text-[11px] text-subtle underline"
          >
            {t('finance.balances.clearRange')}
          </button>
        )}
      </div>
      {(from || to) && (
        <div className="flex flex-wrap items-center gap-2 border-b border-divider bg-warning-tint px-[18px] py-[9px]">
          <CalendarClock aria-hidden className="size-[14px] flex-none text-warning" />
          {/* The range's sum and count are not in the backend (Q555 a, BR-62). */}
          <span className="text-compact font-bold text-warning-strong tnum">
            {t('finance.balances.rangeUnknown')}
          </span>
          <span className="text-[11px] text-warning">{t('finance.balances.rangeNote')}</span>
        </div>
      )}
      {list.isError && <ErrorState error={list.error} onRetry={() => void list.refetch()} />}
      {list.isPending && <ListSkeleton rows={3} />}
      {data?.items.length === 0 && !showNoParty && (
        <p className="px-[18px] py-4 text-compact text-muted">
          {t('finance.balances.payableEmpty')}
        </p>
      )}
      <div
        className={cn(list.isPlaceholderData && 'opacity-60')}
        aria-busy={list.isPlaceholderData}
      >
        {data?.items.map((row) => (
          <div key={`${row.partyId}-${row.farmId}`} data-row className={ROW}>
            <div className="min-w-0 flex-1">
              <div className="text-body font-semibold text-ink">
                {row.partyName}
                {row.overdueDays !== null && (
                  <LateChip text={t('finance.balances.payLate', { count: row.overdueDays })} />
                )}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-[6px] text-[11px] text-subtle">
                <TypeChip type={row.partyType} />
                {row.schedule && (
                  // Cycling the crew's pay schedule writes a setting the backend does not take yet (AN-103).
                  <ComingSoon>
                    <button
                      type="button"
                      disabled
                      className="flex-none rounded-full border border-warning-border bg-warning-tint px-[9px] py-[2px] text-[10.5px] font-bold text-warning-strong"
                    >
                      {t('finance.balances.scheduleChip', {
                        period: t(`finance.balances.periods.${row.schedule.period}`),
                        date: formatDate(row.schedule.nextDue),
                      })}
                    </button>
                  </ComingSoon>
                )}
                <span>
                  {farmId === null && `${row.farmName} · `}
                  {/* The date is the last movement, not the last payment (owner Q646 a; P:2153 «son ödəniş»). */}
                  {t('finance.balances.lastMovement', {
                    date: row.lastMovementDate ? formatDate(row.lastMovementDate) : '—',
                  })}
                </span>
              </div>
            </div>
            <span className="flex-none text-control font-bold text-info tnum">
              {formatMoney(row.amount)}
            </span>
            <PayButton payee={{ ...row, direction: 'OUT', open: row.amount }} />
          </div>
        ))}
        {showNoParty && (
          <div data-row className={ROW}>
            <div className="min-w-0 flex-1">
              <div className="text-body font-semibold text-ink">
                {t('finance.balances.noParty')}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-[6px] text-[11px] text-subtle">
                <TypeChip type="SUPPLIER" />
                {/* The backend gives only the Σ, no date (AN-346, BR-118; P:2153, Q646 a). */}
                <span>{t('finance.balances.lastMovement', { date: '—' })}</span>
              </div>
            </div>
            <span className="flex-none text-control font-bold text-info tnum">
              {formatMoney(noParty)}
            </span>
            {/* No «Ödə» (Q648 b): a hidden, inert copy keeps its width so the amount lines up with the rows'. */}
            <span aria-hidden inert className="invisible contents">
              <PayButton
                payee={{
                  partyId: '',
                  partyName: '',
                  partyType: 'SUPPLIER',
                  farmId: farmId ?? '',
                  direction: 'OUT',
                  open: noParty,
                }}
              />
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
