import type { z } from 'zod';
import { apiPage, apiRequest } from '@/shared/api';
import {
  attendanceDaySchema,
  attendanceReportSchema,
  completePreviewSchema,
  employeeSchema,
  fuelTankOptionSchema,
  lakeOptionSchema,
  machineOptionSchema,
  planPreviewSchema,
  stockBatchSchema,
  taskTypeSchema,
  workEntrySchema,
  workerCategorySchema,
} from '../schemas';
import type {
  AttendanceRequest,
  CompletePreviewRequest,
  CompleteRequest,
  CreatePlanRequest,
  JournalFilters,
  PlanRequest,
  PhiResolutionRequest,
  WaterRequest,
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
  else if (filters.status === 'PHI') query.phi = 'true';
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
  stock: (farmId: string) => [...fieldWorkKeys.farm(farmId), 'stock-batches'] as const,
  /** Machinery options read by the forms; under the farm key so a 409 R-47 refresh reloads the tank balances. */
  machines: (farmId: string) => [...fieldWorkKeys.farm(farmId), 'machine-options'] as const,
  fuelTanks: (farmId: string) => [...fieldWorkKeys.farm(farmId), 'fuel-tank-options'] as const,
  lakes: (farmId: string) => [...fieldWorkKeys.farm(farmId), 'lake-options'] as const,
  attendanceDays: (farmId: string, from: string, to: string) =>
    [...fieldWorkKeys.farm(farmId), 'attendance-days', from, to] as const,
  attendanceReport: (farmId: string, month: string) =>
    [...fieldWorkKeys.farm(farmId), 'attendance-report', month] as const,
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
  /** Batches in stock (PLAN-materials M-k); `state` is an (inferred) parameter name (3.07 table). */
  stockBatches: (farmId: string, signal?: AbortSignal) =>
    allPages('/materials/batches', stockBatchSchema, { farmId, state: 'IN_STOCK' }, signal),
  /** Option lists of the machinery module (S12:228): plain arrays, not paged (inferred, AN-62). */
  machineOptions: (farmId: string, signal?: AbortSignal) =>
    apiRequest('/machines/options', machineOptionSchema.array(), {
      query: { farmId },
      ...signalOption(signal),
    }),
  fuelTankOptions: (farmId: string, signal?: AbortSignal) =>
    apiRequest('/fuel-tanks/options', fuelTankOptionSchema.array(), {
      query: { farmId },
      ...signalOption(signal),
    }),
  /** Lakes for the water fact (AN-69): a plain array like the machinery options (inferred). */
  lakeOptions: (farmId: string, signal?: AbortSignal) =>
    apiRequest('/lakes/options', lakeOptionSchema.array(), {
      query: { farmId },
      ...signalOption(signal),
    }),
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
  saveWater: (entryId: string, body: WaterRequest) =>
    apiRequest(`/work-entries/${id(entryId)}/water`, workEntrySchema, { method: 'PUT', body }),
  resolvePhi: (entryId: string, body: PhiResolutionRequest) =>
    apiRequest(`/work-entries/${id(entryId)}/phi-resolution`, workEntrySchema, {
      method: 'PUT',
      body,
    }),
  undoPhi: (entryId: string, farmId: string) =>
    apiRequest(`/work-entries/${id(entryId)}/phi-resolution`, workEntrySchema, {
      method: 'DELETE',
      query: { farmId },
    }),
  /** `status=PENDING` without a range: every day still waiting for the Sahib (AN-60, inferred param). */
  attendanceDays: (
    farmId: string,
    from: string,
    to: string,
    status: 'PENDING' | undefined,
    signal?: AbortSignal,
  ) =>
    allPages(
      '/attendance-days',
      attendanceDaySchema,
      { farmId, ...(from ? { from } : {}), ...(to ? { to } : {}), ...(status ? { status } : {}) },
      signal,
    ),
  saveAttendanceDay: (day: string, body: AttendanceRequest) =>
    apiRequest(`/attendance-days/${id(day)}`, attendanceDaySchema, { method: 'PUT', body }),
  approveAttendanceDay: (day: string, farmId: string) =>
    apiRequest(`/attendance-days/${id(day)}/approve`, attendanceDaySchema, {
      method: 'POST',
      body: { farmId },
    }),
  attendanceReport: (farmId: string, month: string, signal?: AbortSignal) =>
    apiRequest('/work-entries/attendance', attendanceReportSchema, {
      query: { farmId, month },
      ...signalOption(signal),
    }),
  cancel: (entryId: string, farmId: string, reason: string) =>
    apiRequest(`/work-entries/${id(entryId)}/cancel`, workEntrySchema, {
      method: 'POST',
      body: { farmId, reason },
    }),
};
