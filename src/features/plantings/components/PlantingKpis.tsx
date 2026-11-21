import { Map as MapIcon, Package, Trees } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { formatHectares, formatNumber, formatWeight } from '@/shared/lib/format';
import { ErrorState, Skeleton } from '@/shared/ui';
import { isNoRoute } from '../api/plantingsApi';
import { usePlantingKpisQuery } from '../api/usePlantingQueries';

function Kpi({
  icon,
  label,
  value,
  sub,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  sub: ReactNode;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="min-w-0 rounded-card border border-border bg-surface px-[14px] py-3"
    >
      <div className="flex items-center gap-[7px]">
        <span className="flex size-[26px] shrink-0 items-center justify-center rounded-chip bg-brand-50 text-brand-600">
          {icon}
        </span>
        <span className="text-badge leading-[1.3] font-semibold text-muted">{label}</span>
      </div>
      <div className="mt-1.5 text-[19px] font-bold text-ink tnum">{value}</div>
      <div className="mt-0.5 text-[11px] leading-[1.4] text-subtle">{sub}</div>
    </div>
  );
}

/**
 * KPI row (P:905-921, P:16687-16693): planted area, live trees and this season's harvest of the orchard, or of every
 * orchard when `farmId` is null. Every figure comes from `GET /v1/plantings/kpis` (AN-29, AN-30); nothing is summed here.
 * The backend has no such read yet (BR-39): its 404 / 422 leaves the three cards «—», another failure shows the error.
 */
export function PlantingKpis({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const kpis = usePlantingKpisQuery(farmId);
  // The orchard's own term; null = «Bütün bağlar» = the base term (owner Q128, Q137 a).
  const terms = termVars(useTerm(farmId ?? undefined));

  const noRoute = kpis.isError && isNoRoute(kpis.error);
  if (kpis.isError && !noRoute) {
    return (
      <div className="mb-[14px]">
        <ErrorState error={kpis.error} onRetry={() => void kpis.refetch()} />
      </div>
    );
  }
  const data = kpis.data;
  const value = (text: string | undefined) =>
    text ?? (noRoute ? '—' : <Skeleton className="my-1 h-5 w-16" />);
  const young = data?.harvestYoungGram ?? 0;
  return (
    <div className="mb-[14px] grid grid-cols-3 gap-2 md:gap-[14px]">
      <Kpi
        icon={<MapIcon aria-hidden className="size-[14px]" />}
        label={t('plantings.kpi.area')}
        value={value(data && t('land.kpi.hectares', { value: formatHectares(data.plantedAreaM2) }))}
        sub={data && t('plantings.kpi.areaSub', { count: data.plantedParcelCount, ...terms })}
      />
      <Kpi
        icon={<Trees aria-hidden className="size-[14px]" />}
        label={t('plantings.kpi.trees')}
        value={value(data && formatNumber(data.liveTrees))}
        sub={data && t('plantings.kpi.treesSub', { count: data.varietyCount })}
      />
      <Kpi
        icon={<Package aria-hidden className="size-[14px]" />}
        label={t('plantings.kpi.harvest')}
        value={value(
          data && (data.harvestMatureGram > 0 ? formatWeight(data.harvestMatureGram) : '—'),
        )}
        sub={
          data &&
          (young > 0
            ? t('plantings.kpi.harvestSubYoung', { value: formatWeight(young) })
            : t('plantings.kpi.harvestSub'))
        }
      />
    </div>
  );
}
