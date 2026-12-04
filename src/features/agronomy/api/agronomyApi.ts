import { useQueries } from '@tanstack/react-query';
import { apiPage, apiPageWith, signalOption } from '@/shared/api';
import { agroTaskMetaSchema, agroTaskSchema, type AgroTask } from '../schemas';

/** The backend's page maximum (`limit` ≤ 100): the screen shows every recommendation, the prototype has no pager. */
const LIMIT = 100;

export const agronomyKeys = {
  all: ['agronomy'] as const,
  // The farm is part of the key: a header switch reads the other orchard.
  list: (farmId: string) => [...agronomyKeys.all, farmId, 'list'] as const,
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

export const agronomyApi = { list };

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
