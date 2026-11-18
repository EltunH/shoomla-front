import { z } from 'zod';
import {
  apiAllPages,
  apiCommand,
  apiPage,
  apiRequest,
  queryRoots,
  signalOption,
} from '@/shared/api';
import {
  farmRollupSchema,
  parcelGroupTotalsSchema,
  lakeSchema,
  leaseScheduleSchema,
  orgRollupSchema,
  parcelTimelineSchema,
  parcelPreviewSchema,
  parcelLinksSchema,
  parcelRowDetailSchema,
  parcelRowListSchema,
  parcelSchema,
  parcelTenureSchema,
  productSchema,
  varietyFinderSchema,
} from '../schemas';
import type {
  CreateParcelRequest,
  ParcelPreviewRequest,
  ParcelStatus,
  TimelineGroup,
  UpdateParcelRequest,
  UpdateTenureRequest,
} from '../types';

const LIST_LIMIT = 100; // backend maximum page size (CONVENTIONS K-10)
export const TIMELINE_PAGE_SIZE = 15; // prototype shows 15 timeline rows per step (P:10735)

const id = (value: string) => encodeURIComponent(value);

export const landKeys = {
  all: queryRoots.land,
  // The farm is part of every key, so switching orchard refetches instead of showing another farm's land.
  farm: (farmId: string) => [...landKeys.all, farmId] as const,
  rollup: (farmId: string) => [...landKeys.farm(farmId), 'rollup'] as const,
  /** Reads over every orchard («Bütün bağlar»); `*org` is no farm id. A parcel write of any orchard refreshes them. */
  org: () => [...landKeys.all, '*org'] as const,
  orgRollup: () => [...landKeys.org(), 'rollup'] as const,
  /** A parcel read without its orchard: the kvartal detail under «Bütün bağlar» (AN-22). */
  orgParcels: () => [...landKeys.org(), 'parcel'] as const,
  orgParcel: (parcelId: string) => [...landKeys.orgParcels(), parcelId] as const,
  parcels: (farmId: string) => [...landKeys.farm(farmId), 'parcels'] as const,
  groupTotals: (farmId: string) => [...landKeys.parcels(farmId), 'group-totals'] as const,
  /**
   * Under the parcels key: a parcel or planting write refreshes the finder too. `farmId` null: every orchard of the
   * user («Bütün bağlar»), under the organisation key.
   */
  varietyFinder: (farmId: string | null, variety: string | null) =>
    [
      ...(farmId === null ? landKeys.org() : landKeys.parcels(farmId)),
      'variety-finder',
      variety,
    ] as const,
  parcelList: (farmId: string, status: ParcelStatus) =>
    [...landKeys.parcels(farmId), 'list', status] as const,
  /** Under the parcels key, so a planting or parcel write refreshes it; field-work writes refresh `timelines`. */
  timelines: (farmId: string) => [...landKeys.parcels(farmId), 'timeline'] as const,
  parcelTimeline: (farmId: string, parcelId: string) =>
    [...landKeys.timelines(farmId), parcelId] as const,
  timeline: (farmId: string, parcelId: string, group: TimelineGroup) =>
    [...landKeys.parcelTimeline(farmId, parcelId), group] as const,
  parcel: (farmId: string, parcelId: string) =>
    [...landKeys.parcels(farmId), 'detail', parcelId] as const,
  /** Under the parcel key: a planting or loss write refreshes it with the parcel. */
  rowList: (farmId: string, parcelId: string) =>
    [...landKeys.parcel(farmId, parcelId), 'row-list'] as const,
  /** Under the parcel key, like the row list. */
  row: (farmId: string, parcelId: string, row: number) =>
    [...landKeys.parcel(farmId, parcelId), 'row', row] as const,
  tenure: (farmId: string, parcelId: string) =>
    [...landKeys.parcel(farmId, parcelId), 'tenure'] as const,
  leaseSchedule: (farmId: string, parcelId: string) =>
    [...landKeys.parcel(farmId, parcelId), 'lease-schedule'] as const,
  products: (farmId: string) => [...landKeys.farm(farmId), 'products'] as const,
  lakes: (farmId: string) => [...landKeys.farm(farmId), 'lakes'] as const,
  preview: (body: ParcelPreviewRequest) =>
    [...landKeys.farm(body.farmId), 'preview', body] as const,
};

export const landApi = {
  rollup: (farmId: string, signal?: AbortSignal) =>
    apiRequest(`/farms/${id(farmId)}`, farmRollupSchema, signalOption(signal)),
  /** KPI row of «Bütün bağlar» (AN-22). NOT IN BACKEND YET, mocked in MSW. */
  orgRollup: (signal?: AbortSignal) =>
    apiRequest('/farms/rollup', orgRollupSchema, signalOption(signal)),
  parcels: (farmId: string, status: ParcelStatus, page: number, signal?: AbortSignal) =>
    apiPage('/parcels', parcelSchema, {
      // `status` filter: NOT IN BACKEND YET (docs/API_NEEDS.md AN-16).
      query: { farmId, status, page, limit: LIST_LIMIT },
      ...signalOption(signal),
    }),
  groupTotals: (farmId: string, signal?: AbortSignal) =>
    apiRequest('/parcels/groups', z.array(parcelGroupTotalsSchema), {
      query: { farmId },
      ...signalOption(signal),
    }),
  /**
   * Sort finder (AN-19): the orchard's sorts, and the hits of `variety` when one is picked; `farmId` null: over every
   * orchard of the user («Bütün bağlar», AN-22). Mocked in MSW.
   */
  varietyFinder: (farmId: string | null, variety: string | null, signal?: AbortSignal) =>
    apiRequest('/parcels/variety-finder', varietyFinderSchema, {
      query: { ...(farmId !== null && { farmId }), ...(variety !== null && { variety }) },
      ...signalOption(signal),
    }),
  /** Every page at once, for reads over several orchards («Bütün bağlar»). */
  allParcels: (farmId: string, status: ParcelStatus, signal?: AbortSignal) =>
    apiAllPages('/parcels', parcelSchema, { farmId, status }, signal),
  /** `farmId` null: any orchard of the user («Bütün bağlar», AN-22). NOT IN BACKEND YET, mocked in MSW. */
  parcel: (farmId: string | null, parcelId: string, signal?: AbortSignal) =>
    apiRequest(`/parcels/${id(parcelId)}`, parcelSchema, {
      query: farmId === null ? {} : { farmId },
      ...signalOption(signal),
    }),
  /** Rows card, one line per row (AN-19). NOT IN BACKEND YET, mocked in MSW. */
  rowList: (farmId: string, parcelId: string, signal?: AbortSignal) =>
    apiRequest(`/parcels/${id(parcelId)}/row-list`, parcelRowListSchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  /** Row card «Cərgə N» (AN-188). NOT IN BACKEND YET, mocked in MSW. */
  row: (farmId: string, parcelId: string, row: number, signal?: AbortSignal) =>
    apiRequest(`/parcels/${id(parcelId)}/rows/${String(row)}`, parcelRowDetailSchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  /** Merged kvartal timeline (AN-183). NOT IN BACKEND YET, mocked in MSW. */
  timeline: (
    farmId: string,
    parcelId: string,
    group: TimelineGroup,
    page: number,
    signal?: AbortSignal,
  ) =>
    apiRequest(`/parcels/${id(parcelId)}/timeline`, parcelTimelineSchema, {
      query: { farmId, group, page, limit: TIMELINE_PAGE_SIZE },
      ...signalOption(signal),
    }),
  // With the soft-deleted products (switched off): kvartals keep their names (AN-214, owner Q274 b); pickers read `active`.
  products: (farmId: string, signal?: AbortSignal) =>
    apiPage('/products', productSchema, {
      query: { farmId, limit: LIST_LIMIT, includeDeleted: true },
      ...signalOption(signal),
    }),
  lakes: (farmId: string, signal?: AbortSignal) =>
    apiPage('/lakes', lakeSchema, {
      query: { farmId, limit: LIST_LIMIT },
      ...signalOption(signal),
    }),
  tenure: (farmId: string, parcelId: string, signal?: AbortSignal) =>
    apiRequest(`/parcels/${id(parcelId)}/tenure`, parcelTenureSchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  leaseSchedule: (farmId: string, parcelId: string, signal?: AbortSignal) =>
    apiRequest(`/parcels/${id(parcelId)}/lease-schedule`, leaseScheduleSchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  updateTenure: (parcelId: string, body: UpdateTenureRequest) =>
    apiRequest(`/parcels/${id(parcelId)}/tenure`, parcelTenureSchema, { method: 'PATCH', body }),
  /** Wizard figures while typing (AN-15). NOT IN BACKEND YET, mocked in MSW. */
  preview: (body: ParcelPreviewRequest, signal?: AbortSignal) =>
    apiRequest('/parcels/preview', parcelPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  create: (body: CreateParcelRequest) =>
    apiRequest('/parcels', parcelSchema, { method: 'POST', body }),
  update: (parcelId: string, body: UpdateParcelRequest) =>
    apiRequest(`/parcels/${id(parcelId)}`, parcelSchema, { method: 'PATCH', body }),
  /** The linked records that decide delete or archive (AN-17). NOT IN BACKEND YET, mocked in MSW. */
  links: (farmId: string, parcelId: string) =>
    apiRequest(`/parcels/${id(parcelId)}/links`, parcelLinksSchema, { query: { farmId } }),
  /** Hard delete of an unlinked kvartal; 409 `LOCKED` with the counts otherwise (AN-17). */
  remove: (farmId: string, parcelId: string) =>
    apiCommand(`/parcels/${id(parcelId)}`, { method: 'DELETE', query: { farmId } }),
};
