import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { workEntrySchema, type WorkEntry } from '@/features/field-work';
import { materialName } from '@/features/registry';
import {
  apiAllPages,
  apiPage,
  apiPageWith,
  apiRequest,
  signalOption,
  type ApiSchemas,
} from '@/shared/api';
import {
  agroTargetSchema,
  agroTaskMetaSchema,
  agroTaskSchema,
  preparationSchema,
  type AgroTask,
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

/** One orchard's recommendations and its counts. */
export type AgronomyList = { items: AgroTask[]; openCount: number; lateCount: number };

/** Every page of one orchard; «Açıq: N» and «N gecikmiş» are the backend's counts in `meta`. */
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
    return { items, openCount: meta.openCount, lateCount: meta.lateCount };
  }
}

/** The feed's rows (P:11874). */
const FEED_SIZE = 8;

/** One orchard's newest observation lines (a task type without a unit) that have a result. */
async function feed(farmId: string, signal?: AbortSignal): Promise<WorkEntry[]> {
  const { items } = await apiPage('/work-entries', workEntrySchema, {
    query: {
      farmId,
      observation: 'true',
      status: ['COMPLETED', 'PARTIAL'],
      page: 1,
      limit: FEED_SIZE,
    },
    ...signalOption(signal),
  });
  return items.map((row) => ({ ...row, farmId }));
}

/** The orchard's preparations (the form's names, dose prefill and safety line). */
const preparations = (farmId: string, signal?: AbortSignal) =>
  apiAllPages('/materials/catalog', preparationSchema, { farmId, isPreparation: 'true' }, signal);

/** The orchard's targets: the base ones, then its own. */
const targets = (farmId: string, signal?: AbortSignal) =>
  apiRequest('/agro-targets', z.array(agroTargetSchema), {
    query: { farmId },
    ...signalOption(signal),
  });

/** `CreateAgroTaskRequestDTO`: no `parcelId` is the whole orchard (owner Q688 b), `repeatOfId` judges the old one (typed as an object in the
 * generated file: the DTO names no type, b5.md). */
export type AgroTaskCreate = Omit<ApiSchemas['CreateAgroTaskRequestDTO'], 'repeatOfId'> & {
  repeatOfId?: string;
};

const create = (body: AgroTaskCreate) =>
  apiRequest('/agro-tasks', agroTaskSchema, { method: 'POST', body });

/** `POST /v1/agro-tasks/{id}/evaluation` «Təsirli oldu» (owner Q690 a). */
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
 * The save of «Yeni tövsiyə»: its orchard's list, whatever the answer (a 409 / 404 of a repeat means it is stale), and the
 * target list after a success (a new «Başqa» target).
 */
export function useCreateAgroTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: create,
    onSuccess: (_task, body) =>
      queryClient.invalidateQueries({ queryKey: agronomyKeys.targets(body.farmId) }),
    onSettled: (_task, _error, body) =>
      queryClient.invalidateQueries({ queryKey: agronomyKeys.list(body.farmId) }),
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

/** Late first, then open / in work, then executed / closed (P:11848). */
const rankOf = (task: AgroTask) => {
  if (task.isLate) return 0;
  const { state } = task;
  return state === 'OPEN' || state === 'IN_WORK' ? 1 : 2;
};

/**
 * The card order (AG2-42 .. AG2-44): the rank, then the newest day, the newest written, the highest id (the backend's own
 * keys, agro-task.repo.ts:51-58). Sort only, over the merged orchards.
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
        lateCount: loaded ? lists.reduce((sum, item) => sum + item.lateCount, 0) : null,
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
