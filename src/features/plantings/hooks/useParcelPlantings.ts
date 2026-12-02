import { skipToken, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { varietyChipName } from '@/features/registry';
import { plantingKeys, plantingsApi } from '../api/plantingsApi';
import { usePlantingsQuery, useVarietiesQuery } from '../api/usePlantingQueries';
import type { Planting } from '../types';
import { useActiveParcels, useArchivedParcels } from './useActiveParcels';

/** Plantings of the orchard grouped by parcel, with variety names, joined by id (no arithmetic). */
export function usePlantingsByParcel(farmId: string) {
  const { t } = useTranslation();
  const plantingsQuery = usePlantingsQuery(farmId);
  const varietiesQuery = useVarietiesQuery(farmId);

  const byParcel = new Map<string, Planting[]>();
  for (const planting of plantingsQuery.data ?? []) {
    byParcel.set(planting.parcelId, [...(byParcel.get(planting.parcelId) ?? []), planting]);
  }
  const varieties = new Map((varietiesQuery.data ?? []).map((item) => [item.id, item]));
  // The name the orchard's plantings stored for each sort (R-25, AN-280): a deleted sort is no longer listed. A system
  // sort by its label in the app language (BR-22 `varietySystemKey`, FF-b-4).
  const plantedNames = new Map<string, string>();
  for (const planting of plantingsQuery.data ?? []) {
    if (planting.varietyName && !plantedNames.has(planting.varietyId))
      plantedNames.set(
        planting.varietyId,
        varietyChipName({ name: planting.varietyName, systemKey: planting.varietySystemKey }, t),
      );
  }
  const queries = [plantingsQuery, varietiesQuery];
  /**
   * The name stored on the record (`stored`: a planting's, a work line's), else the one the orchard's plantings stored
   * for the sort, else the list (live and switched-off rows), else «—». A stored name with its system key (a planting's
   * `varietySystemKey`) reads as the sort's label (FF-b-4).
   */
  const varietyName = (varietyId: string, stored?: string | null, systemKey?: string | null) =>
    (stored && varietyChipName({ name: stored, systemKey }, t)) ??
    plantedNames.get(varietyId) ??
    varieties.get(varietyId)?.name ??
    '—';

  return {
    plantingsOf: (parcelId: string) => byParcel.get(parcelId) ?? [],
    varietyName,
    /** A planting's sort by its stored name and key (the dialogs). */
    plantingName: (planting: Planting | undefined) =>
      planting
        ? varietyName(planting.varietyId, planting.varietyName, planting.varietySystemKey)
        : '—',
    /** Variety colour (AN-40); grey like the prototype's «boş» when the backend has none. */
    varietyColor: (varietyId: string) => varieties.get(varietyId)?.color ?? 'var(--color-disabled)',
    isPending: queries.some((query) => query.isPending),
    error: queries.find((query) => query.isError)?.error ?? null,
    retry: () => {
      for (const query of queries) if (query.isError) void query.refetch();
    },
  };
}

/** Active and archived parcels of the orchard (owner OQ-27 b) plus their plantings: the Kvartallar list and panel. */
export function useParcelPlantings(farmId: string) {
  const active = useActiveParcels(farmId);
  const archived = useArchivedParcels(farmId);
  const plantings = usePlantingsByParcel(farmId);
  return {
    ...plantings,
    parcels: [...active.parcels, ...archived.parcels],
    isPending: active.isPending || archived.isPending || plantings.isPending,
    error: active.error ?? archived.error ?? plantings.error,
    retry: () => {
      if (active.isError) void active.refetch();
      if (archived.isError) void archived.refetch();
      plantings.retry();
    },
  };
}

/**
 * The sort name each planting of the orchard stored, by the planting's id: the land edit's impact list (BW8e3, the
 * backend's 423 R-19 names plantings by id only). The orchard's planting list (`usePlantingsQuery`'s request, shared).
 * `farmId` null («Bütün bağlar», where nothing is edited): nothing is read.
 */
export function usePlantingNames(farmId: string | null) {
  const { data } = useQuery({
    queryKey: plantingKeys.list(farmId ?? ''),
    queryFn: farmId === null ? skipToken : ({ signal }) => plantingsApi.list(farmId, signal),
  });
  const names = new Map((data ?? []).map((planting) => [planting.id, planting.varietyName]));
  return (plantingId: string) => names.get(plantingId) ?? undefined;
}
