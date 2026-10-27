import { apiCommand, apiPage, apiRequest } from '@/shared/api';
import { partySchema } from '../schemas';
import type { CreatePartyRequest, PartyType, UpdatePartyRequest } from '../types';

export const PAGE_SIZE = 20; // backend default page size (PLAN-registry: 20 / max 100)

export type PartyListFilter = { type: PartyType; q: string };

export const partyKeys = {
  all: ['parties'] as const,
  // The farm is part of every key, so switching orchard refetches instead of showing another farm's rows.
  farm: (farmId: string) => [...partyKeys.all, farmId] as const,
  lists: (farmId: string) => [...partyKeys.farm(farmId), 'list'] as const,
  list: (farmId: string, filter: PartyListFilter) => [...partyKeys.lists(farmId), filter] as const,
};

export const partiesApi = {
  list: (
    farmId: string,
    filter: PartyListFilter,
    page: number,
    signal?: AbortSignal,
    limit = PAGE_SIZE,
  ) =>
    apiPage('/parties', partySchema, {
      query: { farmId, type: filter.type, q: filter.q, page, limit },
      ...(signal ? { signal } : {}),
    }),
  create: (body: CreatePartyRequest) =>
    apiRequest('/parties', partySchema, { method: 'POST', body }),
  update: (id: string, body: UpdatePartyRequest) =>
    apiRequest(`/parties/${encodeURIComponent(id)}`, partySchema, { method: 'PATCH', body }),
  remove: (id: string, farmId: string) =>
    apiCommand(`/parties/${encodeURIComponent(id)}`, { method: 'DELETE', query: { farmId } }),
};
