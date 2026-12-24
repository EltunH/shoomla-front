import { Fragment, type ReactNode } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Plus, Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { Button, Card, EmptyState, ErrorState, ListSkeleton } from '@/shared/ui';
import {
  allParcelsQueryOptions,
  farmRollupQueryOptions,
  groupTotalsQueryOptions,
  productsQueryOptions,
} from '../api/useLandQueries';
import { groupByProduct, pageGroups, PAGE_STEP, type PagedGroup } from '../parcelGroups';
import { useLandPagingStore } from '../store/useLandPagingStore';
import type { FarmRollup, ParcelGroupTotals } from '../types';
import { ParcelCardList } from './ParcelCardList';
import { ParcelTable } from './ParcelTable';

/** One orchard of the ledger: its header figures and its fruit groups as the paging budget shows them. */
export type OrchardSection = {
  farmId: string;
  farmName: string;
  /** Backend rollup of the orchard; undefined while loading, after a failed read, or for a role without it. */
  rollup: FarmRollup | undefined;
  groups: PagedGroup[];
  /** Backend totals of a fruit group (AN-22); undefined while loading, null after a failed read («—»). */
  groupTotals: (productId: string) => ParcelGroupTotals | null | undefined;
};

export type LedgerProps = {
  sections: OrchardSection[];
  onMore: (group: PagedGroup) => void;
};

type ParcelListProps = {
  /** The sort finder panel and the KPI row: above the list, but under the empty-orchard card (prototype P:496 before P:504 and P:759, gate G-1). */
  kpis?: ReactNode;
  /** The chosen orchard, or every orchard of the user under «Bütün bağlar» (`isAllFarms`). */
  farms: { id: string; name: string }[];
  isAllFarms: boolean;
  /** Present when the user may create a parcel; the empty state then offers it. */
  onCreate?: (() => void) | undefined;
};

/**
 * Active parcels of one orchard, or of every orchard under «Bütün bağlar» (one section each, P:10598): loading /
 * error / onboarding empty state, then table (desktop) or cards (phone). Every read is the orchard's own, as in
 * Əkmələr, so a parcel write refreshes it.
 */
export function ParcelList({ kpis, farms, isAllFarms, onCreate }: ParcelListProps) {
  const { t } = useTranslation();
  const terms = useTerm();
  const { level2 } = terms;
  // Every page: the list pages per fruit group itself (P:10904-10911), never cut by a backend page (LND-08).
  const lists = useQueries({
    queries: farms.map((farm) => allParcelsQueryOptions(farm.id, 'ACTIVE')),
  });
  const rollups = useQueries({
    queries: farms.map((farm) => farmRollupQueryOptions(farm.id)),
  });
  // Every role that reads the list reads its group totals (owner LND-27); a failed read shows its error above the list
  // and «—» in the headers.
  const totals = useQueries({ queries: farms.map((farm) => groupTotalsQueryOptions(farm.id)) });
  // Fruit names load next to the lists, not after them: the sections read them from this cache.
  const products = useQueries({ queries: farms.map((farm) => productsQueryOptions(farm.id)) });
  const overrides = useLandPagingStore((state) => state.overrides);
  const setOverride = useLandPagingStore((state) => state.setOverride);

  // Under «Bütün bağlar» nothing else on the page reports a failed orchard rollup or fruit-name read (the KPI row
  // is another read), so the ledger does (gate G-3); with one orchard the KPI row shows the rollup error.
  const guarded = isAllFarms ? [...lists, ...products, ...rollups] : lists;
  const failed = guarded.filter((query) => query.isError);
  const failedTotals = totals.filter((query) => query.isError);
  // `kpis` is keyed in every branch below: it moves under the empty-orchard card without remounting, so an open sort
  // finder keeps its nodes and focus when the list arrives.
  if (failed[0]) {
    return (
      <>
        <Fragment key="kpis">{kpis}</Fragment>
        <ErrorState
          error={failed[0].error}
          onRetry={() => failed.forEach((query) => void query.refetch())}
        />
      </>
    );
  }
  // Also the fruit names and rollups under «Bütün bağlar»: a section never shows «— bağı» while one is on its way (G-9).
  if (guarded.some((query) => query.isPending)) {
    return (
      <>
        <Fragment key="kpis">{kpis}</Fragment>
        <ListSkeleton />
      </>
    );
  }

  const keyOf = (group: { farmId: string; productId: string }) =>
    `${group.farmId}|${group.productId}`;
  // One budget over the groups of every orchard, in order (P:10904-10908).
  const paged = pageGroups(
    lists.flatMap((query) => groupByProduct(query.data ?? [])),
    (group) => overrides[keyOf(group)],
  );
  const listProps: LedgerProps = {
    // An orchard with no parcel has no section (`bagIdsL`, P:10596).
    sections: farms
      .map((farm, index) => ({
        farmId: farm.id,
        farmName: farm.name,
        rollup: rollups[index]?.data,
        groups: paged.filter((group) => group.farmId === farm.id),
        groupTotals: (productId: string) =>
          totals[index]?.isError
            ? null
            : totals[index]?.data?.find((row) => row.productId === productId),
      }))
      .filter((section) => section.groups.length > 0),
    onMore: (group) => setOverride(keyOf(group), group.shown.length + PAGE_STEP),
  };
  if (paged.length === 0 && !isAllFarms) {
    // The description and button are static «kvartal» in the prototype under every term (P:500-501); only the title
    // follows it. Desktop keeps the ledger's header row under the KPI row (P:777-781); phone shows nothing. The card
    // needs one chosen orchard (`landEmptyNewBag`, P:16973): «Bütün bağlar» falls through to the KPI row and the
    // ledger below, which then is the header row alone (no phone cards).
    return (
      <>
        <div className="mb-[14px]">
          <EmptyState
            icon={<Sprout aria-hidden className="size-[22px]" />}
            title={t('land.empty.title', { term: level2.toLocaleLowerCase('az') })}
            description={t('land.empty.text', termVars(terms))}
            action={
              // Owner Q102 open, default a: only roles that may create see it (the prototype shows it to every role).
              onCreate && (
                <Button
                  onClick={onCreate}
                  className="mt-1 rounded-input px-5 py-[11px] text-control font-bold"
                >
                  <Plus aria-hidden className="size-[15px]" />
                  {t('land.empty.create', termVars(terms))}
                </Button>
              )
            }
          />
        </div>
        <Fragment key="kpis">{kpis}</Fragment>
        <Card className="hidden md:block">
          <div className="overflow-x-auto">
            <ParcelTable {...listProps} />
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      <Fragment key="kpis">{kpis}</Fragment>
      {failedTotals[0] && (
        <div className="mb-[14px]">
          <ErrorState
            error={failedTotals[0].error}
            onRetry={() => failedTotals.forEach((query) => void query.refetch())}
          />
        </div>
      )}
      {/* The phone list has no outer panel in the prototype; only the desktop ledger is framed. */}
      <Card className="max-md:overflow-visible max-md:rounded-none max-md:border-0 max-md:bg-transparent">
        {/* Below ~1128px the grid's minimum is wider than the panel; the prototype box clips it (P:778), the app
            scrolls sideways inside the panel so every column stays reachable (owner Q104 b). */}
        <div className="hidden overflow-x-auto md:block">
          <ParcelTable {...listProps} />
        </div>
        <div className="md:hidden">
          <ParcelCardList {...listProps} />
        </div>
      </Card>
    </>
  );
}
