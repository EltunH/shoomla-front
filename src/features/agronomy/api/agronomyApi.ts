import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { taskTypeSchema, workEntrySchema, type WorkEntry } from '@/features/field-work';
import { materialName } from '@/features/registry';
import {
  apiAllPages,
  apiPage,
  apiPageWith,
  apiRequest,
  isApiError,
  signalOption,
} from '@/shared/api';
import { env } from '@/shared/config/env';
import {
  agroTargetSchema,
  agroTaskMetaSchema,
  agroTaskSchema,
  preparationSchema,
  type AgroTask,
  type DoseUnit,
  type Preparation,
} from '../schemas';

/** The backend's page maximum (`limit` ≤ 100): the screen shows every recommendation, the prototype has no pager. */
const LIMIT = 100;

export const agronomyKeys = {
  all: ['agronomy'] as const,
  // The farm is part of the key: a header switch reads the other orchard.
  list: (farmId: string) => [...agronomyKeys.all, farmId, 'list'] as const,
  feed: (farmId: string) => [...agronomyKeys.all, farmId, 'feed'] as const,
  preparations: (farmId: string) => [...agronomyKeys.all, farmId, 'preparations'] as const,
  targets: (farmId: string) => [...agronomyKeys.all, farmId, 'targets'] as const,
};

/** One orchard's recommendations and its counts; `lateCount` null while the backend does not send it (BR-127). */
export type AgronomyList = { items: AgroTask[]; openCount: number; lateCount: number | null };

/**
 * Every page of one orchard (backend order: open first, the newest day). «Açıq: N» is `meta.openCount` (BR-126); until
 * the backend sends it, the `meta.total` of `status=OPEN`, the counter its dto names (agro-task-list-query.dto.ts:9).
 */
async function list(farmId: string, signal?: AbortSignal): Promise<AgronomyList> {
  const items: AgroTask[] = [];
  for (let page = 1; ; page += 1) {
    const { items: rows, meta } = await apiPageWith(
      '/agro-tasks',
      agroTaskSchema,
      agroTaskMetaSchema,
      { query: { farmId, page, limit: LIMIT }, ...signalOption(signal) },
    );
    items.push(...rows);
    if (meta.page * meta.limit < meta.total) continue;
    const openCount =
      meta.openCount ??
      (
        await apiPage('/agro-tasks', agroTaskSchema, {
          query: { farmId, status: 'OPEN', page: 1, limit: 1 },
          ...signalOption(signal),
        })
      ).meta.total;
    return { items, openCount, lateCount: meta.lateCount ?? null };
  }
}

/** The feed's rows (P:11874). */
const FEED_SIZE = 8;

/**
 * One orchard's observation lines that have a result: an observation is a task type without a unit (the backend's own
 * rule, work-entry.repo.ts:480). The journal has no observation filter and takes one `status` (AN-363), so one read per
 * observation type and per status COMPLETED / PARTIAL, each the newest `FEED_SIZE` (backend order: newest day first).
 */
async function feed(farmId: string, signal?: AbortSignal): Promise<WorkEntry[]> {
  const types = await apiAllPages('/task-types', taskTypeSchema, { farmId }, signal);
  const pages = await Promise.all(
    types
      .filter((type) => type.unitId === null)
      .flatMap((type) =>
        (['COMPLETED', 'PARTIAL'] as const).map((status) =>
          apiPage('/work-entries', workEntrySchema, {
            query: { farmId, taskTypeId: type.id, status, page: 1, limit: FEED_SIZE },
            ...signalOption(signal),
          }),
        ),
      ),
  );
  return pages.flatMap((page) => page.items).map((row) => ({ ...row, farmId }));
}

/** The orchard's preparations (the form's names, dose prefill and safety line). */
const preparations = (farmId: string, signal?: AbortSignal) =>
  apiAllPages('/materials/catalog', preparationSchema, { farmId, isPreparation: 'true' }, signal);

/** The orchard's targets (BR-135, agro-target.controller.ts:23-33); a 404 is an empty list («Başqa» only). */
async function targets(farmId: string, signal?: AbortSignal) {
  try {
    return await apiRequest('/agro-targets', z.array(agroTargetSchema), {
      query: { farmId },
      ...signalOption(signal),
    });
  } catch (error) {
    if (isApiError(error) && error.status === 404) return [];
    throw error;
  }
}

/**
 * `POST /v1/agro-tasks`: the backend's keys (`create-agro-task-request.dto.ts:9-37`) and, on the mock only, the structured
 * ones (BR-129); the real backend refuses an unknown key (422), so they wait for the BR there (owner Q686 a).
 */
export type AgroTaskCreate = {
  clientUuid: string;
  farmId: string;
  /** Absent: the whole orchard (owner Q688 b; `create-agro-task-request.dto.ts:18-24`). */
  parcelId?: string;
  text: string;
  priority: AgroTask['priority'];
  target: string;
  materials: { materialId: string; dose?: number; doseUnit: DoseUnit }[];
  method?: NonNullable<AgroTask['method']>;
  dueDate?: string;
  varietyIds?: string[];
  /** «Təkrar lazımdır» (AG6): the executed recommendation the save evaluates (BR-138, mock only). */
  repeatOf?: Pick<AgroTask, 'id' | 'farmId'>;
};

function create({
  clientUuid,
  farmId,
  parcelId,
  text,
  priority,
  repeatOf,
  ...structured
}: AgroTaskCreate) {
  return apiRequest('/agro-tasks', agroTaskSchema, {
    method: 'POST',
    body: {
      clientUuid,
      farmId,
      parcelId,
      text,
      priority,
      ...(env.isApiMocking
        ? { ...structured, ...(repeatOf ? { repeatOfId: repeatOf.id } : {}) }
        : {}),
    },
  });
}

/** `POST /v1/agro-tasks/{id}/evaluation` «Təsirli oldu» (BR-131, owner Q690 a; the mock only). */
const evaluate = (task: Pick<AgroTask, 'id' | 'farmId'>) =>
  apiRequest(`/agro-tasks/${task.id}/evaluation`, agroTaskSchema, {
    method: 'POST',
    body: { farmId: task.farmId, result: 'EFFECTIVE' },
  });

/** `POST /v1/agro-tasks/{id}/done` (200); a blank note is left out. */
const done = (task: Pick<AgroTask, 'id' | 'farmId'>, doneNote: string) =>
  apiRequest(`/agro-tasks/${task.id}/done`, agroTaskSchema, {
    method: 'POST',
    body: { farmId: task.farmId, ...(doneNote ? { doneNote } : {}) },
  });

export const agronomyApi = { list, feed, preparations, targets, create, done, evaluate };

/**
 * The save of «Yeni tövsiyə»: its orchard's list and the target list read again (a new «Başqa» target); a repeat's old
 * orchard too, also after a 409 (someone evaluated it meanwhile).
 */
export function useCreateAgroTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: create,
    onSuccess: (_task, body) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: agronomyKeys.list(body.farmId) }),
        queryClient.invalidateQueries({ queryKey: agronomyKeys.targets(body.farmId) }),
      ]),
    onSettled: (_task, _error, body) =>
      body.repeatOf &&
      queryClient.invalidateQueries({ queryKey: agronomyKeys.list(body.repeatOf.farmId) }),
  });
}

/** «Təsirli oldu»: the card's orchard read again, whatever the answer (a 409 / 404 means the list is stale). */
export function useEvaluateAgroTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: evaluate,
    onSettled: (_answer, _error, task) =>
      queryClient.invalidateQueries({ queryKey: agronomyKeys.list(task.farmId) }),
  });
}

/** «Görülüb»: the card's orchard read again, whatever the answer (a 409 / 404 means the list is stale). */
export function useDoneAgroTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ task, doneNote }: { task: AgroTask; doneNote: string }) => done(task, doneNote),
    onSettled: (_answer, _error, { task }) =>
      queryClient.invalidateQueries({ queryKey: agronomyKeys.list(task.farmId) }),
  });
}

/** Active preparations, a base row by its label, sorted by name (P:11888-11898). */
export function usePreparations(farmId: string) {
  const { t } = useTranslation();
  const select = useCallback(
    (rows: Preparation[]) =>
      rows
        .filter((row) => row.active)
        .map((row) => ({ ...row, name: materialName(row, t) }))
        .sort((a, b) => a.name.localeCompare(b.name, 'az')),
    [t],
  );
  return useQuery({
    queryKey: agronomyKeys.preparations(farmId),
    queryFn: ({ signal }) => agronomyApi.preparations(farmId, signal),
    select,
  });
}

export function useAgroTargets(farmId: string) {
  return useQuery({
    queryKey: agronomyKeys.targets(farmId),
    queryFn: ({ signal }) => agronomyApi.targets(farmId, signal),
  });
}

/** Late first, then open / in work, then executed / closed (P:11848); the row's own `status` while the backend has no `state`. */
const rankOf = (task: AgroTask) => {
  if (task.isLate) return 0;
  const state = task.state ?? task.status;
  return state === 'OPEN' || state === 'IN_WORK' ? 1 : 2;
};

/**
 * The card order (AG2-42 .. AG2-44): the rank, then the newest day, the newest written, the highest id (the backend's own
 * keys, agro-task.repo.ts:51-58). Sort only, over the merged orchards; the rank the backend is asked to apply (BR-134).
 */
const byCardOrder = (a: AgroTask, b: AgroTask) =>
  rankOf(a) - rankOf(b) ||
  b.taskDate.localeCompare(a.taskDate) ||
  b.createdAt.localeCompare(a.createdAt) ||
  b.id.localeCompare(a.id);

/**
 * The recommendations of the orchards on screen: one read per orchard, merged (under «Bütün bağlar» too, until the
 * backend lists the caller's scope without `farmId`, owner Q693 a, BR-130). One failed orchard fails the list.
 */
export function useAgronomyLists(farmIds: readonly string[]) {
  return useQueries({
    queries: farmIds.map((farmId) => ({
      queryKey: agronomyKeys.list(farmId),
      queryFn: ({ signal }: { signal: AbortSignal }) => agronomyApi.list(farmId, signal),
    })),
    combine: (results) => {
      const lists = results
        .map((result) => result.data)
        .filter((item): item is AgronomyList => item !== undefined);
      const loaded = lists.length === results.length;
      return {
        isPending: results.some((result) => result.isPending),
        error: results.find((result) => result.error)?.error ?? null,
        refetch: () => {
          for (const result of results) if (result.error) void result.refetch();
        },
        items: lists.flatMap((item) => item.items).sort(byCardOrder),
        openCount: loaded ? lists.reduce((sum, item) => sum + item.openCount, 0) : null,
        // No pill while one orchard's count is unknown.
        lateCount:
          loaded && lists.every((item) => item.lateCount !== null)
            ? lists.reduce((sum, item) => sum + (item.lateCount ?? 0), 0)
            : null,
      };
    },
  });
}

/** Newest day first (the journal's order, owner Q695 a), then the higher number: the later written. */
const byFeedOrder = (a: WorkEntry, b: WorkEntry) =>
  b.businessDate.localeCompare(a.businessDate) ||
  b.docNo.localeCompare(a.docNo, 'az', { numeric: true });

/**
 * «Müşahidə lenti» (P:11873-11876, map §10): the observation lines of the orchards on screen, merged, the first eight.
 * `rows` null while loading or when a read failed (the card hides; the page stays).
 */
export function useObservationFeed(farmIds: readonly string[]) {
  return useQueries({
    queries: farmIds.map((farmId) => ({
      queryKey: agronomyKeys.feed(farmId),
      queryFn: ({ signal }: { signal: AbortSignal }) => agronomyApi.feed(farmId, signal),
    })),
    combine: (results) =>
      results.every((result) => result.data)
        ? results
            .flatMap((result) => result.data ?? [])
            .sort(byFeedOrder)
            .slice(0, FEED_SIZE)
        : null,
  });
}
