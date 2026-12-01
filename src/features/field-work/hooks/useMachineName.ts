import { useMachineOptionsQuery } from '../api/useFieldWorkQueries';
import type { WorkEntry } from '../types';

/**
 * The name of the line's machine (gate BG4 G-15): the line's own name (AN-62 extra) when sent, else the farm's machine
 * options by `machineId` (openapi `WorkEntryResponseDTO` carries the id only); «—» when neither names it.
 */
export function useMachineName(entry: Pick<WorkEntry, 'farmId' | 'machineId' | 'machineName'>) {
  const lookup = entry.machineName === null && entry.machineId !== null && entry.farmId !== '';
  const machines = useMachineOptionsQuery(entry.farmId, lookup);
  return (
    entry.machineName ??
    machines.data?.find((machine) => machine.id === entry.machineId)?.name ??
    '—'
  );
}
