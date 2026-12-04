import { useInfiniteQuery, useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAccess } from '@/features/farm-scope';
import { machineTypeName } from '@/features/registry';
import { readsMachines } from '../permissions';
import type { HistoryPeriod, MachineClass } from '../schemas';
import { machineryApi, machineryKeys } from './machineryApi';

/**
 * One read per orchard merged in the orchards' order («Bütün bağlar»: `farmId` is required, BE 403 without it); one
 * failed orchard fails the whole list (as AG1-27), the retry reads the failed ones again.
 */
function merged<T>(results: UseQueryResult<T[]>[]) {
  const failed = results.filter((result) => result.isError);
  return {
    data: results.every((result) => result.data)
      ? results.flatMap((result) => result.data ?? [])
      : undefined,
    isError: failed.length > 0,
    error: failed[0]?.error ?? null,
    refetch: () => {
      for (const result of failed) void result.refetch();
    },
  };
}

/** The opened card (TX2-2): read on open. */
export function useMachineDetail(farmId: string, machineId: string) {
  return useQuery({
    queryKey: machineryKeys.detail(farmId, machineId),
    queryFn: ({ signal }) => machineryApi.detail(farmId, machineId, signal),
  });
}

/** The farm's machine types, both classes (the add form's «Növ», TX4). */
export function useMachineTypes(farmId: string) {
  return useQuery({
    queryKey: machineryKeys.types(farmId),
    queryFn: ({ signal }) => machineryApi.types(farmId, signal),
  });
}

/** The card's «Baxım» tab: the journal, read when the tab is open. */
export function useMachineServices(farmId: string, machineId: string, enabled: boolean) {
  return useQuery({
    queryKey: machineryKeys.services(farmId, machineId),
    queryFn: ({ signal }) => machineryApi.services(farmId, machineId, signal),
    enabled,
  });
}

/** The card's «İş tarixçəsi»: pages of 20 in the period, read while the tab is open. */
export function useMachineHistory(farmId: string, machineId: string, period: HistoryPeriod) {
  return useInfiniteQuery({
    queryKey: machineryKeys.history(farmId, machineId, period),
    queryFn: ({ pageParam, signal }) =>
      machineryApi.history(farmId, machineId, period, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: ({ meta }) =>
      meta.page * meta.limit < meta.total ? meta.page + 1 : undefined,
  });
}

/** The open tab's machines with their figures. */
export function useMachineList(farmIds: readonly string[], machineClass: MachineClass) {
  return useQueries({
    queries: farmIds.map((farmId) => ({
      queryKey: machineryKeys.list(farmId, machineClass),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        machineryApi.list(farmId, machineClass, signal),
    })),
    combine: merged,
  });
}

const CLASSES: readonly MachineClass[] = ['SELF_PROPELLED', 'IMPLEMENT'];

/** The chips' counts: `meta.total` per class, summed over the orchards; null until every read is in. */
export function useMachineCounts(farmIds: readonly string[]) {
  return useQueries({
    queries: CLASSES.flatMap((machineClass) =>
      farmIds.map((farmId) => ({
        queryKey: machineryKeys.count(farmId, machineClass),
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          machineryApi.count(farmId, machineClass, signal),
      })),
    ),
    combine: (results) => {
      const total = (index: number) => {
        const part = results.slice(index * farmIds.length, (index + 1) * farmIds.length);
        return part.every((result) => result.data !== undefined)
          ? part.reduce((sum, result) => sum + result.data, 0)
          : null;
      };
      return { SELF_PROPELLED: total(0), IMPLEMENT: total(1) };
    },
  });
}

/** The register rows other modules name machines by (the Materiallar mirror, the Ziyan journal). */
export function useMachineRegister(
  farmIds: readonly string[],
  machineClass: MachineClass | null,
  enabled = true,
) {
  const fromOptions = !readsMachines(useAccess());
  return useQueries({
    queries: farmIds.map((farmId) => ({
      queryKey: machineryKeys.register(farmId, machineClass, fromOptions),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        machineryApi.register(farmId, machineClass, fromOptions, signal),
      enabled,
    })),
    combine: merged,
  });
}

/**
 * A machine type's label by id over the orchards' type lists: a system type by its `systemKey` (the backend sends
 * English names, TX1-42 / AN-369), a user's own by its name; null while unread or not listed.
 */
export function useMachineTypeLabel(farmIds: readonly string[]) {
  const { t } = useTranslation();
  const lists = useQueries({
    queries: farmIds.map((farmId) => ({
      queryKey: machineryKeys.types(farmId),
      queryFn: ({ signal }: { signal: AbortSignal }) => machineryApi.types(farmId, signal),
    })),
  });
  const types = new Map(lists.flatMap((list) => list.data ?? []).map((type) => [type.id, type]));
  return (typeId: string) => {
    const type = types.get(typeId);
    return type ? machineTypeName(type, t) : null;
  };
}
