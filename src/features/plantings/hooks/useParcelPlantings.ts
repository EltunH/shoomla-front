import { usePlantingsQuery, useVarietiesQuery } from '../api/usePlantingQueries';
import type { Planting } from '../types';
import { useActiveParcels } from './useActiveParcels';

/** Plantings of the orchard grouped by parcel, with variety names, joined by id (no arithmetic). */
export function usePlantingsByParcel(farmId: string) {
  const plantingsQuery = usePlantingsQuery(farmId);
  const varietiesQuery = useVarietiesQuery(farmId);

  const byParcel = new Map<string, Planting[]>();
  for (const planting of plantingsQuery.data ?? []) {
    byParcel.set(planting.parcelId, [...(byParcel.get(planting.parcelId) ?? []), planting]);
  }
  const varieties = new Map((varietiesQuery.data ?? []).map((item) => [item.id, item]));
  const queries = [plantingsQuery, varietiesQuery];

  return {
    plantingsOf: (parcelId: string) => byParcel.get(parcelId) ?? [],
    varietyName: (varietyId: string) => varieties.get(varietyId)?.name ?? '—',
    /** Variety colour (AN-40); grey like the prototype's «boş» when the backend has none. */
    varietyColor: (varietyId: string) => varieties.get(varietyId)?.color ?? 'var(--color-disabled)',
    isPending: queries.some((query) => query.isPending),
    error: queries.find((query) => query.isError)?.error ?? null,
    retry: () => {
      for (const query of queries) if (query.isError) void query.refetch();
    },
  };
}

/** Active parcels of the orchard plus their plantings: the Kvartallar list and panel. */
export function useParcelPlantings(farmId: string) {
  const parcels = useActiveParcels(farmId);
  const plantings = usePlantingsByParcel(farmId);
  return {
    ...plantings,
    parcels: parcels.parcels,
    isPending: parcels.isPending || plantings.isPending,
    error: parcels.error ?? plantings.error,
    retry: () => {
      if (parcels.isError) void parcels.refetch();
      plantings.retry();
    },
  };
}
