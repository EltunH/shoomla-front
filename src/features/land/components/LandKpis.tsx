import { Grid3x3, Ruler, Sprout, Trees } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { isApiError } from '@/shared/api';
import { formatHectares, formatNumber } from '@/shared/lib/format';
import { ErrorState, KpiCard, kpiCardClasses, Skeleton } from '@/shared/ui';
import { useFarmRollupQuery, useOrgRollupQuery } from '../api/useLandQueries';
import { treesBreakable } from '../format';

const ICON = 'size-[15px]';

/** A figure the backend does not send (yet) reads «—» (owner Q494 a). */
const orDash = (value: number | undefined, format: (value: number) => string) =>
  value === undefined ? '—' : format(value);

/**
 * KPI row from the backend orchard rollup (LAND_SPEC 2.1, P:759-775): «Bağ», kvartals, area, the planted live trees
 * (AN-274, owner Q394 b: no capacity here) and the tenure split (AN-158). Every figure is the backend's; the ones
 * `FarmResponseDTO` lacks (BR-39) read «—», the split then without its bar (BW8e1). `farmId` null = «Bütün bağlar»:
 * the same figures over every orchard, one read of a route the backend lacks (AN-22, BR-39): its 404 / 422 leaves every
 * cell «—», any other failure shows the error.
 */
export function LandKpis({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const { level2 } = useTerm();
  const farm = useFarmRollupQuery(farmId ?? '', farmId !== null);
  const org = useOrgRollupQuery(farmId === null);
  const rollup = farmId === null ? org : farm;
  const noRoute =
    farmId === null &&
    isApiError(org.error) &&
    (org.error.status === 404 || org.error.status === 422);

  if (rollup.isError && !noRoute) {
    return (
      <div className="mb-[14px]">
        <ErrorState error={rollup.error} onRetry={() => void rollup.refetch()} />
      </div>
    );
  }
  if (rollup.isPending && !noRoute) return <Skeleton className="mb-[14px] h-[62px]" />;

  const { parcelCount, areaM2, liveTreeCount, orchardCount, ownedPercent, leasedPercent } =
    rollup.data ?? {};
  const hasSplit = ownedPercent !== undefined && leasedPercent !== undefined;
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
