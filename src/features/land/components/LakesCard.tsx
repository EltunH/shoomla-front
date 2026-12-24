import { useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { Waves } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { termVars, useTerm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';
import { MODULE_PATHS } from '@/shared/config/routes';
import { Card, ErrorState, Skeleton } from '@/shared/ui';
import { allParcelsQueryOptions, lakesQueryOptions } from '../api/useLandQueries';
import { useParcelLabel } from '../hooks/useParcelLabel';
import { useProductName } from '../hooks/useProductName';
import type { Lake } from '../types';

/** A lake's served kvartals as the irrigation read answers them (`/v1/irrigation/lakes`, AN-321). */
type LakeServed = { lakeId: string; parcelIds: string[] };

/**
 * The irrigation module's lake water read, handed in by the page layer (like the plantings slots), so land and
 * irrigation do not import each other in a cycle. Absent: the role does not read the irrigation module («Suvarır: —»).
 */
export type LakeWaterSlot = (farmId: string) => {
  queryKey: readonly unknown[];
  queryFn: (context: { signal: AbortSignal }) => Promise<LakeServed[]>;
};

/** The irrigation lake card's stage colours (P:10313 `_lkSt`; map §8: Aktiv green, Tikilir amber, Plan grey). */
const STATUS_TONE = {
  ACTIVE: 'bg-brand-50 text-brand-700',
  UNDER_CONSTRUCTION: 'bg-warning-tint text-warning',
  PLANNED: 'bg-divider text-ink-3',
} as const;

/**
 * «Göllər & Suvarma» card under the land screens (P:840-900, map Land Orchards Logic §8): a read-only tile per live lake
 * of the scope (one orchard, or every orchard of «Bütün bağlar», P:10582); the lakes are managed in the irrigation
 * module.
 */
export function LakesCard({
  farmIds,
  lakeWater,
}: {
  farmIds: string[];
  lakeWater?: LakeWaterSlot;
}) {
  const { t } = useTranslation();
  const queries = useQueries({ queries: farmIds.map((farmId) => lakesQueryOptions(farmId)) });
  const water = useQueries({
    queries: lakeWater ? farmIds.map((farmId) => lakeWater(farmId)) : [],
  });
  const failed = queries.filter((query) => query.isError);
  const isPending = queries.some((query) => query.isPending);
  // Archived lakes are kept for history only (map §8: non-archived lakes).
  const lakes = queries.flatMap((query) => query.data ?? []).filter((lake) => lake.active);
  const waterOf = (lake: Lake) => water[farmIds.indexOf(lake.farmId)];

  return (
    <Card className="mt-[18px]">
      <div className="flex items-center gap-[9px] border-b border-divider px-5 py-[15px]">
        <Waves aria-hidden className="size-[18px] shrink-0 text-info-accent" />
        <h2 className="text-card-title font-semibold text-ink">{t('land.lakes.title')}</h2>
        {/* Only for a role with the irrigation module, as «Bu sezon su» (owner Q115 b). */}
        {lakeWater && (
          <Link
            to={MODULE_PATHS.irrigation}
            className="ms-auto flex min-h-9 items-center rounded-lg border border-info-border bg-info-tint px-3 text-label font-bold text-info hover:bg-info-soft"
          >
            {t('land.lakes.link')}
          </Link>
        )}
      </div>
      <div className="px-5 py-4 text-compact text-ink-3">
        {failed[0] ? (
          <ErrorState
            error={failed[0].error}
            onRetry={() => failed.forEach((query) => void query.refetch())}
          />
        ) : isPending ? (
          <Skeleton className="h-5 w-1/2" />
        ) : lakes.length === 0 ? (
          // Prototype body is a 230px tile grid, so the empty note wraps at the first column's width.
          <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))]">
            <p>{t('land.lakes.empty')}</p>
          </div>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-[14px]">
            {lakes.map((lake) => (
              <LakeTile key={lake.id} lake={lake} water={waterOf(lake)} />
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

/**
 * One tile (map §8): name and stage, the fill bar, «Doluluq · volume», «Mənbə», «Suvarır». No lake moves are built
 * (owner Q590, IQ-1 default), so the bar is empty and «Doluluq» is always «ölçü yoxdur».
 */
function LakeTile({
  lake,
  water,
}: {
  lake: Lake;
  water: UseQueryResult<LakeServed[]> | undefined;
}) {
  const { t } = useTranslation();
  const vars = termVars(useTerm(lake.farmId));
  const parcels = useQuery(allParcelsQueryOptions(lake.farmId, 'ACTIVE'));
  const parcelLabel = useParcelLabel(lake.farmId);
  const productName = useProductName(lake.farmId);
  // AN-320: the kinds in the chosen order; without them the free text (as the irrigation lake card).
  const sources = lake.sources.length
    ? lake.sources.map((kind) => t(`irrigation.lakes.sources.${kind}`))
    : lake.source
      ? [lake.source]
      : [];
  const volume = lake.volumeMilli
    ? t('irrigation.lakes.volumeValue', {
        volume: formatNumber(Math.round(lake.volumeMilli / 1000)),
      })
    : (lake.capacity ?? t('irrigation.lakes.notSet'));

  // Active kvartals only, in the backend's order (as the irrigation lake card).
  const served = () => {
    const ids = water?.data?.find((item) => item.lakeId === lake.id)?.parcelIds ?? [];
    const names = ids.flatMap((parcelId) => {
      const parcel = parcels.data?.find((item) => item.id === parcelId);
      return parcel
        ? [
            t('fieldWork.parcelName', {
              product: productName(parcel.productId, parcel.productName),
              label: parcelLabel(parcel),
            }),
          ]
        : [];
    });
    return names.length > 0 ? names.join(' · ') : t('irrigation.lakes.noParcels', vars);
  };

  return (
    <li data-lake-tile className="rounded-card-sm border border-divider p-[14px]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-input font-semibold text-ink">{lake.name}</span>
        <span
          className={cn(
            'inline-flex flex-none items-center rounded-full px-2 py-[2px] text-[11px] leading-[14px] font-bold',
            STATUS_TONE[lake.status],
          )}
        >
          {t(`irrigation.lakes.status.${lake.status}`)}
        </span>
      </div>
      <div className="mt-[10px] h-[7px] overflow-hidden rounded-[6px] bg-divider">
        <div
          data-testid="lake-fill"
          className="h-full rounded-[6px] bg-border"
          style={{ width: '0%' }}
        />
      </div>
      <div className="mt-[6px] text-[11.5px] text-subtle">
        {t('land.lakes.fill')} <span>{t('land.lakes.noFill')}</span> · <span>{volume}</span>
      </div>
      <div className="mt-2 text-label text-ink-3">
        <b className="font-semibold">{t('land.lakes.source')}</b>{' '}
        <span>{sources.length > 0 ? sources.join(' + ') : '—'}</span>
      </div>
      <div className="mt-1 text-label text-ink-3">
        <b className="font-semibold">{t('land.lakes.serves')}</b>{' '}
        {water === undefined || water.isError || parcels.isError ? (
          <span>—</span>
        ) : water.isPending || parcels.isPending ? (
          <Skeleton className="inline-block h-3 w-24 align-middle" />
        ) : (
          <span>{served()}</span>
        )}
      </div>
    </li>
  );
}
