import {
  apiAllPages,
  apiCommand,
  apiPage,
  apiRequest,
  farmScopeQuery,
  type ApiBody,
  type ApiQuery,
} from '@/shared/api';
import {
  partyDeleteImpactSchema,
  partyExportFileSchema,
  partyImportResultSchema,
  partySchema,
  partySummarySchema,
} from '../schemas';
import type { CreatePartyRequest, PartyType, UpdatePartyRequest } from '../types';

/**
 * openapi `PartyImportRequestDTO` (`POST /v1/imports/parties`): the template CSV of one tab. `partyType` LANDOWNER is a
 * mock extra until BR-27 (owner Q165 b); the backend takes SUPPLIER / CUSTOMER only.
 */
export type PartyImportRequest = Omit<ApiBody<'/v1/imports/parties', 'post'>, 'partyType'> & {
  partyType: PartyType;
};

export const PAGE_SIZE = 20; // backend default page size (PLAN-registry: 20 / max 100)

/** The backend lists by name, no `sort` (openapi «Ordered by name»; owner Q507 a, AN-7 stays open). `q` from 2
 * letters (openapi minLength 2; owner Q508 a, AN-286). */
export type PartyListFilter = { type: PartyType; q: string };

/** openapi `GET /v1/parties` query: an undeclared key fails typecheck. */
type PartyListQuery = ApiQuery<'/v1/parties', 'get'>;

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
        ...farmScopeQuery(farmId),
        type: filter.type,
        q: filter.q,
        page,
        limit,
      } satisfies PartyListQuery,
      ...(signal ? { signal } : {}),
    }),
  /** Every page of the active parties of one type (the pickers of other modules; R-25). */
  active: (farmId: string, type: PartyType, signal?: AbortSignal) =>
    apiAllPages('/parties', partySchema, { farmId, type, active: 'true' }, signal),
  /** Every page of the farm's parties of every type, switched-off ones too (the opening balance names, owner Q514 a). */
  farmAll: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/parties', partySchema, { farmId }, signal),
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
  /**
   * `dryRun` checks every row and writes nothing; a write is all or nothing (owner Q160 b): a broken row refuses the
   * file with 422 `IM-rows`, a name the farm holds is skipped.
   */
  importParties: (body: PartyImportRequest, signal?: AbortSignal) =>
    apiRequest('/imports/parties', partyImportResultSchema, {
      method: 'POST',
      body,
      ...(signal ? { signal } : {}),
    }),
  /** AN-199: the tab's party list as a CSV file; `farmId` null = «Bütün bağlar» (`farmId=all`), every orchard of the user. */
  exportFile: (type: PartyType, farmId: string | null) =>
    apiRequest('/parties/export', partyExportFileSchema, {
      query: { type, ...farmScopeQuery(farmId) },
    }),
  remove: (id: string, farmId: string) =>
    apiCommand(`/parties/${encodeURIComponent(id)}`, { method: 'DELETE', query: { farmId } }),
};
