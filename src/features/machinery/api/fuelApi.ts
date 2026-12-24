import { useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiAllPages, apiPage, apiPageWith, apiRequest, signalOption } from '@/shared/api';
import { fuelDebtSchema, fuelMoveSchema, fuelTankSchema } from '../fuelSchemas';
import { machineWorkMetaSchema, machineWorkSchema } from '../schemas';
import { machineryKeys } from './machineryApi';

/** The journal's window (P:11303 «son 60 qeyd»): one page of 60, newest first. */
export const JOURNAL_LIMIT = 60;

export const fuelKeys = {
  tanks: (farmId: string) => [...machineryKeys.farm(farmId), 'fuel', 'tanks'] as const,
  moves: (farmId: string) => [...machineryKeys.farm(farmId), 'fuel', 'moves'] as const,
  move: (farmId: string, id: string) =>
    [...machineryKeys.farm(farmId), 'fuel', 'move', id] as const,
  debts: (farmId: string) => [...machineryKeys.farm(farmId), 'fuel', 'debts'] as const,
};

export const fuelApi = {
  tanks: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/fuel-tanks', fuelTankSchema, { farmId }, signal),
  moves: async (farmId: string, signal?: AbortSignal) =>
    (
      await apiPage('/fuel-moves', fuelMoveSchema, {
        query: { farmId, page: 1, limit: JOURNAL_LIMIT },
        ...signalOption(signal),
      })
    ).items,
  move: (farmId: string, id: string, signal?: AbortSignal) =>
    apiRequest(`/fuel-moves/${encodeURIComponent(id)}`, fuelMoveSchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  debts: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/fuel/external-debts', fuelDebtSchema, { farmId }, signal),
  /**
   * The issue's «İş qeydinə bağla» (TX8-10, P:11363): the machine's newest 25 work rows, CANCELLED left out, from the
   * TX3 history route; a reader without the field-work right gets a 403, then the link does not show.
   */
  machineEntries: async (farmId: string, machineId: string, signal?: AbortSignal) =>
    (
      await apiPageWith(
        `/machines/${encodeURIComponent(machineId)}/work-entries`,
        machineWorkSchema,
        machineWorkMetaSchema,
        { query: { farmId, page: 1, limit: LINK_LIMIT }, ...signalOption(signal) },
      )
    ).items.filter((row) => row.machineId === machineId),
};

const LINK_LIMIT = 25;

/** The machine's work rows the issue can link (TX8-10); off until a machine is chosen. */
export function useMachineEntries(farmId: string, machineId: string) {
  return useQuery({
    queryKey: [...machineryKeys.farm(farmId), 'fuel', 'entries', machineId],
    queryFn: ({ signal }) => fuelApi.machineEntries(farmId, machineId, signal),
    enabled: machineId !== '',
    retry: false,
  });
}

/** One read per orchard; the data once every read is in, the first error, a retry of the failed reads. */
function merged<T>(results: UseQueryResult<T[]>[]) {
  const failed = results.filter((result) => result.isError);
  return {
    data: results.every((result) => result.data)
      ? results.map((result) => result.data ?? [])
      : undefined,
    isError: failed.length > 0,
    error: failed[0]?.error ?? null,
    refetch: () => {
      for (const result of failed) void result.refetch();
    },
  };
}

/** The orchards' tanks, per orchard in the orchards' order. */
export function useFuelTanks(farmIds: readonly string[]) {
  return useQueries({
    queries: farmIds.map((farmId) => ({
      queryKey: fuelKeys.tanks(farmId),
      queryFn: ({ signal }: { signal: AbortSignal }) => fuelApi.tanks(farmId, signal),
    })),
    combine: merged,
  });
}

/** The orchards' litre debts, per orchard (TX-Q11: the backend reads them per farm). */
export function useFuelDebts(farmIds: readonly string[], enabled: boolean) {
  return useQueries({
    queries: farmIds.map((farmId) => ({
      queryKey: fuelKeys.debts(farmId),
      queryFn: ({ signal }: { signal: AbortSignal }) => fuelApi.debts(farmId, signal),
      enabled,
    })),
    combine: merged,
  });
}

/** The journal: each orchard's newest 60, merged newest first (day, then written), the first 60 kept. */
export function useFuelMoves(farmIds: readonly string[], enabled: boolean) {
  return useQueries({
    queries: farmIds.map((farmId) => ({
      queryKey: fuelKeys.moves(farmId),
      queryFn: ({ signal }: { signal: AbortSignal }) => fuelApi.moves(farmId, signal),
      enabled,
    })),
    combine: (results) => {
      const all = merged(results);
      return {
        ...all,
        data: all.data
          ?.flat()
          .sort(
            (a, b) =>
              b.businessDate.localeCompare(a.businessDate) ||
              b.createdAt.localeCompare(a.createdAt),
          )
          .slice(0, JOURNAL_LIMIT),
      };
    },
  });
}

/** The detail dialog's read (TX6-42). */
export function useFuelMove(farmId: string, id: string) {
  return useQuery({
    queryKey: fuelKeys.move(farmId, id),
    queryFn: ({ signal }) => fuelApi.move(farmId, id, signal),
  });
}
