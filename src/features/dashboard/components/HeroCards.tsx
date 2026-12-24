import { useTranslation } from 'react-i18next';
import { MODULE_PATHS } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { formatMoney } from '@/shared/lib/format';
import { ErrorState, InfoTip, Skeleton } from '@/shared/ui';
import { useDashboardSummaryQuery } from '../api/dashboardApi';
import { ModuleLink } from './ModuleLink';

const NONE = '—';
/** Grid `R.moneyRow` (P:8553): three columns gap 14 mb 20; phone one column gap 12 mb 16. */
const ROW = 'mb-4 grid grid-cols-1 gap-3 md:mb-5 md:grid-cols-3 md:gap-[14px]';

type Hero = {
  label: string;
  sub: string;
  /** Undefined for a reader without «Pul məbləğlərini görür»: «—». */
  value: number | undefined;
  to: string;
  green: boolean;
};

/**
 * The three hero cards (P:293-301, P:8724-8731, map §2): «Əldə olan pul», «Olacaq pul», «Mənfəət — {il}», each the
 * backend's figure. The prototype cards are `div`s Tab never reaches; here they are links (DS1-18, accessibility).
 */
export function HeroCards({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const summary = useDashboardSummaryQuery(farmId);

  if (summary.isError)
    return (
      <div className="mb-4 md:mb-5">
        <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
      </div>
    );
  if (summary.isPending)
    return (
      <div role="status" aria-live="polite" className={ROW}>
        <span className="sr-only">{t('common.states.loading')}</span>
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-[100px] rounded-card" />
        ))}
      </div>
    );

  const { cash, expected, profit, year } = summary.data;
  const cashTab = `${MODULE_PATHS.finance}?tab=cash`;
  const heroes: Hero[] = [
    {
      label: t('dashboard.hero.cash'),
      sub: t('dashboard.hero.cashSub'),
      value: cash,
      to: cashTab,
      green: true,
    },
    {
      label: t('dashboard.hero.expected'),
      sub: t('dashboard.hero.expectedSub'),
      value: expected,
      to: cashTab,
      green: true,
    },
    {
      // A null year (no farm) has no « — {il}».
      label: year === null ? t('dashboard.hero.profit') : t('dashboard.hero.profitYear', { year }),
      sub: t('dashboard.hero.profitSub'),
      value: profit,
      to: MODULE_PATHS.finance,
      green: false,
    },
  ];

  return (
    <div className={ROW}>
      {heroes.map((hero) => {
        // The sign only picks the colours (P:8730-8731); the figure is the backend's.
        const isNegative = hero.value !== undefined && hero.value < 0;
        // The caption sits in the «i» (owner 2026-12-20, LT2); it stays outside the link (no button in a link).
        return (
          <div key={hero.label} className="relative">
            <ModuleLink
              module="finance"
              to={hero.to}
              className={cn(
                'block h-full rounded-card px-4 py-[14px] pe-10 md:px-[18px] md:py-4 md:pe-10',
                hero.green && !isNegative
                  ? 'border-[1.5px] border-brand-400 bg-brand-50'
                  : 'border border-border bg-surface',
              )}
            >
              <span className="block text-label font-semibold text-muted">{hero.label}</span>
              <span
                data-value
                className={cn(
                  'mt-1.5 block text-[26px] font-bold tracking-[-0.6px] tnum md:text-[30px]',
                  isNegative ? 'text-danger' : 'text-brand-700',
                )}
              >
                {hero.value === undefined ? NONE : formatMoney(hero.value)}
              </span>
            </ModuleLink>
            <InfoTip className="absolute top-[14px] end-3 md:top-4 md:end-[14px]">
              {hero.sub}
            </InfoTip>
          </div>
        );
      })}
    </div>
  );
}
