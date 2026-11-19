import { apiAllPages, farmScopeQuery, queryRoots } from '@/shared/api';
import { workerCategoryRowSchema } from '../schemas';
import type { WorkerCategoryFields, WorkerCategoryRow } from '../types';
import { catalogApi } from './catalogApi';

const api = catalogApi<WorkerCategoryRow, WorkerCategoryFields>(
  '/worker-categories',
  workerCategoryRowSchema,
);

/**
 * «Reyestr › Günəmuzd kateqoriyaları» (AN-253): `GET /v1/worker-categories`, the paged list field work reads for its
 * crew pickers (its own key, its own schema); no `farmId` = every held orchard («Bütün bağlar», AN-5). A write (create,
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
