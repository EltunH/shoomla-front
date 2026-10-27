import { useEffect } from 'react';
import { useParcelsQuery } from '@/features/land';

/**
 * Every active parcel of the orchard. The land list is paged (100 per page); the plantings screen and the drawer
 * picker need the whole set, so the remaining pages are fetched right away.
 */
export function useActiveParcels(farmId: string) {
  const query = useParcelsQuery(farmId, 'ACTIVE');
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
