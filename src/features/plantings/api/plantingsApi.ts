import type { z } from 'zod';
import { apiPage, apiRequest } from '@/shared/api';
import {
  plantingCardSchema,
  plantingSchema,
  seasonMayaSchema,
  seasonSchema,
  varietySchema,
} from '../schemas';
import type {
  CloseSeasonRequest,
  CreateLossRequest,
  CreatePlantingRequest,
  ReopenSeasonRequest,
  ReplantRequest,
  UpdatePlantingRequest,
} from '../types';

const LIST_LIMIT = 100; // backend maximum page size (CONVENTIONS K-10)

const signalOption = (signal?: AbortSignal) => (signal ? { signal } : {});
const id = (value: string) => encodeURIComponent(value);

/** Every page of a paged list: these screens group whole lists by id, so a partial first page would drop rows. */
async function allPages<T>(
  path: string,
  schema: z.ZodType<T>,
  query: Record<string, string>,
  signal?: AbortSignal,
): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; ; page += 1) {
    const result = await apiPage(path, schema, {
      query: { ...query, page, limit: LIST_LIMIT },
      ...signalOption(signal),
    });
    items.push(...result.items);
    if (result.meta.page * result.meta.limit >= result.meta.total) return items;
  }
}

export const plantingKeys = {
  all: ['plantings'] as const,
  // The farm is part of every key, so switching orchard refetches instead of showing another farm's plantings.
  farm: (farmId: string) => [...plantingKeys.all, farmId] as const,
  list: (farmId: string) => [...plantingKeys.farm(farmId), 'list'] as const,
  card: (farmId: string, plantingId: string) =>
    [...plantingKeys.farm(farmId), 'card', plantingId] as const,
  seasons: (farmId: string) => [...plantingKeys.farm(farmId), 'seasons'] as const,
  maya: (farmId: string, seasonId: string) =>
    [...plantingKeys.farm(farmId), 'maya', seasonId] as const,
  varieties: (farmId: string) => [...plantingKeys.farm(farmId), 'varieties'] as const,
};

export const plantingsApi = {
  list: (farmId: string, signal?: AbortSignal) =>
    allPages('/plantings', plantingSchema, { farmId }, signal),
  card: (farmId: string, plantingId: string, signal?: AbortSignal) =>
    apiRequest(`/plantings/${id(plantingId)}`, plantingCardSchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  seasons: (farmId: string, signal?: AbortSignal) =>
    allPages('/seasons', seasonSchema, { farmId }, signal),
  varieties: (farmId: string, signal?: AbortSignal) =>
    allPages('/varieties', varietySchema, { farmId }, signal),
  create: (body: CreatePlantingRequest) =>
    apiRequest('/plantings', plantingSchema, { method: 'POST', body }),
  update: (plantingId: string, body: UpdatePlantingRequest) =>
    apiRequest(`/plantings/${id(plantingId)}`, plantingSchema, { method: 'PATCH', body }),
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
