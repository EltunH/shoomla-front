import { useQuery } from '@tanstack/react-query';
import { plantingKeys, plantingsApi } from './plantingsApi';

/**
 * Every planting of the orchard: the Kvartallar list groups them by parcel (no arithmetic). The list endpoint is paged,
 * so all pages are read; a variety-per-parcel field on the parcel list would avoid this (docs/API_NEEDS.md AN-41).
 */
export function usePlantingsQuery(farmId: string) {
  return useQuery({
    queryKey: plantingKeys.list(farmId),
    queryFn: ({ signal }) => plantingsApi.list(farmId, signal),
  });
}

/** One planting with its losses (Tarixçə tab). */
export function usePlantingCardQuery(farmId: string, plantingId: string) {
  return useQuery({
    queryKey: plantingKeys.card(farmId, plantingId),
    queryFn: ({ signal }) => plantingsApi.card(farmId, plantingId, signal),
  });
}

export function useSeasonsQuery(farmId: string) {
  return useQuery({
    queryKey: plantingKeys.seasons(farmId),
    queryFn: ({ signal }) => plantingsApi.seasons(farmId, signal),
  });
}

/** Orchard × variety maya figures of one season («Sezonlar» panel). */
export function useSeasonMayaQuery(farmId: string, seasonId: string) {
  return useQuery({
    queryKey: plantingKeys.maya(farmId, seasonId),
    queryFn: ({ signal }) => plantingsApi.maya(farmId, seasonId, signal),
  });
}

/** Registry varieties of the orchard; names for the list and the drawer picker. */
export function useVarietiesQuery(farmId: string) {
  return useQuery({
    queryKey: plantingKeys.varieties(farmId),
    queryFn: ({ signal }) => plantingsApi.varieties(farmId, signal),
  });
}
