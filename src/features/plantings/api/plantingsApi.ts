import { apiAllPages, apiCommand, apiRequest, queryRoots, signalOption } from '@/shared/api';
import { z } from 'zod';
import {
  deleteCheckSchema,
  replantCheckSchema,
  parcelPlantingSummarySchema,
  plantingKpisSchema,
  plantingPreviewSchema,
  plantingCardSchema,
  plantingSchema,
  plantingSeasonSchema,
  rowTreesSchema,
  seasonMayaSchema,
  seasonSchema,
  seasonStatusDetailSchema,
  closeChecksSchema,
  createdVarietySchema,
  varietySchema,
} from '../schemas';
import type {
  CloseSeasonRequest,
  CreateLossRequest,
  CreateMoveRequest,
  CreatePlantingRequest,
  CreateVarietyRequest,
  PlantingPreviewRequest,
  ReopenSeasonRequest,
  ReplantRequest,
  SetHarvestDoneRequest,
  SetHarvestWindowRequest,
  SetMaturityRequest,
  VoidLossRequest,
  UpdatePlantingRequest,
} from '../types';

const id = (value: string) => encodeURIComponent(value);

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
  // With the soft-deleted sorts (switched off): plantings keep their names (AN-218, owner Q230 b); pickers read `active`.
  varieties: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/varieties', varietySchema, { farmId, includeDeleted: 'true' }, signal),
  summary: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/plantings/parcel-summary', parcelPlantingSummarySchema, { farmId }, signal),
  kpis: (farmId: string | null, signal?: AbortSignal) =>
    apiRequest('/plantings/kpis', plantingKpisSchema, {
      query: farmId ? { farmId } : {},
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
   * Registry 3.10 `POST /v1/varieties`: the drawer «Digər sort…» (AN-33). A name of another product's sort comes back
   * suffixed «{name} ({product})» with `renamedFrom` (AN-219, owner Q232 a: the registry's rule).
   */
  createVariety: (body: CreateVarietyRequest) =>
    apiRequest('/varieties', createdVarietySchema, { method: 'POST', body }),
  create: (body: CreatePlantingRequest) =>
    apiRequest('/plantings', plantingSchema, { method: 'POST', body }),
  update: (plantingId: string, body: UpdatePlantingRequest) =>
    apiRequest(`/plantings/${id(plantingId)}`, plantingSchema, { method: 'PATCH', body }),
  remove: (plantingId: string, farmId: string) =>
    apiCommand(`/plantings/${id(plantingId)}`, { method: 'DELETE', query: { farmId } }),
  move: (plantingId: string, body: CreateMoveRequest) =>
    apiRequest(`/plantings/${id(plantingId)}/moves`, plantingSchema, { method: 'POST', body }),
  setMaturity: (parcelId: string, body: SetMaturityRequest) =>
    apiCommand(`/parcels/${id(parcelId)}/maturity`, { method: 'PUT', body }),
  setHarvestWindow: (farmId: string, varietyId: string, body: SetHarvestWindowRequest) =>
    apiCommand(`/farms/${id(farmId)}/varieties/${id(varietyId)}/harvest-window`, {
      method: 'PUT',
      body,
    }),
  setHarvestDone: (seasonId: string, varietyId: string, body: SetHarvestDoneRequest) =>
    apiCommand(`/seasons/${id(seasonId)}/varieties/${id(varietyId)}/done`, { method: 'PUT', body }),
  addLoss: (plantingId: string, body: CreateLossRequest) =>
    apiRequest(`/plantings/${id(plantingId)}/losses`, plantingCardSchema, {
      method: 'POST',
      body,
    }),
  /** Creates a new planting on the loss rows and stamps the loss «yeri doldurulub» (PP:74). */
  replant: (plantingId: string, lossId: string, body: ReplantRequest) =>
    apiRequest(`/plantings/${id(plantingId)}/losses/${id(lossId)}/replant`, plantingSchema, {
      method: 'POST',
      body,
    }),
  /** Void a wrong loss (3.05, reason AN-38): the live count comes back, its Ziyan row goes (P:13661-13664). */
  voidLoss: (plantingId: string, lossId: string, body: VoidLossRequest) =>
    apiCommand(`/plantings/${id(plantingId)}/losses/${id(lossId)}`, { method: 'DELETE', body }),
  /** Manual «yeri doldurulub» when the rows are already taken by another planting (PP:73). */
  fill: (plantingId: string, lossId: string, farmId: string) =>
    apiRequest(`/plantings/${id(plantingId)}/losses/${id(lossId)}/fill`, plantingCardSchema, {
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
