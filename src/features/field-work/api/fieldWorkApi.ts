import type { z } from 'zod';
import { apiPage, apiRequest } from '@/shared/api';
import {
  completePreviewSchema,
  employeeSchema,
  planPreviewSchema,
  taskTypeSchema,
  workEntrySchema,
  workerCategorySchema,
} from '../schemas';
import type {
  CompletePreviewRequest,
  CompleteRequest,
  CreatePlanRequest,
  JournalFilters,
  PlanRequest,
} from '../types';

const LIST_LIMIT = 100; // backend maximum page size (CONVENTIONS K-10)

const signalOption = (signal?: AbortSignal) => (signal ? { signal } : {});
const id = (value: string) => encodeURIComponent(value);

/** Every page: the journal shows the whole date range like the prototype (no pager there). */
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

/** Filter query: empty values are left out; the two flag statuses are the backend's boolean filters. */
function journalQuery(farmId: string, filters: JournalFilters): Record<string, string> {
  const query: Record<string, string> = { farmId, from: filters.from, to: filters.to };
  if (filters.parcelId) query.parcelId = filters.parcelId;
  if (filters.group) query.group = filters.group;
  if (filters.status === 'BELOW_NORM') query.belowNorm = 'true';
  else if (filters.status === 'DOSE_DEVIATION') query.doseDeviation = 'true';
  else if (filters.status) query.status = filters.status;
  return query;
}

export const fieldWorkKeys = {
  all: ['field-work'] as const,
  farm: (farmId: string) => [...fieldWorkKeys.all, farmId] as const,
  journal: (farmId: string, filters: JournalFilters) =>
    [...fieldWorkKeys.farm(farmId), 'journal', filters] as const,
  total: (farmId: string) => [...fieldWorkKeys.farm(farmId), 'total'] as const,
  entry: (farmId: string, entryId: string) =>
    [...fieldWorkKeys.farm(farmId), 'entry', entryId] as const,
  catalogue: (farmId: string, name: 'task-types' | 'worker-categories' | 'employees') =>
    [...fieldWorkKeys.farm(farmId), 'catalogue', name] as const,
};

export const fieldWorkApi = {
  /** All lines of the farm (meta.total of a one-row page): the «N / M qeyd» counter (P:10861). */
  total: async (farmId: string, signal?: AbortSignal) =>
    (
      await apiPage('/work-entries', workEntrySchema, {
        query: { farmId, page: 1, limit: 1 },
        ...signalOption(signal),
      })
    ).meta.total,
  journal: (farmId: string, filters: JournalFilters, signal?: AbortSignal) =>
    allPages('/work-entries', workEntrySchema, journalQuery(farmId, filters), signal),
  entry: (farmId: string, entryId: string, signal?: AbortSignal) =>
    apiRequest(`/work-entries/${id(entryId)}`, workEntrySchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  taskTypes: (farmId: string, signal?: AbortSignal) =>
    allPages('/task-types', taskTypeSchema, { farmId }, signal),
  workerCategories: (farmId: string, signal?: AbortSignal) =>
    allPages('/worker-categories', workerCategorySchema, { farmId }, signal),
  employees: (farmId: string, signal?: AbortSignal) =>
    allPages('/employees', employeeSchema, { farmId }, signal),
  previewPlan: (body: PlanRequest, signal?: AbortSignal) =>
    apiRequest('/work-entries/preview', planPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  createPlan: (body: CreatePlanRequest) =>
    apiRequest('/work-entries', workEntrySchema.array(), { method: 'POST', body }),
  previewComplete: (entryId: string, body: CompletePreviewRequest, signal?: AbortSignal) =>
    apiRequest(`/work-entries/${id(entryId)}/complete-preview`, completePreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  complete: (entryId: string, body: CompleteRequest) =>
    apiRequest(`/work-entries/${id(entryId)}/complete`, workEntrySchema, { method: 'POST', body }),
  cancel: (entryId: string, farmId: string, reason: string) =>
    apiRequest(`/work-entries/${id(entryId)}/cancel`, workEntrySchema, {
      method: 'POST',
      body: { farmId, reason },
    }),
};
