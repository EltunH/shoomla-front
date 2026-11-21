import {
  apiAllPages,
  apiCommand,
  apiRequest,
  farmScopeQuery,
  isApiError,
  queryRoots,
  signalOption,
} from '@/shared/api';
import { z } from 'zod';
import {
  deleteCheckSchema,
  replantCheckSchema,
  parcelPlantingSummarySchema,
  plantingKpisSchema,
  plantingPreviewSchema,
  plantingCardSchema,
  plantingLossSchema,
  plantingMoveSchema,
  plantingSchema,
  plantingSeasonSchema,
  rowTreesSchema,
  seasonMayaSchema,
  seasonParcelSchema,
  seasonSchema,
  seasonStatusDetailSchema,
  closeChecksSchema,
  varietySchema,
} from '../schemas';
import type {
  CloseSeasonRequest,
  CreateLossRequest,
  CreateMoveRequest,
  CreatePlantingRequest,
  CreateVarietyRequest,
  HarvestMarkRequest,
  PlantingPreviewRequest,
  ReopenSeasonRequest,
  ReplantRequest,
  SetBearingYearRequest,
  SetHarvestWindowRequest,
  VoidLossRequest,
  UpdatePlantingRequest,
} from '../types';

const id = (value: string) => encodeURIComponent(value);

/**
 * A failed read of a route the backend does not have yet (BR-39: the parcel summary, the KPIs, the season history):
 * 404, or 422 where the backend's id pipe meets the word in `/plantings/{id}` (BW8f1). The reader shows «—».
 */
export const isNoRoute = (error: unknown) =>
  isApiError(error) && (error.status === 404 || error.status === 422);

export const plantingKeys = {
  all: queryRoots.plantings,
  // The farm is part of every key, so switching orchard refetches instead of showing another farm's plantings.
  farm: (farmId: string) => [...plantingKeys.all, farmId] as const,
  list: (farmId: string) => [...plantingKeys.farm(farmId), 'list'] as const,
  card: (farmId: string, plantingId: string) =>
    [...plantingKeys.farm(farmId), 'card', plantingId] as const,
  seasons: (farmId: string) => [...plantingKeys.farm(farmId), 'seasons'] as const,
  maya: (farmId: string, seasonId: string) =>
    [...plantingKeys.farm(farmId), 'maya', seasonId] as const,
  varieties: (farmId: string) => [...plantingKeys.farm(farmId), 'varieties'] as const,
  summary: (farmId: string) => [...plantingKeys.farm(farmId), 'summary'] as const,
  /** null = «Bütün bağlar»; outside the farm keys, so a farm write refreshes it by its own key. */
  kpis: (farmId: string | null) =>
    farmId
      ? ([...plantingKeys.farm(farmId), 'kpis'] as const)
      : ([...plantingKeys.all, 'kpis'] as const),
  plantingSeasons: (farmId: string, plantingId: string) =>
    [...plantingKeys.farm(farmId), 'planting-seasons', plantingId] as const,
  rowTrees: (farmId: string, plantingId: string, fromRow: number, toRow: number) =>
    [...plantingKeys.farm(farmId), 'row-trees', plantingId, fromRow, toRow] as const,
  deleteCheck: (farmId: string, plantingId: string) =>
    [...plantingKeys.farm(farmId), 'delete-check', plantingId] as const,
  replantCheck: (farmId: string, lossId: string) =>
    [...plantingKeys.farm(farmId), 'replant-check', lossId] as const,
  preview: (body: PlantingPreviewRequest) =>
    [...plantingKeys.farm(body.farmId), 'preview', body] as const,
  seasonStatus: (farmId: string, seasonId: string) =>
    [...plantingKeys.farm(farmId), 'season-status', seasonId] as const,
  seasonParcels: (farmId: string, seasonId: string) =>
    [...plantingKeys.farm(farmId), 'season-parcels', seasonId] as const,
  closeChecks: (farmId: string, seasonId: string, endOn: string | null) =>
    [...plantingKeys.farm(farmId), 'close-checks', seasonId, endOn] as const,
};

export const plantingsApi = {
  list: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/plantings', plantingSchema, { farmId }, signal),
  card: (farmId: string, plantingId: string, signal?: AbortSignal) =>
    apiRequest(`/plantings/${id(plantingId)}`, plantingCardSchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  seasons: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/seasons', seasonSchema, { farmId }, signal),
  // Live and switched-off sorts; a deleted one is no longer listed, plantings keep its name (AN-280, owner Q450 a).
  varieties: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/varieties', varietySchema, { farmId }, signal),
  summary: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/plantings/parcel-summary', parcelPlantingSummarySchema, { farmId }, signal),
  kpis: (farmId: string | null, signal?: AbortSignal) =>
    apiRequest('/plantings/kpis', plantingKpisSchema, {
      query: farmScopeQuery(farmId),
      ...signalOption(signal),
    }),
  plantingSeasons: (farmId: string, plantingId: string, signal?: AbortSignal) =>
    apiRequest(`/plantings/${id(plantingId)}/seasons`, z.array(plantingSeasonSchema), {
      query: { farmId },
      ...signalOption(signal),
    }),
  rowTrees: (
    farmId: string,
    plantingId: string,
    fromRow: number,
    toRow: number,
    signal?: AbortSignal,
  ) =>
    apiRequest(`/plantings/${id(plantingId)}/row-trees`, rowTreesSchema, {
      query: { farmId, fromRow: String(fromRow), toRow: String(toRow) },
      ...signalOption(signal),
    }),
  deleteCheck: (farmId: string, plantingId: string, signal?: AbortSignal) =>
    apiRequest(`/plantings/${id(plantingId)}/delete-check`, deleteCheckSchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  replantCheck: (farmId: string, plantingId: string, lossId: string, signal?: AbortSignal) =>
    apiRequest(
      `/plantings/${id(plantingId)}/losses/${id(lossId)}/replant-check`,
      replantCheckSchema,
      { query: { farmId }, ...signalOption(signal) },
    ),
  /** openapi `GET /v1/seasons/{id}/parcels`: the kvartals of the season with their bearing years (Z-09 b). */
  seasonParcels: (farmId: string, seasonId: string, signal?: AbortSignal) =>
    apiAllPages(`/seasons/${id(seasonId)}/parcels`, seasonParcelSchema, { farmId }, signal),
  /** Windows, «hazır N / M» and the young cost (pending, BR-39, AN-141): a 404 leaves them out (owner Q534 a). */
  seasonStatus: (farmId: string, seasonId: string, signal?: AbortSignal) =>
    apiRequest(`/seasons/${id(seasonId)}/status`, seasonStatusDetailSchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  /** The close dialog's checks for an end date (AN-140); `endOn` null while the typed date is not valid. */
  closeChecks: (farmId: string, seasonId: string, endOn: string | null, signal?: AbortSignal) =>
    apiRequest(`/seasons/${id(seasonId)}/close-checks`, closeChecksSchema, {
      query: { farmId, ...(endOn ? { endOn } : {}) },
      ...signalOption(signal),
    }),
  /** The drawer's live calculation (AN-26); a read, so it is a query, not a mutation. */
  preview: (body: PlantingPreviewRequest, signal?: AbortSignal) =>
    apiRequest('/plantings/preview', plantingPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /**
   * openapi `POST /v1/varieties`: the drawer «Digər sort…» (AN-33), the name as typed (no suffix, owner Q232 b); a name
   * the product already has is 422 3.10.5-unique.
   */
  createVariety: (body: CreateVarietyRequest) =>
    apiRequest('/varieties', varietySchema, { method: 'POST', body }),
  create: (body: CreatePlantingRequest) =>
    apiRequest('/plantings', plantingSchema, { method: 'POST', body }),
  update: (plantingId: string, body: UpdatePlantingRequest) =>
    apiRequest(`/plantings/${id(plantingId)}`, plantingSchema, { method: 'PATCH', body }),
  remove: (plantingId: string, farmId: string) =>
    apiCommand(`/plantings/${id(plantingId)}`, { method: 'DELETE', query: { farmId } }),
  move: (plantingId: string, body: CreateMoveRequest) =>
    apiRequest(`/plantings/${id(plantingId)}/moves`, plantingMoveSchema, { method: 'POST', body }),
  /** openapi `PATCH /v1/seasons/{id}/parcels/{parcelId}` (owner Q535 a): 200 with the row and its new token. */
  setBearingYear: (seasonId: string, parcelId: string, body: SetBearingYearRequest) =>
    apiRequest(`/seasons/${id(seasonId)}/parcels/${id(parcelId)}`, seasonParcelSchema, {
      method: 'PATCH',
      body,
    }),
  setHarvestWindow: (farmId: string, varietyId: string, body: SetHarvestWindowRequest) =>
    apiCommand(`/farms/${id(farmId)}/varieties/${id(varietyId)}/harvest-window`, {
      method: 'PUT',
      body,
    }),
  /** openapi «yığım bitdi» (`harvest-done`) or its take-back (`harvest-reopen`): 200 with the season. */
  markHarvest: (seasonId: string, varietyId: string, done: boolean, body: HarvestMarkRequest) =>
    apiRequest(
      `/seasons/${id(seasonId)}/varieties/${id(varietyId)}/${done ? 'harvest-done' : 'harvest-reopen'}`,
      seasonSchema,
      { method: 'POST', body },
    ),
  addLoss: (plantingId: string, body: CreateLossRequest) =>
    apiRequest(`/plantings/${id(plantingId)}/losses`, plantingLossSchema, {
      method: 'POST',
      body,
    }),
  /** Creates a new planting on the loss rows and stamps the loss «yeri doldurulub» (PP:74). */
  replant: (plantingId: string, lossId: string, body: ReplantRequest) =>
    apiRequest(`/plantings/${id(plantingId)}/losses/${id(lossId)}/replant`, plantingSchema, {
      method: 'POST',
      body,
    }),
  /**
   * Void a wrong loss (3.05): the live count comes back, its Ziyan row goes (P:13661-13664); 200 with the loss. The
   * reason rides in the body until the backend reads one (AN-38, BR-42, owner Q531 a).
   */
  voidLoss: (plantingId: string, lossId: string, farmId: string, body: VoidLossRequest) =>
    apiRequest(`/plantings/${id(plantingId)}/losses/${id(lossId)}`, plantingLossSchema, {
      method: 'DELETE',
      query: { farmId },
      body,
    }),
  /** Manual «yeri doldurulub» when the rows are already taken by another planting (PP:73). */
  fill: (plantingId: string, lossId: string, farmId: string) =>
    apiRequest(`/plantings/${id(plantingId)}/losses/${id(lossId)}/fill`, plantingLossSchema, {
      method: 'POST',
      body: { farmId },
    }),
  // The maya belongs to the finance module; the season panel is its only reader until that module exists.
  maya: (farmId: string, seasonId: string, signal?: AbortSignal) =>
    apiRequest('/finance/maya', seasonMayaSchema, {
      query: { farmId, seasonId },
      ...signalOption(signal),
    }),
  closeSeason: (seasonId: string, body: CloseSeasonRequest) =>
    apiRequest(`/seasons/${id(seasonId)}/close`, seasonSchema, { method: 'POST', body }),
  reopenSeason: (seasonId: string, body: ReopenSeasonRequest) =>
    apiRequest(`/seasons/${id(seasonId)}/reopen`, seasonSchema, { method: 'POST', body }),
};
