import { useQuery } from '@tanstack/react-query';
import { allParcelsQueryOptions, type ParcelStatus } from '@/features/land';

/**
 * Every parcel of the orchard with this status: the land list's own read (every page, both statuses, split by the
 * row's `status`, BW8e1), so the pickers and the land screen share one request per orchard.
 */
function useParcelsWithStatus(farmId: string, status: ParcelStatus) {
  const query = useQuery(allParcelsQueryOptions(farmId, status));

  return {
    parcels: query.data ?? [],
    isPending: query.isPending,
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
