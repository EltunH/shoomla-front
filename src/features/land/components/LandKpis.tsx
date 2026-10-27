import { Grid3x3, Ruler, Sprout, Trees } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { formatHectares, formatNumber } from '@/shared/lib/format';
import { ComingSoon, ErrorState, KpiCard, Skeleton } from '@/shared/ui';
import { useFarmRollupQuery } from '../api/useLandQueries';

const ICON = 'size-[15px]';

/**
 * KPI row from the backend orchard rollup (LAND_SPEC 2.1). «Bağ» and the tenure split are prototype cards without
 * a backend figure yet (L-31), shown as «tezliklə» (owner answer Q17); planted trees wait for L-5.
 */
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
    <div className="mb-[14px] grid grid-cols-2 gap-3 md:grid-cols-5">
      <ComingSoon className="*:flex-1">
        <KpiCard
          icon={<Trees aria-hidden className={ICON} />}
          label={t('land.kpi.orchards')}
          value="—"
        />
      </ComingSoon>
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
      <ComingSoon className="*:flex-1">
        <div className="rounded-[13px] border border-border bg-surface px-[15px] py-[13px]">
          <p className="mb-2 text-badge font-medium text-muted">{t('land.kpi.tenure')}</p>
          <div className="mb-[7px] h-[9px] rounded-[5px] bg-divider" />
          {/* Visible caption; ComingSoon already gives screen readers the same word. */}
          <p aria-hidden className="text-[11px] font-semibold text-subtle">
            {t('common.soon')}
          </p>
        </div>
      </ComingSoon>
    </div>
  );
}
