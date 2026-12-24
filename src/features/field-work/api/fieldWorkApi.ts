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
  entryDetailSchema,
  fuelTankOptionSchema,
  journalImportDryRunSchema,
  journalImportResultSchema,
  machineOptionDtoSchema,
  machineTypeSchema,
  planPreviewSchema,
  stockBatchSchema,
  stockCategorySchema,
  taskTypeSchema,
  workEntrySchema,
  workerCategorySchema,
  workPlanSchema,
} from '../schemas';
import type { ApiBody, ApiQuery } from '@/shared/api/contract';
import type {
  AttendanceRequest,
  CompletePreviewRequest,
  CompleteRequest,
  CreatePlanRequest,
  JournalFilters,
  MachineOption,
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

/** «Bütün bağlar» journal: `farmId=all`, the backend lists every orchard in the user's scope (AN-150, owner Q446 a). */
export const ALL_FARMS_KEY = '*all';

/** The field-work group → openapi `group` (IRRIGATION = WATER «Suvarma», SPRAY_FERT = CHEMICAL «Dərman-gübrə»). */
const API_GROUP = { GENERAL: 'GENERAL', IRRIGATION: 'WATER', SPRAY_FERT: 'CHEMICAL' } as const;

/** The journal query by the openapi keys (an undeclared key fails typecheck); the values as the URL sends them. */
type JournalQuery = {
  [Key in Exclude<keyof ApiQuery<'/v1/work-entries', 'get'>, 'page' | 'limit'>]?: string;
} & { farmId: string };

/**
 * Filter query: empty values are left out; «Norma altı» / «Doza kənarı» are the backend's boolean filters. One kvartal
 * id goes as `parcelId`; several (one name on several orchards) and the PHI chip filter the rows read (owner Q539 a).
 */
function journalQuery(
  farmId: string | null,
  filters: JournalFilters,
  parcelId: string | undefined,
) {
  const query: JournalQuery = { farmId: farmScopeQuery(farmId).farmId };
  if (filters.from) query.from = filters.from;
  if (filters.to) query.to = filters.to;
  if (parcelId) query.parcelId = parcelId;
  if (filters.group) query.group = API_GROUP[filters.group];
  if (filters.status === 'BELOW_NORM') query.belowNorm = 'true';
  else if (filters.status === 'DOSE_DEVIATION') query.doseDeviation = 'true';
  else if (filters.status && filters.status !== 'PHI') query.status = filters.status;
  return query;
}

/**
 * The journal (owner Q539 a): the range read, and in the untouched default view (`keepPending`, P:10998-11004, AN-50)
 * a second read `status=PENDING` without dates whose rows newer than the range come before it and older ones after it,
 * each part in the backend's order (newest day first). Several kvartal ids and the PHI chip keep the rows read by
 * `parcelId` / `phiFlag`; nothing is counted or sorted here.
 */
async function readJournal(farmId: string | null, filters: JournalFilters, signal?: AbortSignal) {
  const ids = filters.parcelId ? filters.parcelId.split(',') : [];
  const query = journalQuery(farmId, filters, ids.length === 1 ? ids[0] : undefined);
  const keepsPending =
    Boolean(filters.keepPending) && (filters.status === '' || filters.status === 'PENDING');
  const { from: _from, to: _to, ...undated } = query;
  const [range, pending] = await Promise.all([
    apiAllPages('/work-entries', workEntrySchema, query, signal),
    keepsPending
      ? apiAllPages('/work-entries', workEntrySchema, { ...undated, status: 'PENDING' }, signal)
      : [],
  ]);
  const seen = new Set(range.map((row) => row.id));
  const outside = pending.filter((row) => !seen.has(row.id));
  const rows = [
    ...outside.filter((row) => filters.to !== '' && row.businessDate > filters.to),
    ...range,
    ...outside.filter((row) => filters.to === '' || row.businessDate <= filters.to),
  ];
  return rows
    .filter((row) => ids.length < 2 || (row.parcelId !== null && ids.includes(row.parcelId)))
    .filter((row) => filters.status !== 'PHI' || row.phi !== null);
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
  journal: readJournal,
  entry: (farmId: string, entryId: string, signal?: AbortSignal) =>
    apiRequest(`/work-entries/${id(entryId)}`, entryDetailSchema, {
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
  /**
   * The farm's batches (openapi, no state filter: spent ones too, BW8h1 D-h5), each with its material's store category
   * from the stock rows; the readers keep those with stock.
   */
  stockBatches: async (farmId: string, signal?: AbortSignal) => {
    const [batches, stock] = await Promise.all([
      apiAllPages('/materials/batches', stockBatchSchema, { farmId }, signal),
      apiAllPages('/materials/stock', stockCategorySchema, { farmId }, signal),
    ]);
    const categories = new Map(stock.map((row) => [row.materialId, row.category]));
    return batches.map((batch) => ({
      ...batch,
      category: categories.get(batch.materialId) ?? null,
    }));
  },
  /**
   * The machinery options (openapi, paged, BW8g4): the machines with their type row joined by `typeId` from the farm's
   * machine types (a system type's label by `systemKey`; an unlisted type null, «—»).
   */
  machineOptions: async (farmId: string, signal?: AbortSignal): Promise<MachineOption[]> => {
    const [machines, types] = await Promise.all([
      apiAllPages('/machines/options', machineOptionDtoSchema, { farmId }, signal),
      apiAllPages('/machine-types', machineTypeSchema, { farmId }, signal),
    ]);
    return machines.map(({ machineClass, typeId, ...machine }) => {
      const type = types.find((row) => row.id === typeId);
      return {
        ...machine,
        class: machineClass,
        type: type ? { systemKey: type.systemKey, name: type.name } : null,
      };
    });
  },
  fuelTankOptions: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/fuel-tanks/options', fuelTankOptionSchema, { farmId }, signal),
  /** A refusal leaves the drawer's figures «—»; the save answers with its reason. */
  previewPlan: (body: PlanRequest, signal?: AbortSignal) =>
    apiRequest('/work-entries/preview', planPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** 201 `WorkPlanResponseDTO`: the plan, its rows, the day-over it keeps and the re-entry warnings (BW8g2). */
  createPlan: (body: CreatePlanRequest) =>
    apiRequest('/work-entries', workPlanSchema, { method: 'POST', body }),
  previewComplete: (entryId: string, body: CompletePreviewRequest, signal?: AbortSignal) =>
    apiRequest(`/work-entries/${id(entryId)}/complete-preview`, completePreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  complete: (entryId: string, body: CompleteRequest) =>
    apiRequest(`/work-entries/${id(entryId)}/complete`, entryDetailSchema, {
      method: 'POST',
      body,
    }),
  /** The detail's water fact (Q30 b): 200 `WorkEntryDetailResponseDTO`. */
  saveWater: (entryId: string, body: WaterRequest) =>
    apiRequest(`/work-entries/${id(entryId)}/water`, entryDetailSchema, {
      method: 'PUT',
      body,
    }),
  /** The PHI lot marked handled (openapi `ResolvePhiRequestDTO`, 200 the row; BW8g4). */
  resolvePhi: (entryId: string, body: PhiResolutionRequest) =>
    apiRequest(`/work-entries/${id(entryId)}/phi-resolution`, workEntrySchema, {
      method: 'POST',
      body,
    }),
  /** The mark taken back: `POST …/phi-reopen` with the body `{farmId}` (openapi, BW8g4). */
  reopenPhi: (entryId: string, farmId: string) =>
    apiRequest(`/work-entries/${id(entryId)}/phi-reopen`, workEntrySchema, {
      method: 'POST',
      body: { farmId } satisfies ApiBody<'/v1/work-entries/{id}/phi-reopen', 'post'>,
    }),
  /**
   * The orchard's days in [from, to]; without a range every day (the waiting ones are kept by the row's `status`: the
   * backend has no `status` filter, D-g2, BR-47). `farmId=all`: every orchard in scope («Bütün bağlar», BR-05).
   */
  attendanceDays: (farmId: string | null, from: string, to: string, signal?: AbortSignal) =>
    apiAllPages(
      '/attendance-days',
      attendanceDaySchema,
      {
        ...farmScopeQuery(farmId),
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
      } satisfies ApiQuery<'/v1/attendance-days', 'get'>,
      signal,
    ),
  saveAttendanceDay: (day: string, body: AttendanceRequest) =>
    apiRequest(`/attendance-days/${id(day)}`, attendanceDaySchema, { method: 'PUT', body }),
  /** `updatedAt` of the day as shown: rewritten since = 409 `3.0.4-1` (BE attendance-day.service.ts:171-174). */
  approveAttendanceDay: (day: string, farmId: string, updatedAt: string) =>
    apiRequest(`/attendance-days/${id(day)}/approve`, attendanceDaySchema, {
      method: 'POST',
      body: { farmId, updatedAt } satisfies ApiBody<'/v1/attendance-days/{day}/approve', 'post'>,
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
