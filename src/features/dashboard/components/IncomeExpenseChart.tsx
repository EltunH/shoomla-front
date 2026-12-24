import { Fragment, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatMoney } from '@/shared/lib/format';
import { ErrorState, InfoTip, Skeleton } from '@/shared/ui';
import { useDashboardChartQuery } from '../api/dashboardApi';
import { formatAxisTick, formatK, niceStep } from '../chartFormat';
import type { DashboardChart } from '../schemas';

/** White, border, radius 14, padding 20 (P:355 / C:80). */
const CARD = 'min-w-0 rounded-card border border-border bg-surface p-5';
/** Month gap: 4px, phone 2px (C:228). */
const GAP = 'gap-0.5 md:gap-1';
/** The two figure rows above the bars: 9px / 700, line and height 11 (C:111-112). */
const FIGURE = 'h-[11px] text-[9px] leading-[11px] font-bold whitespace-nowrap tnum';
/** A bar: 44 % of the month, at most 14 px, rounded top (C:204-215). */
const BAR = 'w-[44%] max-w-[14px] rounded-t-[3px]';
/** A figure the backend does not give (the to-date net with no farm). */
const NONE = '—';
/** The svg's own units (C:102) and the bar scale (C:208, C:214). */
const VIEW_W = 1200;
const PLOT_H = 150;
const BAR_MAX = 58;
/** `Math.max(1, …)` of the bar scale (C:193-194): 1 ₼. */
const ONE_MANAT = 100;
const CURRENT_YEAR = new Date().getFullYear();

/**
 * «Gəlir və xərc · {il}», the owner's 05.11 card (`docs/design/changes/2026-11-05-dashboard-income-expense-chart.md`,
 * map §6): the year-to-date lines above, the month's income and expense bars below, all from
 * `GET /v1/dashboard/monthly-chart`. The axis step, the k-figures and the bar heights only scale the backend's figures
 * for the eye (C:13-15). Nothing in it is interactive (DS4-25).
 */
export function IncomeExpenseChart({
  farmId,
  seesMoney = true,
}: {
  farmId: string | null;
  seesMoney?: boolean;
}) {
  const { t } = useTranslation();
  const headId = useId();
  const chart = useDashboardChartQuery(farmId, seesMoney);

  const isMoneyHidden =
    !seesMoney || (chart.isError && isApiError(chart.error) && chart.error.status === 403);
  if (isMoneyHidden)
    return (
      <section data-testid="dashboard-chart" aria-labelledby={headId} className={CARD}>
        <h2 id={headId} className="text-card-title font-semibold">
          {t('dashboard.chart.title', { year: CURRENT_YEAR })}
        </h2>
        <p className="mt-3 text-body text-muted">{t('dashboard.chart.moneyHidden')}</p>
      </section>
    );
  if (chart.isError)
    return (
      <div data-testid="dashboard-chart" className={CARD}>
        <ErrorState error={chart.error} onRetry={() => void chart.refetch()} />
      </div>
    );
  if (chart.isPending)
    return (
      <div data-testid="dashboard-chart" role="status" aria-live="polite" className={CARD}>
        <span className="sr-only">{t('common.states.loading')}</span>
        <Skeleton className="h-[313px] rounded-card" />
      </div>
    );
  return <ChartCard chart={chart.data} />;
}

function ChartCard({ chart }: { chart: DashboardChart }) {
  const { t } = useTranslation();
  const headId = useId();
  const monthName = (month: string) =>
    t(`dashboard.chart.months.${month.slice(5, 7)}` as 'dashboard.chart.months.01');
  // The backend nulls every month after the farm's current one (DTO :3), so the months with a value are a prefix and
  // the last of them is the current month (C:132, C:153-159).
  const months = chart.months.map((month) => ({
    ...month,
    future: month.cumulativeIncome === null || month.cumulativeExpense === null,
  }));
  const past = months.filter((month) => !month.future);
  const current = past.at(-1);
  const cumIncome = current?.cumulativeIncome ?? 0;
  const cumExpense = current?.cumulativeExpense ?? 0;

  // Upper panel (C:160-188): three nice steps over the larger cumulative; Q659 b: an empty year shows «0» only.
  const top = Math.max(cumIncome, cumExpense);
  const step = niceStep(top);
  const axis = step * 3;
  const ticks = top > 0 ? [0, 1, 2, 3] : [0];
  const xOf = (index: number) => (index + 0.5) / 12;
  const line = (key: 'cumulativeIncome' | 'cumulativeExpense') =>
    past
      .map(
        (month, index) =>
          `${(xOf(index) * VIEW_W).toFixed(1)},${(PLOT_H - ((month[key] ?? 0) / axis) * PLOT_H).toFixed(1)}`,
      )
      .join(' ');
  const crossIndex = chart.crossMonth ? Number(chart.crossMonth.slice(5, 7)) - 1 : -1;

  // Lower panel (C:193-215): one scale for both bars, the largest month of either series, at least 1 ₼.
  const incomeMax = Math.max(ONE_MANAT, ...past.map((month) => month.income ?? 0));
  const expenseMax = Math.max(ONE_MANAT, ...past.map((month) => month.expense ?? 0));
  const scale = Math.max(incomeMax, expenseMax);
  const height = (value: number) => Math.max(2, Math.round((value / scale) * BAR_MAX));

  const net = chart.netToDate;
  const netClass =
    net === undefined || net === 0 ? 'text-ink-2' : net > 0 ? 'text-brand-700' : 'text-danger';

  return (
    <section data-testid="dashboard-chart" aria-labelledby={headId} className={CARD}>
      <div className="mb-[14px] flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-[3px]">
          <div className="flex items-center gap-1.5">
            <h2 id={headId} className="text-card-title font-semibold">
              {t('dashboard.chart.title', { year: chart.year ?? NONE })}
            </h2>
            <InfoTip>{t('dashboard.chart.sub')}</InfoTip>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <div className="text-body text-muted tnum">
            {t('dashboard.chart.net')}{' '}
            <span data-net className={cn('font-bold', netClass)}>
              {net === undefined ? NONE : formatMoney(net)}
            </span>
          </div>
          <div className="flex flex-wrap justify-end gap-[14px] text-label text-muted">
            <span data-legend className="flex items-center gap-1.5">
              <span aria-hidden className="h-[3px] w-[14px] rounded-[2px] bg-brand-600" />
              {t('dashboard.chart.income')}{' '}
              <b className="tnum text-brand-700">{formatK(cumIncome)}</b>
            </span>
            <span data-legend className="flex items-center gap-1.5">
              <span aria-hidden className="h-[3px] w-[14px] rounded-[2px] bg-[#fb923c]" />
              {t('dashboard.chart.expense')}{' '}
              <b className="tnum text-pending">{formatK(cumExpense)}</b>
            </span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-[34px_minmax(0,1fr)] gap-1.5">
        <div />
        <div className="relative h-[150px]">
          {ticks.map((tick) => {
            const bottom = `${(tick / 3) * 100}%`;
            return (
              <Fragment key={tick}>
                <div
                  data-tick-line
                  className={cn('absolute inset-x-0 h-px', tick ? 'bg-divider' : 'bg-border')}
                  style={{ bottom }}
                />
                <div
                  data-tick
                  className="absolute -start-10 w-[34px] translate-y-1/2 text-end text-caption text-subtle tnum"
                  style={{ bottom }}
                >
                  {formatAxisTick(tick * step, step)}
                </div>
              </Fragment>
            );
          })}
          {crossIndex >= 0 && (
            <>
              <div
                data-cross-line
                className="absolute inset-y-0 w-0 border-s-[1.5px] border-dashed border-brand-700"
                style={{ insetInlineStart: `${xOf(crossIndex) * 100}%` }}
              />
              {/* From İyl (index 6) the label sits before the line, else after it (C:239-242). */}
              <div
                data-cross-label
                data-side={crossIndex >= 6 ? 'before' : 'after'}
                className={cn(
                  'absolute bottom-1 rounded-[4px] bg-surface px-[5px] py-px text-[11px] font-semibold whitespace-nowrap text-brand-700',
                  crossIndex >= 6 ? '-ms-1.5 ltr:-translate-x-full rtl:translate-x-full' : 'ms-1.5',
                )}
                style={{ insetInlineStart: `${xOf(crossIndex) * 100}%` }}
              >
                {t('dashboard.chart.cross', { month: monthName(months[crossIndex]?.month ?? '') })}
              </div>
            </>
          )}
          {/* The months run with the text direction, so the lines flip with them in RTL. */}
          <svg
            aria-hidden
            viewBox={`0 0 ${VIEW_W} ${PLOT_H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible rtl:-scale-x-100"
          >
            <polyline
              data-series="expense"
              points={line('cumulativeExpense')}
              fill="none"
              stroke="#fb923c"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
            />
            <polyline
              data-series="income"
              points={line('cumulativeIncome')}
              fill="none"
              stroke="#16a34a"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div data-side className="pt-2 text-caption leading-[1.3] text-subtle">
          {t('dashboard.chart.monthly')}
        </div>
        <div
          data-panel
          className={cn(
            'relative flex h-[100px] items-end border-t border-dashed border-border pt-1.5',
            GAP,
          )}
        >
          {months.map((month) => {
            const income = month.income ?? 0;
            const expense = month.expense ?? 0;
            // C:202-203: no figure for a future or empty month; the phone keeps only the year's largest of each.
            const figure = (value: number, max: number) => ({
              text: month.future || value <= 0 ? '' : formatK(value),
              phone: value >= max ? '' : 'max-md:hidden',
            });
            const g = figure(income, incomeMax);
            const x = figure(expense, expenseMax);
            return (
              <div
                key={month.month}
                data-month
                // Q666 c: a future month has no tooltip (the backend gives it no figure).
                title={
                  month.future
                    ? undefined
                    : t('dashboard.chart.tip', {
                        month: monthName(month.month),
                        expense: formatMoney(expense),
                        income: formatMoney(income),
                      })
                }
                className="flex h-full min-w-0 flex-1 flex-col items-center"
              >
                <div className={cn(FIGURE, 'text-brand-700')}>
                  <span data-g className={g.phone}>
                    {g.text}
                  </span>
                </div>
                <div className={cn(FIGURE, 'text-pending')}>
                  <span data-x className={x.phone}>
                    {x.text}
                  </span>
                </div>
                <div className="mt-[3px] flex w-full flex-1 items-end justify-center gap-0.5">
                  <div
                    data-bar="income"
                    className={cn(BAR, month.future ? 'bg-divider' : 'bg-brand-600')}
                    style={{
                      height: `${month.future ? 2 : income > 0 ? height(income) : 0}px`,
                    }}
                  />
                  <div
                    data-bar="expense"
                    className={cn(BAR, month.future ? 'bg-divider' : 'bg-[#fb923c]')}
                    style={{ height: `${month.future ? 2 : height(expense)}px` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div />
        <div className={cn('flex', GAP)}>
          {months.map((month) => (
            <div key={month.month} className="flex min-w-0 flex-1 justify-center">
              <div
                data-month-label
                className={cn(
                  'text-center text-[10px] md:text-[11px]',
                  month.future
                    ? 'font-normal text-disabled'
                    : month === current
                      ? 'font-bold text-ink'
                      : 'font-normal text-ink-3',
                )}
              >
                {monthName(month.month)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
