import { keepPreviousData, skipToken, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { productName } from '@/features/registry';
import type { Page } from '@/shared/api';
import type { Parcel, ParcelPreviewRequest, ParcelStatus, Product, TimelineGroup } from '../types';
import { landApi, landKeys } from './landApi';

const nextPage = ({ meta }: Page<unknown>) =>
  meta.page * meta.limit < meta.total ? meta.page + 1 : undefined;

/** Orchard rollups (kvartal count, area, capacity) computed by the backend. */
export const farmRollupQueryOptions = (farmId: string) => ({
  queryKey: landKeys.rollup(farmId),
  queryFn: ({ signal }: { signal: AbortSignal }) => landApi.rollup(farmId, signal),
});

export function useFarmRollupQuery(farmId: string, enabled = true) {
  // AGRONOMIST and OPERATOR get 403 on the farm card; they never ask for it.
  return useQuery({ ...farmRollupQueryOptions(farmId), enabled });
}

/** The same figures over every orchard of the user: the KPI row of «Bütün bağlar» (AN-22). */
export function useOrgRollupQuery(enabled: boolean) {
  return useQuery({
    queryKey: landKeys.orgRollup(),
    queryFn: ({ signal }) => landApi.orgRollup(signal),
    enabled,
  });
}

/** Fruit group totals of the active list (AN-22); every role that reads the list reads them (owner LND-27). */
export const groupTotalsQueryOptions = (farmId: string) => ({
  queryKey: landKeys.groupTotals(farmId),
  queryFn: ({ signal }: { signal: AbortSignal }) => landApi.groupTotals(farmId, signal),
});

/**
 * Sort finder read (AN-19): with `variety` null the orchard's sorts (the chips), with a name the hits of that sort.
 * One key per orchard and name, so an answer for another pick or orchard is never drawn. `farmId` null: every orchard
 * of the user («Bütün bağlar»).
 */
export function useVarietyFinderQuery(
  farmId: string | null,
  variety: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: landKeys.varietyFinder(farmId, variety),
    queryFn: ({ signal }) => landApi.varietyFinder(farmId, variety, signal),
    enabled,
  });
}

/** The rows of one status, a filter on the backend's own field (D-e3); stable, so `select` runs once per answer. */
const withStatus = (status: ParcelStatus) => (parcels: Parcel[]) =>
  parcels.filter((parcel) => parcel.status === status);
const BY_STATUS = { ACTIVE: withStatus('ACTIVE'), ARCHIVED: withStatus('ARCHIVED') } as const;

/**
 * Every parcel of an orchard with this status, sorted by the backend (product, position). One read (all pages, both
 * statuses) per orchard serves the list, the archive and every picker; a parcel write refreshes it.
 */
export const allParcelsQueryOptions = (farmId: string, status: ParcelStatus) => ({
  queryKey: landKeys.parcelList(farmId),
  queryFn: ({ signal }: { signal: AbortSignal }) => landApi.allParcels(farmId, signal),
  select: BY_STATUS[status],
});

/** Every active parcel of one orchard: the land list pages per fruit group itself (P:10904-10911, AN-157 open). */
export function useAllParcelsQuery(farmId: string, status: ParcelStatus) {
  return useQuery(allParcelsQueryOptions(farmId, status));
}

/** `farmId` null: the parcel of any orchard of the user («Bütün bağlar»). */
export function useParcelQuery(farmId: string | null, parcelId: string) {
  return useQuery({
    queryKey: farmId === null ? landKeys.orgParcel(parcelId) : landKeys.parcel(farmId, parcelId),
    queryFn: ({ signal }) => landApi.parcel(farmId, parcelId, signal),
  });
}

/** The rows card «Cərgələr → sort» (AN-19): one line per row, the empty-row count and the empty sections. */
export function useParcelRowListQuery(farmId: string, parcelId: string) {
  return useQuery({
    queryKey: landKeys.rowList(farmId, parcelId),
    queryFn: ({ signal }) => landApi.rowList(farmId, parcelId, signal),
  });
}

/** The row card «Cərgə N» (AN-188). */
export function useParcelRowQuery(farmId: string, parcelId: string, row: number) {
  return useQuery({
    queryKey: landKeys.row(farmId, parcelId, row),
    queryFn: ({ signal }) => landApi.row(farmId, parcelId, row, signal),
  });
}

/** Merged kvartal timeline (AN-183), 15 events per page of the picked group; counts over every event. */
export function useParcelTimelineQuery(farmId: string, parcelId: string, group: TimelineGroup) {
  return useInfiniteQuery({
    queryKey: landKeys.timeline(farmId, parcelId, group),
    queryFn: ({ pageParam, signal }) =>
      landApi.timeline(farmId, parcelId, group, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    // Another filter of the same kvartal keeps the head and rows until its page arrives; never another kvartal's.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey.includes(parcelId) ? previous : undefined,
  });
}

/** Products (Meyvə) of the orchard, for names in the list and the wizard picker. */
/** Products of an orchard; also read for several orchards at once («Bütün bağlar» group order). */
export const productsQueryOptions = (farmId: string) => ({
  queryKey: landKeys.products(farmId),
  queryFn: ({ signal }: { signal: AbortSignal }) => landApi.products(farmId, signal),
});

/** The orchard's products, a system product named by its label (owner Q449 a; it follows the UI language). */
export function useProductsQuery(farmId: string) {
  const { t } = useTranslation();
  const select = useCallback(
    (page: Page<Product>) =>
      page.items.map((product) => ({ ...product, name: productName(product, t) })),
    [t],
  );
  return useQuery({ ...productsQueryOptions(farmId), select });
}

export const lakesQueryOptions = (farmId: string, activeOnly = false) => ({
  queryKey: landKeys.lakes(farmId, activeOnly),
  queryFn: ({ signal }: { signal: AbortSignal }) => landApi.lakes(farmId, activeOnly, signal),
});

/** The orchard's lakes; `activeOnly`: only the ones a new parcel may name (R-25). */
export function useLakesQuery(farmId: string, activeOnly: boolean) {
  return useQuery(lakesQueryOptions(farmId, activeOnly));
}

/** Tenure card of a parcel (Mülkiyyət / İcarə). */
export function useParcelTenureQuery(farmId: string, parcelId: string) {
  return useQuery({
    queryKey: landKeys.tenure(farmId, parcelId),
    queryFn: ({ signal }) => landApi.tenure(farmId, parcelId, signal),
  });
}

/**
 * Annual lease amount computed by the backend; only requested for leased parcels, and only by a role that reads finance
 * (the backend refuses it 403 otherwise and journals the denial, C 2.1).
 */
export function useLeaseScheduleQuery(farmId: string, parcelId: string, enabled: boolean) {
  return useQuery({
    queryKey: landKeys.leaseSchedule(farmId, parcelId),
    queryFn: ({ signal }) => landApi.leaseSchedule(farmId, parcelId, signal),
    enabled,
  });
}

/** «Bu sezon su» of a parcel (the irrigation read, C 2.11). */
export function useSeasonWaterQuery(farmId: string, parcelId: string) {
  return useQuery({
    queryKey: landKeys.seasonWater(farmId, parcelId),
    queryFn: ({ signal }) => landApi.seasonWater(farmId, parcelId, signal),
  });
}

/**
 * Wizard figures from the backend dry run (AN-15); the last answer stays while the next one loads. null = no fruit
 * picked yet.
 */
export function useParcelPreviewQuery(body: ParcelPreviewRequest | null) {
  return useQuery({
    queryKey: body ? landKeys.preview(body) : [...landKeys.all, 'preview'],
    queryFn: body ? ({ signal }) => landApi.preview(body, signal) : skipToken,
    placeholderData: keepPreviousData,
  });
}
