import { ArrowUpRight, CalendarClock, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useCurrentUser } from '@/features/auth';
import { errorMessageKey } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { ErrorState, InfoTip, ListSkeleton, toast } from '@/shared/ui';
import { useSetCrewPayPeriodMutation } from '../api/useFinanceMutations';
import { useBalanceSummaryQuery, useBalancesQuery } from '../api/useFinanceQueries';
import { useFinancePermissions } from '../permissions';
import { balancePartyTypeSchema } from '../schemas';
import type { BalancePartyType, BalanceRow, PayPeriod } from '../types';
import { payScheduleLabel } from '../payScheduleLabel';
import { HiddenDebts, LateChip, PayButton, SECTION_CARD, TypeChip } from './BalanceBits';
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
  const { seesMoney } = useFinancePermissions();
  const list = useBalancesQuery(farmId, { side: 'PAYABLE', types, sort });
  const data = list.data;
  // Owner Q648 b (OD-g-6): the open party-less credit debt is one line without «Ödə», last, of the prototype's type
  // «Təchizatçı» (P:8325; Q675 a). «Bütün bağlar»: a line per orchard with its name, as the party rows (Q684 b, P:8317),
  // when the backend sends the breakdown (BR-158); else the one Σ line.
  const { farms } = useCurrentUser();
  const summary = useBalanceSummaryQuery(farmId).data;
  const noParty = summary?.payableNoParty ?? 0;
  const byFarm = farmId === null ? summary?.payableNoPartyByFarm : undefined;
  const noPartyLines = byFarm
    ? byFarm.map((item) => ({
        ...item,
        // A farm outside the user's list has no name here: the missing-value «—» (gate OA G-2).
        farmName: farms.find((farm) => farm.id === item.farmId)?.name ?? '—',
      }))
    : noParty > 0
      ? [
          {
            farmId: farmId ?? '',
            amount: noParty,
            farmName: null,
            lastDate: summary?.payableNoPartyLastDate,
          },
        ]
      : [];
  const showNoParty =
    data !== undefined && noPartyLines.length > 0 && types.every((item) => item === 'SUPPLIER');

  return (
    <section className={SECTION_CARD}>
      <header className="flex items-center justify-between gap-[10px] border-b border-divider px-[18px] py-[14px]">
        <div className="flex items-center gap-1.5">
          <h3 className="flex items-center gap-2 text-input font-semibold text-ink">
            <ArrowUpRight aria-hidden className="size-4 text-danger" />
            {t('finance.balances.payableTitle')}
          </h3>
          <InfoTip>{t('finance.balances.payableSub')}</InfoTip>
        </div>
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
          <InfoTip>{t('finance.balances.rangeNote')}</InfoTip>
        </div>
      )}
      {list.isError && <ErrorState error={list.error} onRetry={() => void list.refetch()} />}
      {!seesMoney ? <HiddenDebts /> : list.isPending && <ListSkeleton rows={3} />}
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
                {row.payPeriod && <ScheduleChip row={row} period={row.payPeriod} />}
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
        {showNoParty &&
          noPartyLines.map((line) => (
            <div key={line.farmId} data-row className={ROW}>
              <div className="min-w-0 flex-1">
                <div className="text-body font-semibold text-ink">
                  {t('finance.balances.noParty')}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-[6px] text-[11px] text-subtle">
                  <TypeChip type="SUPPLIER" />
                  {/* `lastDate` of the orchard, `payableNoPartyLastDate` of the Σ line (BR-158, BR-118; P:8325). */}
                  <span>
                    {line.farmName !== null && `${line.farmName} · `}
                    {t('finance.balances.lastMovement', {
                      date: line.lastDate ? formatDate(line.lastDate) : '—',
                    })}
                  </span>
                </div>
              </div>
              <span className="flex-none text-control font-bold text-info tnum">
                {formatMoney(line.amount)}
              </span>
              {/* No «Ödə» (Q648 b): a hidden, inert copy keeps its width so the amount lines up with the rows'. */}
              <span aria-hidden inert className="invisible contents">
                <PayButton
                  payee={{
                    partyId: '',
                    partyName: '',
                    partyType: 'SUPPLIER',
                    farmId: line.farmId,
                    direction: 'OUT',
                    open: line.amount,
                  }}
                />
              </span>
            </div>
          ))}
      </div>
    </section>
  );
}

const CHIP =
  'flex-none rounded-full border border-warning-border bg-warning-tint px-[9px] py-[2px] text-[10.5px] font-bold text-warning-strong';
const NEXT_PERIOD: Record<PayPeriod, PayPeriod> = {
  WEEKLY: 'BIWEEKLY',
  BIWEEKLY: 'MONTHLY',
  MONTHLY: 'WEEKLY',
};

/**
 * A crew's pay schedule «{label} · növbəti {dmy}» (P:9238-9244, map Kassa §5): a click writes the next period of
 * həftəlik → 2 həftəlik → aylıq (owner Q707 a, pending BR-149); the backend drops it when it equals the general one, and a
 * category's own schedule still dates the wages: such a crew comes without a next day (BE crew-balance.service.ts:66), and
 * the chip names the period alone. Text only for a role that may not change it and under «Bütün bağlar».
 */
function ScheduleChip({ row, period: current }: { row: BalanceRow; period: PayPeriod }) {
  const { t } = useTranslation();
  const { canSetPayPeriod } = useFinancePermissions();
  const save = useSetCrewPayPeriodMutation();
  const inFlight = useInFlight();
  const { schedule } = row;
  const text = schedule
    ? t('finance.balances.scheduleChip', {
        // The backend names the period and the next pay day; its weekday is the farm's pay weekday (wage_due_on_general).
        period: payScheduleLabel(t, {
          period: schedule.period,
          weekday: new Date(schedule.nextDue).getUTCDay(),
        }),
        date: formatDate(schedule.nextDue),
      })
    : t(`finance.balances.periods.${current}`);
  if (!canSetPayPeriod) return <span className={CHIP}>{text}</span>;
  const busy = inFlight.pending || save.isPending;
  const cycle = async () => {
    const period = NEXT_PERIOD[current];
    try {
      await save.mutateAsync({ categoryId: row.partyId, farmId: row.farmId, period });
      toast.success(
        t('finance.balances.scheduleSaved', {
          party: row.partyName,
          period: t(`finance.balances.periods.${period}`),
        }),
      );
    } catch (error) {
      toast.error(t(errorMessageKey(error)));
    }
  };
  return (
    <button
      type="button"
      title={t('finance.balances.scheduleTitle')}
      aria-label={t('finance.balances.scheduleTitle')}
      disabled={busy}
      aria-busy={busy}
      onClick={() => inFlight.run(cycle)}
      className={cn(CHIP, 'inline-flex cursor-pointer items-center gap-1 disabled:cursor-wait')}
    >
      {busy && <Loader2 aria-hidden className="size-3 animate-spin" />}
      {text}
    </button>
  );
}
