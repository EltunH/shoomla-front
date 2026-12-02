import { apiAllPages, apiRequest, farmScopeQuery, queryRoots } from '@/shared/api';
import {
  catalogImportResultSchema,
  partyExportFileSchema,
  workerCategoryRowSchema,
} from '../schemas';
import type { WorkerCategoryFields, WorkerCategoryRow } from '../types';
import { catalogApi } from './catalogApi';

const api = catalogApi<WorkerCategoryRow, WorkerCategoryFields>(
  '/worker-categories',
  workerCategoryRowSchema,
);

/**
 * «Reyestr › Günəmuzd kateqoriyaları» (openapi `/v1/worker-categories`, BW8b4): the paged list field work reads for its
 * crew pickers (its own key, its own schema); `farmId=all` = every held orchard («Bütün bağlar», AN-5). A write (create,
 * edit, switch, delete) reaches the crew pickers, the attendance day-wage block and the wage balances (AN-256).
 */
export const workersSource = {
  segment: 'workers',
  invalidates: [queryRoots.fieldWork, queryRoots.finance],
  api: {
    ...api,
    list: (farmId: string | null, signal?: AbortSignal) =>
      apiAllPages('/worker-categories', workerCategoryRowSchema, farmScopeQuery(farmId), signal),
  },
} as const;

/**
 * BF1b (owner Q250 a): the catalogue file routes, NOT IN BACKEND YET. `POST /v1/imports/worker-categories` (BR-99, the
 * materials import's shape: `dryRun` checks every row and writes nothing, a write is all or nothing, owner Q160 b) and
 * `GET /v1/worker-categories/export` (BR-100, AN-9: the file the backend builds; `farmId` null = «Bütün bağlar»).
 */
export const workerCategoryFileApi = {
  importCatalog: (body: { farmId: string; csv: string; dryRun: boolean }, signal?: AbortSignal) =>
    apiRequest('/imports/worker-categories', catalogImportResultSchema, {
      method: 'POST',
      body,
      ...(signal ? { signal } : {}),
    }),
  exportFile: (farmId: string | null) =>
    apiRequest('/worker-categories/export', partyExportFileSchema, {
      query: farmScopeQuery(farmId),
    }),
};
