import { AlarmClock, HandCoins, TrendingDown, Users, Wrench, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useBelowNormWindow } from '@/features/alerts';
import { MODULE_PATHS, type ModuleId } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { formatMoney, formatNumber } from '@/shared/lib/format';
import { ErrorState, Skeleton } from '@/shared/ui';
import { useDashboardSignalsQuery } from '../api/dashboardApi';
import { ModuleLink } from './ModuleLink';

/** Row (P:302): flex gap 10 wrap, stretch, pb 16, border-bottom, margin 4px 0 20px. */
const ROW = 'mt-1 mb-5 flex flex-wrap items-stretch gap-[10px] border-b border-border pb-4';
/** An amount the backend leaves out without the money right. */
const NONE = '—';

type Signal = {
  id: string;
  icon: LucideIcon;
  label: string;
  value: string;
  on: boolean;
  /** S5 with days (P:14377, P:14385): green icon, dark value; never amber. */
  info?: boolean;
  module: ModuleId;
  to: string;
  state?: unknown;
};

/**
 * The signal strip (map §3, P:302-316, P:14345-14387): S0 «BU GÜN işçi ödəniş günüdür» on a pay day, S1 .. S5 from
 * `/dashboard/signals`. The `on` ones first as amber cards, then the rest as grey chips, each in list order. Every
 * figure is the backend's; the prototype's `div`s are links here (keyboard, DS2 deviation as DS1-18).
 */
export function SignalStrip({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const normWindow = useBelowNormWindow(farmId);
  const signals = useDashboardSignalsQuery(farmId, normWindow.days, normWindow.ready);
  const label = t('dashboard.signals.region');

  if (signals.isError)
    return (
      <section aria-label={label} className={ROW}>
        <div className="w-full">
          <ErrorState error={signals.error} onRetry={() => void signals.refetch()} />
        </div>
      </section>
    );
  if (!signals.data)
    return (
      <section aria-label={label} className={ROW}>
        <span role="status" aria-live="polite" className="sr-only">
          {t('common.states.loading')}
        </span>
        {[0, 1, 2, 3, 4].map((index) => (
          <Skeleton key={index} className="h-[33px] w-[180px] rounded-full" />
        ))}
      </section>
    );

  const { employeeDebt, todayWages, overdueReceivables, belowNorm, serviceDue, attendanceMonth } =
    signals.data;
  // Off signals are not shown (LT2): their value stays empty; the key stays for the tests that check it is gone.
  const cash = `${MODULE_PATHS.finance}?tab=cash`;
  const list: Signal[] = [];
  // S0 exists only on a pay day and is then always amber (P:14372); left out for a reader without money.
  if (todayWages && todayWages.groupCount > 0)
    list.push({
      id: 's0',
      icon: HandCoins,
      label: t('dashboard.signals.payday'),
      value: t('dashboard.signals.paydayValue', {
        amount: formatMoney(todayWages.total),
        count: formatNumber(todayWages.groupCount),
      }),
      on: true,
      module: 'finance',
      to: cash,
    });
  // S1 only for a reader who sees money (the backend leaves the field out otherwise).
  if (employeeDebt)
    list.push({
      id: 's1',
      icon: Users,
      label: t('dashboard.signals.employeeDebt'),
      // The sum alone (owner 2026-12-20, LT2 drops the «nəfər/briqada» count).
      value: employeeDebt.on ? formatMoney(employeeDebt.amount) : '',
      on: employeeDebt.on,
      // Kassa › «Verəcək — kənar» on the rows behind `employeeDebt` (`kbSec apK`, `apType`, P:14373): the salaried
      // «İşçi» and the day-wage «İşçi / briqada», the prototype's one type (P:8325), so the list adds up to the figure.
      module: 'finance',
      to: `${cash}&section=payable&type=EMPLOYEE,WORKER`,
    });
  list.push(
    {
      id: 's2',
      icon: AlarmClock,
      label: t('dashboard.signals.overdue'),
      value: overdueReceivables.on
        ? t('dashboard.signals.overdueValue', {
            amount:
              overdueReceivables.amountOpen === undefined
                ? NONE
                : formatMoney(overdueReceivables.amountOpen),
            count: formatNumber(overdueReceivables.partyCount),
          })
        : '',
      on: overdueReceivables.on,
      // `kbSec today` (P:14374).
      module: 'finance',
      to: cash,
    },
    {
      id: 's3',
      icon: TrendingDown,
      // The window the backend used (P:14351-14354): none for every day or farms that differ, «bu gün» for 1, «son N gün» above.
      label:
        belowNorm.days === 0 || belowNorm.days === null
          ? t('dashboard.signals.belowNorm')
          : belowNorm.days === 1
            ? t('dashboard.signals.belowNormToday')
            : t('dashboard.signals.belowNormDays', { days: belowNorm.days }),
      value: belowNorm.on
        ? t('dashboard.signals.belowNormValue', { count: formatNumber(belowNorm.count) })
        : '',
      on: belowNorm.on,
      // The journal with the «Norma altı» status (`fwStatusFilter '__norm'`, P:14375).
      module: 'fieldWork',
      to: MODULE_PATHS.fieldWork,
      state: { journalStatus: 'BELOW_NORM' },
    },
    {
      id: 's4',
      icon: Wrench,
      label: t('dashboard.signals.serviceDue'),
      value: serviceDue.on
        ? t('dashboard.signals.serviceDueValue', { count: formatNumber(serviceDue.machineCount) })
        : '',
      on: serviceDue.on,
      // Opens Texnika (group TX), as the alerts' machine_service_due.
      module: 'machinery',
      to: MODULE_PATHS.machinery,
    },
  );
  // S5 only for a reader of the tabel (the backend leaves the field out otherwise).
  if (attendanceMonth) {
    const hasDays = attendanceMonth.workerDays > 0;
    list.push({
      id: 's5',
      icon: Users,
      label: t('dashboard.signals.attendance'),
      value: hasDays
        ? t('dashboard.signals.attendanceValue', {
            total: formatNumber(attendanceMonth.workerDays),
            crew: formatNumber(attendanceMonth.crewHeadDays),
            staff: formatNumber(attendanceMonth.staffDays),
          })
        : '',
      on: false,
      info: hasDays,
      // «Davamiyyət tabeli» on the backend's month (`davAy`, P:14377).
      module: 'fieldWork',
      to: MODULE_PATHS.fieldWork,
      state: { attendanceMonth: attendanceMonth.month },
    });
  }
  // Owner 2026-12-20 (LT2): the off signals leave no chip; the S5 chip stays only with figures. One muted line says the
  // rest are clear.
  const shown = list.filter((item) => item.on || item.info);
  const ordered = [...shown.filter((item) => item.on), ...shown.filter((item) => !item.on)];
  const allClear = shown.length < list.length;

  return (
    <section aria-label={label} className={ROW}>
      {ordered.map((item) => {
        const Icon = item.icon;
        return item.on ? (
          <ModuleLink
            key={item.id}
            module={item.module}
            to={item.to}
            state={item.state}
            data-signal="card"
            className="flex min-w-[200px] flex-1 items-center gap-[11px] rounded-[12px] border border-warning-border bg-warning-tint px-4 py-[13px] text-start"
          >
            <Icon aria-hidden className="size-[17px] shrink-0 text-warning" />
            <span className="min-w-0">
              <span data-label className="block text-[11px] font-semibold text-subtle">
                {item.label}
              </span>
              <span data-value className="block text-control font-bold text-warning-strong tnum">
                {item.value}
              </span>
            </span>
          </ModuleLink>
        ) : (
          <ModuleLink
            key={item.id}
            module={item.module}
            to={item.to}
            state={item.state}
            data-signal="chip"
            data-info={item.info ? 'true' : 'false'}
            className="inline-flex items-center gap-[7px] self-center rounded-full border border-border bg-canvas px-[13px] py-2"
          >
            <Icon
              aria-hidden
              className={cn('size-[14px] shrink-0', item.info ? 'text-brand-600' : 'text-subtle')}
            />
            <span data-label className="text-label font-semibold whitespace-nowrap text-muted">
              {item.label}
            </span>
            <span
              data-value
              className={cn('text-label font-bold tnum', item.info ? 'text-ink' : 'text-subtle')}
            >
              {item.value}
            </span>
          </ModuleLink>
        );
      })}
      {allClear && (
        <span data-clear className="self-center text-label text-subtle max-md:w-full">
          {t(
            shown.some((item) => item.on)
              ? 'dashboard.signals.othersNone'
              : 'dashboard.signals.allNone',
          )}
        </span>
      )}
    </section>
  );
}
