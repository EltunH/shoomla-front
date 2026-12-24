import { Grid3x3, Ruler, Sprout, Trees } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { formatHectares, formatNumber } from '@/shared/lib/format';
import { ErrorState, KpiCard, kpiCardClasses, Skeleton } from '@/shared/ui';
import { useFarmRollupQuery } from '../api/useLandQueries';
import { treesBreakable } from '../format';

const ICON = 'size-[15px]';

/** A figure the backend does not send reads «—» (owner Q494 a). */
const orDash = (value: number | undefined, format: (value: number) => string) =>
  value === undefined ? '—' : format(value);

/**
 * KPI row from the backend orchard rollup (LAND_SPEC 2.1, P:759-775): «Bağ», kvartals, area, the planted live trees
 * (AN-274, owner Q394 b: no capacity here) and the tenure split (AN-158), the owned share of the backend's two areas in
 * whole percent; without an area «—» and no bar. `farmId` null = «Bütün bağlar»: the backend has no figures over every
 * orchard (request R-1 of slice B1), so every cell reads «—» and nothing is asked.
 */
export function LandKpis({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const { level2 } = useTerm();
  const rollup = useFarmRollupQuery(farmId ?? '', farmId !== null);

  if (rollup.isError) {
    return (
      <div className="mb-[14px]">
        <ErrorState error={rollup.error} onRetry={() => void rollup.refetch()} />
      </div>
    );
  }
  if (rollup.isPending && farmId !== null) return <Skeleton className="mb-[14px] h-[62px]" />;

  const { parcelCount, areaM2, liveTreeCount, ownedAreaM2 = 0 } = rollup.data ?? {};
  // Orchards with an active parcel (`bagIdsL`, P:10596): one orchard chosen is that one or none.
  const orchardCount = parcelCount === undefined ? undefined : Math.min(parcelCount, 1);
  const hasSplit = areaM2 !== undefined && areaM2 > 0;
  const ownedPercent = hasSplit ? Math.round((ownedAreaM2 / areaM2) * 100) : 0;
  const leasedPercent = 100 - ownedPercent;
  return (
    <div className="mb-[14px] grid grid-cols-2 gap-3 md:grid-cols-5">
      <KpiCard
        icon={<Trees aria-hidden className={ICON} />}
        label={t('land.kpi.orchards')}
        value={orDash(orchardCount, formatNumber)}
      />
      <KpiCard
        icon={<Grid3x3 aria-hidden className={ICON} />}
        label={level2}
        value={orDash(parcelCount, formatNumber)}
      />
      <KpiCard
        icon={<Ruler aria-hidden className={ICON} />}
        label={t('land.kpi.area')}
        value={orDash(areaM2, (value) => t('land.kpi.hectares', { value: formatHectares(value) }))}
      />
      <KpiCard
        icon={<Sprout aria-hidden className={ICON} />}
        label={t('land.kpi.trees')}
        value={orDash(liveTreeCount, treesBreakable)}
      />
      {/* The 5th card would sit alone in the phone's 2-column row: it spans both (LT). */}
      <div className={`${kpiCardClasses} col-span-2 md:col-span-1`}>
        <p className="mb-2 text-badge font-medium text-muted">{t('land.kpi.tenure')}</p>
        {/* The caption below carries the same figures as text. */}
        {hasSplit && (
          <div
            aria-hidden
            className="mb-[7px] flex h-[9px] overflow-hidden rounded-[5px] bg-divider"
          >
            <div
              data-testid="tenure-own"
              className="bg-brand-600"
              style={{ width: `${ownedPercent}%` }}
            />
            <div
              data-testid="tenure-lease"
              className="bg-info-bar"
              style={{ width: `${leasedPercent}%` }}
            />
          </div>
        )}
        <p className="text-[11px] font-semibold text-subtle tnum">
          {hasSplit
            ? t('land.kpi.tenureSplit', { owned: ownedPercent, leased: leasedPercent })
            : '—'}
        </p>
      </div>
    </div>
  );
}
