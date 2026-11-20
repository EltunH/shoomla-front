import { apiAllPages, farmScopeQuery, isApiError, queryRoots } from '@/shared/api';
import { taskTypeRowSchema } from '../schemas';
import { orderTaskTypes, taskTypeName } from '../systemLabels';
import type { TaskTypeFields, TaskTypeRow } from '../types';
import { catalogApi } from './catalogApi';
import { unitsSource } from './unitsApi';

const api = catalogApi<TaskTypeRow, TaskTypeFields>('/task-types', taskTypeRowSchema);

/**
 * «Reyestr › Əməliyyatlar» (openapi `/v1/task-types`, BW8b4): the orchard's task types, the list field work reads too
 * (its own key, its own schema); `farmId=all` = the «Bütün bağlar» merge (AN-5). The backend sends the unit by id: the
 * list joins the units (a lookup, nothing counted), base rows first in the label map's order (AN-202). The legacy
 * «Fertiqasiya (suvarma+dərman)» stays for old lines only and is not a registry row (P:7616, AN-143; no backend row,
 * BW8g). A write (a toggle, a switch, a rename, a new task) reaches field work: the pickers, the journal names and
 * groups, the complete dialog's material step.
 */
export const tasksSource = {
  segment: 'tasks',
  name: taskTypeName,
  invalidates: [queryRoots.fieldWork],
  api: {
    ...api,
    list: async (farmId: string | null, signal?: AbortSignal): Promise<TaskTypeRow[]> => {
      const [tasks, units] = await Promise.all([
        apiAllPages('/task-types', taskTypeRowSchema, farmScopeQuery(farmId), signal),
        unitsSource.api.list(null, signal),
      ]);
      return orderTaskTypes(tasks.filter((row) => row.systemKey !== 'LEGACY_FERTIGATION')).map(
        (task) => ({
          ...task,
          unit:
            task.unitId === null ? null : (units.find((unit) => unit.id === task.unitId) ?? null),
        }),
      );
    },
  },
} as const;

/** A 422 of a task type write: its rule (`3.10.5-unit`, `3.10.5-work-group`, …) and the field it blames. */
export const taskRefusal = (error: unknown) =>
  isApiError(error) && error.code === 'VALIDATION'
    ? { rule: error.rule, field: error.field }
    : undefined;
