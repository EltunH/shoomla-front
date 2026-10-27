import { Grid3x3, Ruler, Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { formatHectares, formatNumber } from '@/shared/lib/format';
import { ErrorState, KpiCard, Skeleton } from '@/shared/ui';
import { useFarmRollupQuery } from '../api/useLandQueries';

const ICON = 'size-4';

/** KPI row from the backend orchard rollup (LAND_SPEC 2.1). Tenure split and planted trees wait for L-31 / L-5. */
export function LandKpis({ farmId }: { farmId: string }) {
  const { t } = useTranslation();
  const { level2 } = useTerm();
  const rollup = useFarmRollupQuery(farmId);

  if (rollup.isError) {
    return (
      <div className="mb-[14px]">
        <ErrorState error={rollup.error} onRetry={() => void rollup.refetch()} />
      </div>
    );
  }
  if (rollup.isPending) return <Skeleton className="mb-[14px] h-[62px]" />;

  const { parcelCount, areaM2, treeCount } = rollup.data;
  return (
    <div className="mb-[14px] grid grid-cols-2 gap-[10px] md:grid-cols-3">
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
        value={formatNumber(treeCount)}
        hint={t('land.capacityHint')}
      />
    </div>
  );
}
