import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { MODULE_PATHS } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { formatMoney, formatNumber } from '@/shared/lib/format';
import { ErrorState, InfoTip, Skeleton } from '@/shared/ui';
import { useDashboardSummaryQuery } from '../api/dashboardApi';
import type { DashboardSummary } from '../schemas';
import { ModuleLink } from './ModuleLink';

/** `R.blocksRow` (P:8554): `minmax(0,2fr) minmax(0,3fr)` gap 22, stretch; phone one column gap 16. */
const ROW = 'grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-[22px]';
/** Heads «Borclar» / «Gəlir–xərc · Sərmayə · Ziyan» (P:319, P:342). */
const HEAD = 'mb-[10px] text-[11px] font-bold tracking-[0.08em] text-subtle uppercase';
/** `fnC(false)` (P:8709): white, border, radius 14, padding 16px 18px. */
const CARD = 'block h-full rounded-card border border-border bg-surface px-[18px] py-4 pe-10';
/** The card's «i» (owner 2026-12-20, LT2): top end corner, above the link. */
const TIP = 'absolute top-4 end-[14px]';
const LABEL = 'block text-label font-medium text-muted';
/** No figure: hidden money, or no year. */
const NONE = '—';
const moneyOr = (value: number | undefined) => (value === undefined ? NONE : formatMoney(value));

type Line = { key: string; amount: string; dot: string; amountClass: string };
type Debt = {
  label: string;
  value: number | undefined;
  valueClass: string;
  to: string;
  /** The two bar parts (P:8743-8744): kənar, bağlararası; the app lays them out, the figures are the backend's. */
  parts: [number, number];
  seg1: string;
  lines: [Line, Line];
};

/**
 * The block row under the strip (map §4, §5): «Borclar» (B1 «Alacaq», B2 «Verəcək») and the four year cards, all from
 * `GET /v1/dashboard/summary` (the hero's read: one query, one retry). The prototype cards are `div`s Tab never reaches; here they are links (DS1-18).
 */
export function DebtsYearRow({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const summary = useDashboardSummaryQuery(farmId);

  if (summary.isError)
    return (
      <div data-testid="dashboard-blocks">
        <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
      </div>
    );
  if (summary.isPending)
    return (
      <div data-testid="dashboard-blocks" role="status" aria-live="polite" className={ROW}>
        <span className="sr-only">{t('common.states.loading')}</span>
        <Skeleton className="h-[216px] rounded-card" />
        <Skeleton className="h-[216px] rounded-card" />
      </div>
    );

  return (
    <div data-testid="dashboard-blocks" className={ROW}>
      <DebtCards summary={summary.data} />
      <YearCards summary={summary.data} />
    </div>
  );
}

function DebtCards({ summary: { receivable, payable } }: { summary: DashboardSummary }) {
  const { t } = useTranslation();
  const headId = useId();
  const kassa = `${MODULE_PATHS.finance}?tab=cash&section=`;
  const interLine = (amount: number | undefined): Line => ({
    key: t('dashboard.debts.interFarm'),
    amount: moneyOr(amount),
    dot: 'bg-disabled',
    amountClass: 'text-muted',
  });
  // The backend's sums (BR-110): the card is `grandTotal`, its lines and bar `total` (kənar) and `interFarm`.
  const cards: Debt[] = [
    {
      label: t('dashboard.debts.receivable'),
      value: receivable?.grandTotal,
      valueClass: 'text-info',
      to: `${kassa}receivable`,
      parts: [receivable?.total ?? 0, receivable?.interFarm ?? 0],
      seg1: 'bg-[#0284c7]',
      lines: [
        {
          key: t('dashboard.debts.receivableExternal', {
            nisye: moneyOr(receivable?.ofWhichNisye),
          }),
          amount: moneyOr(receivable?.total),
          dot: 'bg-[#0284c7]',
          amountClass: 'text-info',
        },
        interLine(receivable?.interFarm),
      ],
    },
    {
      label: t('dashboard.debts.payable'),
      value: payable?.grandTotal,
      valueClass: 'text-danger',
      to: `${kassa}payable`,
      parts: [payable?.total ?? 0, payable?.interFarm ?? 0],
      seg1: 'bg-notify',
      lines: [
        {
          key: t('dashboard.debts.payableExternal'),
          amount: moneyOr(payable?.total),
          dot: 'bg-notify',
          amountClass: 'text-danger',
        },
        interLine(payable?.interFarm),
      ],
    },
  ];

  return (
    <section aria-labelledby={headId} className="flex min-w-0 flex-col">
      <h2 id={headId} className={HEAD}>
        {t('dashboard.debts.title')}
      </h2>
      {/* LT2: one column below xl, so the two cards match the year cards' 2 × 2 height (no empty card space). */}
      <div className="grid flex-1 grid-cols-1 gap-3 md:gap-[14px] xl:grid-cols-2">
        {cards.map((card) => {
          const [p1, p2] = card.parts;
          // P:8743: round(part / (sum or 1) × 100) %; both 0 → an empty track.
          const share = (part: number) => `${Math.round((part / (p1 + p2 || 1)) * 100)}%`;
          return (
            <div key={card.label} className="relative">
              <ModuleLink module="finance" to={card.to} className={CARD}>
                <span className={LABEL}>{card.label}</span>
                <span
                  data-value
                  className={cn('mt-[5px] block text-[21px] font-bold tnum', card.valueClass)}
                >
                  {moneyOr(card.value)}
                </span>
                <span className="mt-[11px] flex h-1.5 overflow-hidden rounded bg-divider">
                  <span data-seg className={card.seg1} style={{ width: share(p1) }} />
                  <span data-seg className="bg-disabled" style={{ width: share(p2) }} />
                </span>
              </ModuleLink>
              {/* The kənar / bağlararası lines (the bar's legend) live in the «i» (LT2-12). */}
              <InfoTip className={TIP}>
                <span className="flex flex-col gap-[5px]">
                  {card.lines.map((line) => (
                    <span
                      key={line.key}
                      data-line
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="flex min-w-0 items-center gap-1.5 text-badge text-subtle">
                        <span
                          aria-hidden
                          className={cn('size-2 flex-none rounded-[3px]', line.dot)}
                        />
                        <span data-key className="truncate">
                          {line.key}
                        </span>
                      </span>
                      <span
                        data-amount
                        className={cn('flex-none text-compact font-bold tnum', line.amountClass)}
                      >
                        {line.amount}
                      </span>
                    </span>
                  ))}
                </span>
              </InfoTip>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function YearCards({ summary }: { summary: DashboardSummary }) {
  const { t } = useTranslation();
  const headId = useId();
  const tab = (name: string) => `${MODULE_PATHS.finance}?tab=${name}`;
  const year = summary.year ?? NONE;
  const cards = [
    {
      label: t('dashboard.year.income'),
      value: moneyOr(summary.income),
      sub: t('dashboard.year.incomeSub', { year }),
      valueClass: 'text-ink',
      to: tab('income'),
    },
    {
      label: t('dashboard.year.expenseShort'),
      value: moneyOr(summary.expense),
      sub: `${t('dashboard.year.expense')} · ${t('dashboard.year.expenseSub', { year })}`,
      valueClass: 'text-ink',
      to: tab('opex'),
    },
    {
      // The records over every year and «İlkin sərmayə» (BR-111).
      label: t('dashboard.year.capexShort'),
      value: moneyOr(summary.capexTotal),
      sub: [
        t('dashboard.year.capex'),
        t('dashboard.year.capexSub'),
        ...(summary.initialInvestment === undefined
          ? []
          : [t('dashboard.year.capexInitial', { amount: formatMoney(summary.initialInvestment) })]),
      ].join(' · '),
      valueClass: 'text-info',
      to: tab('capex'),
    },
    {
      // The year's Ziyan rows (BR-112); the count and the trees are not money, so they stay when the value is hidden.
      // Short label like the others (LT2): «Ziyan — {il}» wraps in a 4-up card, so the year goes into the «i».
      label: t('dashboard.year.loss'),
      value: moneyOr(summary.lossYear.value),
      sub: [
        ...(summary.year === null ? [] : [t('dashboard.year.lossYear', { year: summary.year })]),
        t('dashboard.year.lossCount', {
          n: formatNumber(summary.lossYear.count),
          trees: formatNumber(summary.lossYear.trees),
        }),
        t('dashboard.year.lossSub'),
      ].join(' · '),
      valueClass: 'text-warning',
      to: tab('write-offs'),
    },
  ];

  return (
    <section aria-labelledby={headId} className="flex min-w-0 flex-col">
      <h2 id={headId} className={HEAD}>
        {t('dashboard.year.title')}
      </h2>
      {/* Owner 2026-12-20 (LT2-14): without the sub lines the cards are short, so four in a row from xl. */}
      <div className="grid flex-1 grid-cols-2 gap-3 md:gap-[14px] xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="relative">
            <ModuleLink module="finance" to={card.to} className={CARD}>
              <span className={LABEL}>{card.label}</span>
              <span
                data-value
                className={cn('mt-[5px] block text-[20px] font-bold tnum', card.valueClass)}
              >
                {card.value}
              </span>
            </ModuleLink>
            <InfoTip className={TIP}>{card.sub}</InfoTip>
          </div>
        ))}
      </div>
    </section>
  );
}
