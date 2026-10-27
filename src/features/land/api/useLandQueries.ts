import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { Page } from '@/shared/api';
import type { ParcelStatus } from '../types';
import { landApi, landKeys } from './landApi';

const nextPage = ({ meta }: Page<unknown>) =>
  meta.page * meta.limit < meta.total ? meta.page + 1 : undefined;

/** Orchard rollups (kvartal count, area, capacity) computed by the backend. */
export function useFarmRollupQuery(farmId: string) {
  return useQuery({
    queryKey: landKeys.rollup(farmId),
    queryFn: ({ signal }) => landApi.rollup(farmId, signal),
  });
}

/** Parcels of one orchard, sorted by the backend (product, position); "load more" past 100. */
export function useParcelsQuery(farmId: string, status: ParcelStatus) {
  return useInfiniteQuery({
    queryKey: landKeys.parcelList(farmId, status),
    queryFn: ({ pageParam, signal }) => landApi.parcels(farmId, status, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: nextPage,
  });
}

export function useParcelQuery(farmId: string, parcelId: string) {
  return useQuery({
    queryKey: landKeys.parcel(farmId, parcelId),
    queryFn: ({ signal }) => landApi.parcel(farmId, parcelId, signal),
  });
}

export function useParcelRowsQuery(farmId: string, parcelId: string) {
  return useQuery({
    queryKey: landKeys.rows(farmId, parcelId),
    queryFn: ({ signal }) => landApi.rows(farmId, parcelId, signal),
  });
}

export function useParcelHistoryQuery(farmId: string, parcelId: string) {
  return useInfiniteQuery({
    queryKey: landKeys.history(farmId, parcelId),
    queryFn: ({ pageParam, signal }) => landApi.history(farmId, parcelId, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: nextPage,
  });
}

/** Products (Meyvə) of the orchard, for names in the list and the wizard picker. */
export function useProductsQuery(farmId: string) {
  return useQuery({
    queryKey: landKeys.products(farmId),
    queryFn: ({ signal }) => landApi.products(farmId, signal),
    select: (page) => page.items,
  });
}

export function useLakesQuery(farmId: string) {
  return useQuery({
    queryKey: landKeys.lakes(farmId),
    queryFn: ({ signal }) => landApi.lakes(farmId, signal),
    select: (page) => page.items,
  });
}
