import { materialKeys } from '@/features/materials';
import { readUnits } from '@/features/registry';
import {
  apiAllPages,
  apiPage,
  apiRequest,
  farmScopeQuery,
  isApiError,
  queryRoots,
  signalOption,
} from '@/shared/api';
import {
  attendanceDaySchema,
  attendanceReportSchema,
  completePreviewSchema,
  employeeSchema,
  fuelTankOptionSchema,
  journalImportDryRunSchema,
  journalImportResultSchema,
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

const id = (value: string) => encodeURIComponent(value);

/** The mapped journal import rows of one orchard (AN-201): each with its file line and its field cells. */
export type JournalImportRequest = {
  farmId: string;
  rows: readonly Record<string, string | number>[];
};

/** Filter query: empty values are left out; the two flag statuses are the backend's boolean filters. */
/** «Bütün bağlar» journal: `farmId=all`, the backend lists every orchard in the user's scope (AN-150, owner Q446 a). */
export const ALL_FARMS_KEY = '*all';

function journalQuery(farmId: string | null, filters: JournalFilters): Record<string, string> {
  const query: Record<string, string> = {
    ...farmScopeQuery(farmId),
    from: filters.from,
    to: filters.to,
  };
  // One kvartal name may stand for a kvartal on several orchards (P:11009): its ids, comma-separated (AN-150).
  if (filters.parcelId) query.parcelIds = filters.parcelId;
  if (filters.group) query.group = filters.group;
  if (filters.keepPending) query.keepPending = 'true';
  if (filters.status === 'BELOW_NORM') query.belowNorm = 'true';
  else if (filters.status === 'DOSE_DEVIATION') query.doseDeviation = 'true';
  else if (filters.status === 'PHI') query.phi = 'true';
  else if (filters.status) query.status = filters.status;
  return query;
}

export const fieldWorkKeys = {
  all: queryRoots.fieldWork,
  farm: (farmId: string) => [...fieldWorkKeys.all, farmId] as const,
  journal: (farmId: string | null, filters: JournalFilters) =>
    [...fieldWorkKeys.farm(farmId ?? ALL_FARMS_KEY), 'journal', filters] as const,
  total: (farmId: string | null) =>
    [...fieldWorkKeys.farm(farmId ?? ALL_FARMS_KEY), 'total'] as const,
  entry: (farmId: string, entryId: string) =>
    [...fieldWorkKeys.farm(farmId), 'entry', entryId] as const,
  catalogue: (farmId: string, name: 'task-types' | 'worker-categories' | 'employees') =>
    [...fieldWorkKeys.farm(farmId), 'catalogue', name] as const,
  /** Under the materials keys: a purchase refreshes it, and a completion refreshes the warehouse through it. */
  stock: (farmId: string) => [...materialKeys.farm(farmId), 'field-work-batches'] as const,
  /** Machinery options read by the forms; under the farm key so a 409 R-47 refresh reloads the tank balances. */
  machines: (farmId: string) => [...fieldWorkKeys.farm(farmId), 'machine-options'] as const,
  fuelTanks: (farmId: string) => [...fieldWorkKeys.farm(farmId), 'fuel-tank-options'] as const,
  lakes: (farmId: string) => [...fieldWorkKeys.farm(farmId), 'lake-options'] as const,
  attendanceDays: (farmId: string | null, from: string, to: string) =>
    [...fieldWorkKeys.farm(farmId ?? ALL_FARMS_KEY), 'attendance-days', from, to] as const,
  attendanceReport: (farmId: string | null, month: string) =>
    [...fieldWorkKeys.farm(farmId ?? ALL_FARMS_KEY), 'attendance-report', month] as const,
  /** Outside the farm key: the write's refresh of the farm must not re-run the closing modal's dry run. */
  importDryRun: (farmId: string) => [...fieldWorkKeys.all, 'import', farmId] as const,
};

export const fieldWorkApi = {
  /** All lines of the farm (meta.total of a one-row page): the «N / M qeyd» counter (P:10861). */
  total: async (farmId: string | null, signal?: AbortSignal) =>
    (
      await apiPage('/work-entries', workEntrySchema, {
        query: { ...farmScopeQuery(farmId), page: 1, limit: 1 },
        ...signalOption(signal),
      })
    ).meta.total,
  journal: (farmId: string | null, filters: JournalFilters, signal?: AbortSignal) =>
    apiAllPages('/work-entries', workEntrySchema, journalQuery(farmId, filters), signal),
  entry: (farmId: string, entryId: string, signal?: AbortSignal) =>
    apiRequest(`/work-entries/${id(entryId)}`, workEntrySchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  // Live rows, switched-off ones included (pickers read `active`); a deleted row's name comes from the record that
  // names it (owner Q450 a, AN-280).
  // The unit comes by id (openapi, BW8b4): the units list is read with it; a role the backend refuses it to keeps the
  // task types (their unit texts «—»).
  taskTypes: async (farmId: string, signal?: AbortSignal) => {
    const [rows, units] = await Promise.all([
      apiAllPages('/task-types', taskTypeSchema, { farmId }, signal),
      readUnits(signal).catch((error: unknown) => {
        if (isApiError(error) && error.status === 403) return [];
        throw error;
      }),
    ]);
    return rows.map((row) => ({
      ...row,
      unitRow: units.find((unit) => unit.id === row.unitId) ?? null,
    }));
  },
  workerCategories: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/worker-categories', workerCategorySchema, { farmId }, signal),
  employees: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/employees', employeeSchema, { farmId }, signal),
  /** Batches in stock (PLAN-materials M-k); `state` is an (inferred) parameter name (3.07 table). */
  stockBatches: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/materials/batches', stockBatchSchema, { farmId, state: 'IN_STOCK' }, signal),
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
  /**
   * `status=PENDING` without a range: every day still waiting for the Sahib (AN-60, inferred param). No `farmId`: the
   * days of every orchard in scope («Bütün bağlar», AN-151, inferred).
   */
  attendanceDays: (
    farmId: string | null,
    from: string,
    to: string,
    status: 'PENDING' | undefined,
    signal?: AbortSignal,
  ) =>
    apiAllPages(
      '/attendance-days',
      attendanceDaySchema,
      {
        ...farmScopeQuery(farmId),
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
        ...(status ? { status } : {}),
      },
      signal,
    ),
  saveAttendanceDay: (day: string, body: AttendanceRequest) =>
    apiRequest(`/attendance-days/${id(day)}`, attendanceDaySchema, { method: 'PUT', body }),
  approveAttendanceDay: (day: string, farmId: string) =>
    apiRequest(`/attendance-days/${id(day)}/approve`, attendanceDaySchema, {
      method: 'POST',
      body: { farmId },
    }),
  /** `farmId=all`: one sheet over every orchard in scope, a day of several orchards one row (AN-151, inferred). */
  attendanceReport: (farmId: string | null, month: string, signal?: AbortSignal) =>
    apiRequest('/work-entries/attendance', attendanceReportSchema, {
      query: { ...farmScopeQuery(farmId), month },
      ...signalOption(signal),
    }),
  /** AN-201: the backend checks every journal import row and writes nothing. */
  importDryRun: (body: JournalImportRequest, signal?: AbortSignal) =>
    apiRequest('/imports/work-entries', journalImportDryRunSchema, {
      method: 'POST',
      body: { ...body, dryRun: true },
      ...signalOption(signal),
    }),
  /** AN-201: all or nothing (owner Q160 b): one completed entry per new row, the rows stored before skipped. */
  importWrite: (body: JournalImportRequest) =>
    apiRequest('/imports/work-entries', journalImportResultSchema, {
      method: 'POST',
      body: { ...body, dryRun: false },
    }),
  cancel: (entryId: string, farmId: string, reason: string) =>
    apiRequest(`/work-entries/${id(entryId)}/cancel`, workEntrySchema, {
      method: 'POST',
      body: { farmId, reason },
    }),
};
