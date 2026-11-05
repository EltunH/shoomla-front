import { useEffect } from 'react';
import { useParcelsQuery, type ParcelStatus } from '@/features/land';

/**
 * Every parcel of the orchard with this status. The land list is paged (100 per page); the plantings screen and the
 * pickers need the whole set, so the remaining pages are fetched right away.
 */
function useParcelsWithStatus(farmId: string, status: ParcelStatus) {
  const query = useParcelsQuery(farmId, status);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return {
    parcels: query.data?.pages.flatMap((page) => page.items) ?? [],
    isPending: query.isPending || hasNextPage,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

/** Every active parcel of the orchard: the pickers of new records (P:7766). */
export function useActiveParcels(farmId: string) {
  return useParcelsWithStatus(farmId, 'ACTIVE');
}

/** Archived parcels: the «Kvartallar» list still shows them (owner OQ-27 b, P:16680). */
export function useArchivedParcels(farmId: string) {
  return useParcelsWithStatus(farmId, 'ARCHIVED');
}
