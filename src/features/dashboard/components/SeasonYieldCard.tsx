import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { useVarietyNames } from '@/features/plantings';
import { formatKgOneDecimal, formatWeight } from '@/shared/lib/format';
import { ErrorState, InfoTip, Skeleton } from '@/shared/ui';
import { useSeasonYieldQuery } from '../api/dashboardApi';
import type { DashboardSeasonYield } from '../schemas';

/** White, border, radius 14, padding 20 (P:397). */
const CARD = 'min-w-0 rounded-card border border-border bg-surface p-5';
/** The card shows the first 7 rows of the backend's order (P:8801). */
const ROWS_SHOWN = 7;
/** A figure the backend does not give yet (the total and the shares, AN-342). */
const NONE = '—';

/**
 * «Bu mövsüm yığım — fakt» (map §7, P:397-417): each farm's current season's harvest by variety from
 * `GET /v1/dashboard/season-yield`, in the backend's order. The bar only scales a row's grams to the first row's for
 * the eye (P:8808, as the chart bars). Nothing in it is interactive (DS5-15).
 */
export function SeasonYieldCard({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const answer = useSeasonYieldQuery(farmId);

  if (answer.isError)
    return (
      <div data-testid="dashboard-yield" className={CARD}>
        <ErrorState error={answer.error} onRetry={() => void answer.refetch()} />
      </div>
    );
  if (answer.isPending)
    return (
      <div data-testid="dashboard-yield" role="status" aria-live="polite" className={CARD}>
        <span className="sr-only">{t('common.states.loading')}</span>
        <Skeleton className="h-[313px] rounded-card" />
      </div>
    );
  return <YieldBody answer={answer.data} />;
}

function YieldBody({ answer }: { answer: DashboardSeasonYield }) {
  const { t } = useTranslation();
  const headId = useId();
  const varietyName = useVarietyNames([...new Set(answer.items.map((row) => row.farmId))]);
  const rows = answer.items.slice(0, ROWS_SHOWN);
  const max = rows[0]?.harvestGram ?? 0;

  return (
    <section data-testid="dashboard-yield" aria-labelledby={headId} className={CARD}>
      <div className="mb-[14px] flex items-baseline justify-between gap-2.5">
        <span className="flex items-center gap-1.5">
          <h2 id={headId} className="text-card-title font-semibold">
            {t('dashboard.yield.title')}
          </h2>
          <InfoTip>{t('dashboard.yield.sub')}</InfoTip>
        </span>
        {rows.length > 0 && (
          <span data-total className="text-body font-semibold whitespace-nowrap text-ink-2 tnum">
            {answer.totalGram === undefined
              ? NONE
              : formatWeight(answer.totalGram, { exactKg: true })}
          </span>
        )}
      </div>
      {rows.length === 0 ? (
        <div data-empty className="py-5 text-center text-compact leading-[1.6] text-muted">
          {t('dashboard.yield.emptyTitle')}
          <br />
          {t('dashboard.yield.emptyText')}
        </div>
      ) : (
        rows.map((row) => (
          <div
            key={`${row.farmId}|${row.seasonId}|${row.varietyId}`}
            data-yield-row
            className="mb-[15px]"
          >
            <div className="mb-1.5 flex justify-between gap-2 text-body">
              <span data-name className="font-medium text-ink-2">
                {varietyName(row.varietyId, row.varietyName)}
              </span>
              <span data-figure className="font-semibold whitespace-nowrap text-ink-2 tnum">
                {formatKgOneDecimal(row.harvestGram)}
                <span className="font-normal text-subtle">
                  {' · '}
                  {row.sharePct === undefined ? NONE : `${String(row.sharePct)}%`}
                </span>
              </span>
            </div>
            <div className="h-[9px] overflow-hidden rounded-[6px] bg-divider">
              <div
                data-fill
                className="h-full rounded-[6px] bg-brand-600"
                style={{
                  width: `${String(Math.max(2, Math.round((row.harvestGram / max) * 100)))}%`,
                }}
              />
            </div>
          </div>
        ))
      )}
    </section>
  );
}
