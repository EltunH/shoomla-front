import { apiAllPages, apiPage, apiRequest, signalOption } from '@/shared/api';
import {
  machineDetailSchema,
  machineServiceSchema,
  machineOptionSchema,
  machineSchema,
  machineTypeSchema,
  type MachineClass,
  type MachineRegisterRow,
} from '../schemas';

export const machineryKeys = {
  all: ['machinery'] as const,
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
   * `/machines/options` (MACHINE_LIST READ, the Operator; no model there).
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
    return options.map((option) => ({ ...option, farmId, model: null }));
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
};
