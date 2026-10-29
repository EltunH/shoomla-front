import type { z } from 'zod';
import { apiPage } from './apiClient';

const LIST_LIMIT = 100; // backend maximum page size (CONVENTIONS K-10)

/** `{ signal }` only when there is one (exactOptionalPropertyTypes). */
export const signalOption = (signal?: AbortSignal) => (signal ? { signal } : {});

/** Every page of a paged list, for screens that show or group the whole list (the prototype has no pager there). */
export async function apiAllPages<T>(
  path: string,
  schema: z.ZodType<T>,
  query: Record<string, string>,
  signal?: AbortSignal,
): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; ; page += 1) {
    const result = await apiPage(path, schema, {
      query: { ...query, page, limit: LIST_LIMIT },
      ...signalOption(signal),
    });
    items.push(...result.items);
    if (result.meta.page * result.meta.limit >= result.meta.total) return items;
  }
}
