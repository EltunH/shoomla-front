import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { varietyChipName } from '@/features/registry';
import type { PlantingPreviewRequest, Variety } from '../types';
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

/** The seasons of several orchards (the Maya and Gəlir blocks read one season at a time, owner Q565 re-decided a). */
export function useSeasonsOf(farmIds: readonly string[]) {
  return useQueries({
    queries: farmIds.map((farmId) => ({
      queryKey: plantingKeys.seasons(farmId),
      queryFn: ({ signal }: { signal: AbortSignal }) => plantingsApi.seasons(farmId, signal),
    })),
  });
}

/**
 * Variety names over several orchards' catalogues, named as `useVarietiesQuery` names them; an id no longer listed (a
 * deleted sort) takes the name its record keeps (`stored`, AN-280), else «—».
 */
export function useVarietyNames(farmIds: readonly string[]) {
  const { t } = useTranslation();
  const lists = useQueries({
    queries: farmIds.map((farmId) => ({
      queryKey: plantingKeys.varieties(farmId),
      queryFn: ({ signal }: { signal: AbortSignal }) => plantingsApi.varieties(farmId, signal),
    })),
  });
  const names = new Map(
    lists.flatMap((list) => list.data ?? []).map((row) => [row.id, varietyChipName(row, t)]),
  );
  return (varietyId: string, stored?: string) => names.get(varietyId) ?? stored ?? '—';
}

/**
 * Registry varieties of the orchard; names for the list and the drawer picker. A base sort is named by its chip label
 * (owner Q449 a, Q225 a: «Golden» for GOLDEN_DELICIOUS; it follows the UI language).
 */
export function useVarietiesQuery(farmId: string) {
  const { t } = useTranslation();
  const select = useCallback(
    (rows: Variety[]) => rows.map((variety) => ({ ...variety, name: varietyChipName(variety, t) })),
    [t],
  );
  return useQuery({
    queryKey: plantingKeys.varieties(farmId),
    queryFn: ({ signal }) => plantingsApi.varieties(farmId, signal),
    select,
  });
}

/** Per-parcel live trees, maturity and this season's harvest (panel header, AN-13 / AN-30 / AN-44). */
export function useParcelSummaryQuery(farmId: string) {
  return useQuery({
    queryKey: plantingKeys.summary(farmId),
    queryFn: ({ signal }) => plantingsApi.summary(farmId, signal),
  });
}

/** The KPI cards of one orchard, or of every orchard in scope when `farmId` is null (AN-29, AN-30). */
export function usePlantingKpisQuery(farmId: string | null) {
  return useQuery({
    queryKey: plantingKeys.kpis(farmId),
    queryFn: ({ signal }) => plantingsApi.kpis(farmId, signal),
  });
}

/** Live trees of a planting on the typed rows (loss dialog, AN-19); off until the rows are valid. */
export function useRowTreesQuery(
  farmId: string,
  plantingId: string,
  rows: { fromRow: number; toRow: number } | null,
) {
  return useQuery({
    queryKey: plantingKeys.rowTrees(farmId, plantingId, rows?.fromRow ?? 0, rows?.toRow ?? 0),
    queryFn: ({ signal }) =>
      plantingsApi.rowTrees(farmId, plantingId, rows?.fromRow ?? 0, rows?.toRow ?? 0, signal),
    enabled: rows !== null,
  });
}

/** «Canlı hesablama» of the planting drawer (AN-26); the last answer stays while the next one loads. */
export function usePlantingPreviewQuery(body: PlantingPreviewRequest | null) {
  return useQuery({
    queryKey: body ? plantingKeys.preview(body) : [...plantingKeys.all, 'preview', null],
    // The answer keeps the request it answers, so a range shows only its own figures while a newer one loads.
    queryFn: async ({ signal }) => ({
      ...(await plantingsApi.preview(body as PlantingPreviewRequest, signal)),
      request: body as PlantingPreviewRequest,
    }),
    enabled: body !== null,
    placeholderData: keepPreviousData,
  });
}

/** What blocks a planting delete (AN-39). */
/** `enabled` false while the delete runs: the refresh after it never reads the deleted planting's check (a 404). */
export function useDeleteCheckQuery(farmId: string, plantingId: string, enabled = true) {
  return useQuery({
    queryKey: plantingKeys.deleteCheck(farmId, plantingId),
    queryFn: ({ signal }) => plantingsApi.deleteCheck(farmId, plantingId, signal),
    enabled,
  });
}

/** Free places and the replant maximum of a loss, read when the replant dialog opens (AN-31). */
export function useReplantCheckQuery(farmId: string, plantingId: string, lossId: string) {
  return useQuery({
    queryKey: plantingKeys.replantCheck(farmId, lossId),
    queryFn: ({ signal }) => plantingsApi.replantCheck(farmId, plantingId, lossId, signal),
  });
}

/** The close dialog's checks (AN-140); the last answer stays while another end date is asked. */
export function useCloseChecksQuery(
  farmId: string,
  seasonId: string,
  endOn: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: plantingKeys.closeChecks(farmId, seasonId, endOn),
    queryFn: ({ signal }) => plantingsApi.closeChecks(farmId, seasonId, endOn, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/** The kvartals of a season with their bearing years (Z-09 b, owner Q534 a). */
export function useSeasonParcelsQuery(farmId: string, seasonId: string) {
  return useQuery({
    queryKey: plantingKeys.seasonParcels(farmId, seasonId),
    queryFn: ({ signal }) => plantingsApi.seasonParcels(farmId, seasonId, signal),
  });
}

/** Windows, «hazır N / M» and the young cost of an open season (AN-141). */
export function useSeasonStatusQuery(farmId: string, seasonId: string) {
  return useQuery({
    queryKey: plantingKeys.seasonStatus(farmId, seasonId),
    queryFn: ({ signal }) => plantingsApi.seasonStatus(farmId, seasonId, signal),
  });
}
