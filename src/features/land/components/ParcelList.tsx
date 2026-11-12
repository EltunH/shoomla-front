import type { ReactNode } from 'react';
import { Plus, Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { Button, Card, EmptyState, ErrorState, ListSkeleton } from '@/shared/ui';
import {
  useFarmRollupQuery,
  useParcelGroupTotalsQuery,
  useParcelsQuery,
} from '../api/useLandQueries';
import { useProductName } from '../hooks/useProductName';
import { groupByProduct } from '../parcelGroups';
import { ParcelCardList } from './ParcelCardList';
import { ParcelTable } from './ParcelTable';

type ParcelListProps = {
  /** The KPI row: above the list, but under the empty-orchard card (prototype P:496 before P:759, gate G-1). */
  kpis?: ReactNode;
  farmId: string;
  farmName: string;
  /** Only for roles that may read the farm rollup (LAND_SPEC 1.4). */
  canSeeRollup: boolean;
  canOpenDetail: boolean;
  /** Present when the user may create a parcel; the empty state then offers it. */
  onCreate?: (() => void) | undefined;
};

/** Active parcels of one orchard: loading / error / onboarding empty state, then table (desktop) or cards (phone). */
export function ParcelList({
  kpis,
  farmId,
  farmName,
  canSeeRollup,
  canOpenDetail,
  onCreate,
}: ParcelListProps) {
  const { t } = useTranslation();
  const { level2 } = useTerm();
  const query = useParcelsQuery(farmId, 'ACTIVE');
  const productName = useProductName(farmId);
  const rollup = useFarmRollupQuery(farmId, canSeeRollup).data;
  // Every role that reads the list reads its group totals (owner Q98 open, default a); a failed read leaves the headers bare.
  const groupTotals = useParcelGroupTotalsQuery(farmId).data;

  if (query.isPending) {
    return (
      <>
        {kpis}
        <ListSkeleton />
      </>
    );
  }
  if (query.isError) {
    return (
      <>
        {kpis}
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </>
    );
  }

  const parcels = query.data.pages.flatMap((page) => page.items);
  if (parcels.length === 0) {
    return (
      <>
        <div className="mb-[14px]">
          <EmptyState
            icon={<Sprout aria-hidden className="size-[22px]" />}
            title={t('land.empty.title', { term: level2.toLocaleLowerCase('az') })}
            description={t('land.empty.text')}
            action={
              onCreate && (
                <Button onClick={onCreate}>
                  <Plus aria-hidden className="size-[15px]" />
                  {t('land.add', { term: level2 })}
                </Button>
              )
            }
          />
        </div>
        {kpis}
      </>
    );
  }

  const listProps = {
    farmName,
    rollup,
    groups: groupByProduct(parcels),
    groupTotals: (productId: string) =>
      groupTotals?.find((totals) => totals.productId === productId),
    productName,
    canOpenDetail,
  };
  return (
    <>
      {kpis}
      {/* The phone list has no outer panel in the prototype; only the desktop ledger is framed. */}
      <Card className="max-md:overflow-visible max-md:rounded-none max-md:border-0 max-md:bg-transparent">
        <div className="hidden overflow-x-auto md:block">
          <ParcelTable {...listProps} />
        </div>
        <div className="md:hidden">
          <ParcelCardList {...listProps} />
        </div>
        {query.hasNextPage && (
          <div className="flex justify-center border-t border-divider p-3">
            <Button
              variant="secondary"
              className="min-h-11"
              onClick={() => void query.fetchNextPage()}
              disabled={query.isFetchingNextPage}
            >
              {t('common.actions.loadMore')}
            </Button>
          </div>
        )}
      </Card>
    </>
  );
}
