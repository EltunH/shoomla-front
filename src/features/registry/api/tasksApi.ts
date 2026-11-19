import { useMutation } from '@tanstack/react-query';
import { apiAllPages, apiRequest, farmScopeQuery, isApiError, queryRoots } from '@/shared/api';
import { taskTypeCreatedSchema, taskTypeRowSchema } from '../schemas';
import type { TaskTypeFields, TaskTypeRow } from '../types';
import { catalogApi, catalogKeys, useInvalidateCatalog } from './catalogApi';

const api = catalogApi<TaskTypeRow, TaskTypeFields>('/task-types', taskTypeRowSchema);

/**
 * «Reyestr › Əməliyyatlar» (AN-224): `GET /v1/task-types`, the list field work reads too (its own key, its own schema);
 * no `farmId` = the «Bütün bağlar» merge (AN-5). The legacy «Fertiqasiya (suvarma+dərman)» stays for old lines only and
 * is not a registry row (P:7616, AN-143 key). A write (a toggle, a norm, a switch, a rename, a new task) reaches field
 * work: the pickers, the journal names and groups, the complete dialog's material step and below-norm check; a
 * «+ Yeni vahid» written with a task is a units row.
 */
export const tasksSource = {
  segment: 'tasks',
  invalidates: [queryRoots.fieldWork, catalogKeys.tab('units')],
  api: {
    ...api,
    list: async (farmId: string | null, signal?: AbortSignal) =>
      (await apiAllPages('/task-types', taskTypeRowSchema, farmScopeQuery(farmId), signal)).filter(
        (row) => row.systemKey !== 'LEGACY_FERTIGATION',
      ),
    /** The created row with the «+ Yeni vahid» written with it (owner Q247 a). */
    create: (body: TaskTypeFields) =>
      apiRequest('/task-types', taskTypeCreatedSchema, { method: 'POST', body }),
  },
} as const;

/** A 422 on the norm field (owner Q236 a): the backend refuses anything but empty or a number > 0. */
export const isNormError = (error: unknown) =>
  isApiError(error) && error.code === 'VALIDATION' && error.field === 'norm';

/** «Yeni əməliyyat növü»: the created row with `createdUnit` (the shared create hook types the plain row). */
export function useCreateTaskType() {
  const invalidate = useInvalidateCatalog(tasksSource);
  return useMutation({
    mutationFn: (body: TaskTypeFields) => tasksSource.api.create(body),
    onSuccess: invalidate,
  });
}
