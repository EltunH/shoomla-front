import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProductName } from '@/features/land';
import { formatDate } from '@/shared/lib/format';
import { ErrorState, Skeleton } from '@/shared/ui';
import { plantingKeys, plantingsApi } from '../api/plantingsApi';
import { useSeasonStatusQuery, useSeasonsQuery } from '../api/usePlantingQueries';
import { seasonStatusText } from '../format';
import type { Season } from '../types';
import { SeasonsPanel, type SeasonFarm } from './SeasonsPanel';

function SeasonCard({ farmId, farmName, season }: SeasonFarm & { season: Season }) {
  const { t } = useTranslation();
  const productName = useProductName(farmId);
  const status = useSeasonStatusQuery(farmId, season.id);
  return (
    <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5 rounded-[11px] border border-brand-200 bg-brand-50 px-3 py-[9px]">
      <p className="truncate text-compact font-bold text-ink tnum">
        {t('plantings.season.open', {
          farm: farmName,
          product: productName(season.productId, season.productName),
          start: formatDate(season.startOn),
        })}
      </p>
      <p className="text-badge text-ink-3">
        {status.data ? seasonStatusText(status.data, t) : t('plantings.season.statusOpen')}
      </p>
    </div>
  );
}

/** One orchard's open-season cards, in the shared strip. */
function FarmSeasonCards(farm: SeasonFarm) {
  const seasons = useSeasonsQuery(farm.farmId);
  if (seasons.isPending) return <Skeleton className="h-[52px] flex-[1_1_220px]" />;
  if (seasons.isError) {
    return <ErrorState error={seasons.error} onRetry={() => void seasons.refetch()} />;
  }
  return seasons.data
    .filter((season) => season.status === 'OPEN')
    .map((season) => <SeasonCard key={season.id} {...farm} season={season} />);
}

/**
 * Season strip V2 (P:923-933): one card per open (orchard, product) season with its «N/M sort bitdi» state (AN-43),
 * for one orchard or, in «Bütün bağlar», every orchard (P:14420); «İdarə et ›» opens the «Sezonlar» panel V3.
 */
export function SeasonStrip({ farms, canManage }: { farms: SeasonFarm[]; canManage: boolean }) {
  const { t } = useTranslation();
  const [isPanelOpen, setPanelOpen] = useState(false);
  // Same reads as the cards: the strip and «İdarə et ›» show only when an open season exists (P:923, P:14480).
  const seasons = useQueries({
    queries: farms.map((farm) => ({
      queryKey: plantingKeys.seasons(farm.farmId),
      queryFn: ({ signal }: { signal: AbortSignal }) => plantingsApi.seasons(farm.farmId, signal),
    })),
  });
  const isSettled = seasons.every((query) => !query.isPending);
  const hasOpen = seasons.some((query) => query.data?.some((season) => season.status === 'OPEN'));
  if (isSettled && !hasOpen && !seasons.some((query) => query.isError)) return null;
  return (
    <>
      <div className="mb-[14px] flex flex-wrap items-stretch gap-2">
        {farms.map((farm) => (
          <FarmSeasonCards key={farm.farmId} {...farm} />
        ))}
        <button
          type="button"
          onClick={() => setPanelOpen(!isPanelOpen)}
          aria-expanded={isPanelOpen}
          className="min-h-11 flex-none rounded-[11px] border border-brand-200 bg-surface px-4 py-2 text-compact font-bold text-brand-700 hover:bg-brand-50"
        >
          {isPanelOpen ? t('plantings.season.hide') : t('plantings.season.manage')}
        </button>
      </div>
      {isPanelOpen && <SeasonsPanel farms={farms} canManage={canManage} />}
    </>
  );
}
