import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/shared/api';
import { searchHitsSchema } from '../schemas';

/** The backend's `q` minimum (BR-89): a shorter trimmed text sends no request and shows no list (P:14327). */
export const SEARCH_MIN = 2;

export const searchKeys = {
  hits: (q: string) => ['search', q] as const,
};

/**
 * AN-25 / BR-89 (inferred, mocked): the header search over every module the caller reads, on every farm of the caller's
 * scope; no `farmId`, the header farm does not narrow it (owner Q433 c).
 */
export const searchApi = {
  hits: (q: string, signal?: AbortSignal) =>
    apiRequest('/search', searchHitsSchema, { query: { q }, ...(signal ? { signal } : {}) }),
};

/**
 * The hits of the debounced text; '' asks nothing. One key per text, so a slower older answer never replaces a newer
 * one (the last answer wins); the previous list stays while the next one loads.
 */
export function useSearchQuery(q: string) {
  return useQuery({
    queryKey: searchKeys.hits(q),
    queryFn: ({ signal }) => searchApi.hits(q, signal),
    enabled: q.length >= SEARCH_MIN,
    placeholderData: keepPreviousData,
  });
}
