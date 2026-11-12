import type { ReactNode } from 'react';
import { Plus, Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { Button, Card, EmptyState, ErrorState, ListSkeleton } from '@/shared/ui';
import {
  useAllParcelsQuery,
  useFarmRollupQuery,
  useParcelGroupTotalsQuery,
} from '../api/useLandQueries';
import { useProductName } from '../hooks/useProductName';
import { groupByProduct, pageGroups, PAGE_STEP } from '../parcelGroups';
import { useLandPagingStore } from '../store/useLandPagingStore';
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
  // Every page: the list pages per fruit group itself (P:10904-10911), never cut by a backend page (LND-08).
  const query = useAllParcelsQuery(farmId, 'ACTIVE');
  const productName = useProductName(farmId);
  const rollup = useFarmRollupQuery(farmId, canSeeRollup).data;
  // Every role that reads the list reads its group totals (owner Q98 open, default a); a failed read leaves the headers bare.
  const groupTotals = useParcelGroupTotalsQuery(farmId).data;
  const overrides = useLandPagingStore((state) => state.overrides);
  const setOverride = useLandPagingStore((state) => state.setOverride);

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

  const parcels = query.data;
  const listProps = {
    farmName,
    rollup,
    groups: pageGroups(groupByProduct(parcels), (productId) => overrides[`${farmId}|${productId}`]),
    onMore: (productId: string, shown: number) =>
      setOverride(`${farmId}|${productId}`, shown + PAGE_STEP),
    groupTotals: (productId: string) =>
      groupTotals?.find((totals) => totals.productId === productId),
    productName,
    canOpenDetail,
  };
  if (parcels.length === 0) {
    // The description and button are static «kvartal» in the prototype under every term (P:500-501); only the title
    // follows it. Desktop keeps the ledger's header row under the KPI row (P:777-781); phone shows nothing.
    return (
      <>
        <div className="mb-[14px]">
          <EmptyState
            icon={<Sprout aria-hidden className="size-[22px]" />}
            title={t('land.empty.title', { term: level2.toLocaleLowerCase('az') })}
            description={t('land.empty.text')}
            action={
              // Owner Q102 open, default a: only roles that may create see it (the prototype shows it to every role).
              onCreate && (
                <Button
                  onClick={onCreate}
                  className="mt-1 rounded-input px-5 py-[11px] text-control font-bold"
                >
                  <Plus aria-hidden className="size-[15px]" />
                  {t('land.empty.create')}
                </Button>
              )
            }
          />
        </div>
        {kpis}
        <Card className="hidden md:block">
          <ParcelTable {...listProps} />
        </Card>
      </>
    );
  }

  return (
    <>
      {kpis}
      {/* The phone list has no outer panel in the prototype; only the desktop ledger is framed. */}
      <Card className="max-md:overflow-visible max-md:rounded-none max-md:border-0 max-md:bg-transparent">
        {/* Below ~1128px the grid's minimum (830) is wider than the panel; the prototype box clips it (P:778). */}
        <div className="hidden overflow-hidden md:block">
          <ParcelTable {...listProps} />
        </div>
        <div className="md:hidden">
          <ParcelCardList {...listProps} />
        </div>
      </Card>
    </>
  );
}
