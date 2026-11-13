import { Grid3x3, Ruler, Sprout, Trees } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { formatHectares, formatNumber } from '@/shared/lib/format';
import { ErrorState, KpiCard, kpiCardClasses, Skeleton } from '@/shared/ui';
import { useFarmRollupQuery, useOrgRollupQuery } from '../api/useLandQueries';
import { treesBreakable } from '../format';

const ICON = 'size-[15px]';

/**
 * KPI row from the backend orchard rollup (LAND_SPEC 2.1, P:759-775): «Bağ», kvartals, area, capacity and the tenure
 * split (AN-158). Every figure is the backend's; planted trees wait for L-5. `farmId` null = «Bütün bağlar»: the same
 * figures over every orchard, one backend read (AN-22).
 */
export function LandKpis({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const { level2 } = useTerm();
  const farm = useFarmRollupQuery(farmId ?? '', farmId !== null);
  const org = useOrgRollupQuery(farmId === null);
  const rollup = farmId === null ? org : farm;

  if (rollup.isError) {
    return (
      <div className="mb-[14px]">
        <ErrorState error={rollup.error} onRetry={() => void rollup.refetch()} />
      </div>
    );
  }
  if (rollup.isPending) return <Skeleton className="mb-[14px] h-[62px]" />;

  const { parcelCount, areaM2, treeCount, orchardCount, ownedPercent, leasedPercent } = rollup.data;
  return (
    <div className="mb-[14px] grid grid-cols-2 gap-3 md:grid-cols-5">
      <KpiCard
        icon={<Trees aria-hidden className={ICON} />}
        label={t('land.kpi.orchards')}
        value={formatNumber(orchardCount)}
      />
      <KpiCard
        icon={<Grid3x3 aria-hidden className={ICON} />}
        label={level2}
        value={formatNumber(parcelCount)}
      />
      <KpiCard
        icon={<Ruler aria-hidden className={ICON} />}
        label={t('land.kpi.area')}
        value={t('land.kpi.hectares', { value: formatHectares(areaM2) })}
      />
      <KpiCard
        icon={<Sprout aria-hidden className={ICON} />}
        label={t('land.kpi.capacity')}
        value={treesBreakable(treeCount)}
        hint={t('land.capacityHint')}
      />
      <div className={kpiCardClasses}>
        <p className="mb-2 text-badge font-medium text-muted">{t('land.kpi.tenure')}</p>
        {/* The caption below carries the same figures as text. */}
        <div aria-hidden className="mb-[7px] flex h-[9px] overflow-hidden rounded-[5px] bg-divider">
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
        <p className="text-[11px] font-semibold text-subtle tnum">
          {t('land.kpi.tenureSplit', { owned: ownedPercent, leased: leasedPercent })}
        </p>
      </div>
    </div>
  );
}
