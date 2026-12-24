import { addDaysIso } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import {
  apiAllPages,
  apiPage,
  apiPageWith,
  apiRequest,
  queryRoots,
  signalOption,
} from '@/shared/api';
import {
  machineCardSchema,
  machineDetailSchema,
  type CreateMachineBody,
  type CreateMachineTypeBody,
  type UpdateMachineBody,
  machineServiceSchema,
  machineOptionSchema,
  machineSchema,
  machineTypeSchema,
  machineWorkMetaSchema,
  machineWorkSchema,
  type HistoryPeriod,
  type MachineClass,
  type MachineRegisterRow,
} from '../schemas';

export const machineryKeys = {
  all: queryRoots.machinery,
  farm: (farmId: string) => [...machineryKeys.all, farmId] as const,
  list: (farmId: string, machineClass: MachineClass) =>
    [...machineryKeys.farm(farmId), 'list', machineClass] as const,
  count: (farmId: string, machineClass: MachineClass) =>
    [...machineryKeys.farm(farmId), 'count', machineClass] as const,
  register: (farmId: string, machineClass: MachineClass | null, fromOptions: boolean) =>
    [...machineryKeys.farm(farmId), 'register', machineClass, fromOptions] as const,
  types: (farmId: string) => [...machineryKeys.farm(farmId), 'types'] as const,
  detail: (farmId: string, machineId: string) =>
    [...machineryKeys.farm(farmId), 'detail', machineId] as const,
  services: (farmId: string, machineId: string) =>
    [...machineryKeys.farm(farmId), 'services', machineId] as const,
  history: (farmId: string, machineId: string, period: HistoryPeriod) =>
    [...machineryKeys.farm(farmId), 'history', machineId, period] as const,
};

/** The history's page size (P:11252). */
export const HISTORY_PAGE = 20;

/** The period's `from` / `to` on the farm's day (P:11258-11260): the last 30 days, this calendar year, or none. */
const periodQuery = (period: HistoryPeriod): Record<string, string> => {
  const today = todayIso();
  if (period === 'last30') return { from: addDaysIso(today, -30) };
  if (period === 'year')
    return { from: `${today.slice(0, 4)}-01-01`, to: `${today.slice(0, 4)}-12-31` };
  return {};
};

const classQuery = (machineClass: MachineClass | null): Record<string, string> =>
  machineClass ? { machineClass } : {};

export const machineryApi = {
  /** Every machine of the class on the farm, all pages, in the backend's order (name key, id). */
  list: (farmId: string, machineClass: MachineClass, signal?: AbortSignal) =>
    apiAllPages('/machines', machineSchema, { farmId, machineClass }, signal),
  /** The class's `meta.total` (the tab chip), one row read. */
  count: async (farmId: string, machineClass: MachineClass, signal?: AbortSignal) =>
    (
      await apiPage('/machines', machineSchema, {
        query: { farmId, machineClass, page: 1, limit: 1 },
        ...signalOption(signal),
      })
    ).meta.total,
  /**
   * The register rows other modules name machines by: `/machines` for a role with the MACHINERY read, else
   * `/machines/options` (MACHINE_LIST READ, the Operator; no model, no price there).
   */
  register: async (
    farmId: string,
    machineClass: MachineClass | null,
    fromOptions: boolean,
    signal?: AbortSignal,
  ): Promise<MachineRegisterRow[]> => {
    const query = { farmId, ...classQuery(machineClass) };
    if (!fromOptions) return apiAllPages('/machines', machineSchema, query, signal);
    const options = await apiAllPages('/machines/options', machineOptionSchema, query, signal);
    return options.map((option) => ({ ...option, farmId, model: null, buyPrice: null }));
  },
  types: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/machine-types', machineTypeSchema, { farmId }, signal),
  /** The opened card: every figure and its newest service line (`GET /v1/machines/{id}?farmId`). */
  detail: (farmId: string, machineId: string, signal?: AbortSignal) =>
    apiRequest(`/machines/${encodeURIComponent(machineId)}`, machineDetailSchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  /** The service journal, every page, newest day first (the backend's order, machine-service.repo.ts:44-48). */
  services: (farmId: string, machineId: string, signal?: AbortSignal) =>
    apiAllPages(
      `/machines/${encodeURIComponent(machineId)}/services`,
      machineServiceSchema,
      { farmId },
      signal,
    ),
  /** One page of the machine's work history and the period's sum (AN-372 / BR-143: mock-only route, 404 on the backend). */
  history: (
    farmId: string,
    machineId: string,
    period: HistoryPeriod,
    page: number,
    signal?: AbortSignal,
  ) =>
    apiPageWith(
      `/machines/${encodeURIComponent(machineId)}/work-entries`,
      machineWorkSchema,
      machineWorkMetaSchema,
      {
        query: { farmId, ...periodQuery(period), page, limit: HISTORY_PAGE },
        ...signalOption(signal),
      },
    ),
  /** `POST /v1/machines` (TX4): a retry with the same `clientUuid` returns the card it created. */
  create: (body: CreateMachineBody) =>
    apiRequest('/machines', machineCardSchema, { method: 'POST', body }),
  /** `PATCH /v1/machines/{id}`: the changed keys, `null` clears, under the `updatedAt` read. */
  update: (machineId: string, body: UpdateMachineBody) =>
    apiRequest(`/machines/${encodeURIComponent(machineId)}`, machineCardSchema, {
      method: 'PATCH',
      body,
    }),
  /** `POST /v1/machine-types`: a farm's own type of one class (unique by the catalogue key, 422 3.10.5-unique). */
  createType: (body: CreateMachineTypeBody) =>
    apiRequest('/machine-types', machineTypeSchema, { method: 'POST', body }),
};
