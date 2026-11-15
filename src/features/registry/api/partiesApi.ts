import { apiCommand, apiPage, apiRequest } from '@/shared/api';
import { partyDeleteImpactSchema, partySchema, partySummarySchema } from '../schemas';
import type { CreatePartyRequest, PartyType, UpdatePartyRequest } from '../types';

export const PAGE_SIZE = 20; // backend default page size (PLAN-registry: 20 / max 100)

/** `sort: 'name'` (AN-7): the landowner pickers list by name (P:7676); lists keep the creation order. */
export type PartyListFilter = { type: PartyType; q: string; sort?: 'name' };

/** The key of the «Bütün bağlar» lists; a farm key is a farm id, so it cannot clash (AN-5). */
export const ALL_FARMS_KEY = 'all';

export const partyKeys = {
  all: ['parties'] as const,
  // The farm is part of every key, so switching orchard refetches instead of showing another farm's rows.
  farm: (farmId: string) => [...partyKeys.all, farmId] as const,
  lists: (farmId: string) => [...partyKeys.farm(farmId), 'list'] as const,
  list: (farmId: string, filter: PartyListFilter) => [...partyKeys.lists(farmId), filter] as const,
  summary: (farmId: string, id: string) => [...partyKeys.farm(farmId), 'summary', id] as const,
  deleteImpact: (farmId: string, id: string) =>
    [...partyKeys.farm(farmId), 'delete-impact', id] as const,
};

export const partiesApi = {
  /** `farmId` null = «Bütün bağlar»: every orchard of the user (AN-5). */
  list: (
    farmId: string | null,
    filter: PartyListFilter,
    page: number,
    signal?: AbortSignal,
    limit = PAGE_SIZE,
  ) =>
    apiPage('/parties', partySchema, {
      query: {
        ...(farmId ? { farmId } : {}),
        type: filter.type,
        q: filter.q,
        page,
        limit,
        ...(filter.sort ? { sort: filter.sort } : {}),
      },
      ...(signal ? { signal } : {}),
    }),
  create: (body: CreatePartyRequest) =>
    apiRequest('/parties', partySchema, { method: 'POST', body }),
  update: (id: string, body: UpdatePartyRequest) =>
    apiRequest(`/parties/${encodeURIComponent(id)}`, partySchema, { method: 'PATCH', body }),
  summary: (id: string, farmId: string, signal?: AbortSignal) =>
    apiRequest(`/parties/${encodeURIComponent(id)}/summary`, partySummarySchema, {
      query: { farmId },
      ...(signal ? { signal } : {}),
    }),
  deleteImpact: (id: string, farmId: string, signal?: AbortSignal) =>
    apiRequest(`/parties/${encodeURIComponent(id)}/delete-impact`, partyDeleteImpactSchema, {
      query: { farmId },
      ...(signal ? { signal } : {}),
    }),
  remove: (id: string, farmId: string) =>
    apiCommand(`/parties/${encodeURIComponent(id)}`, { method: 'DELETE', query: { farmId } }),
};
