import { useInfiniteQuery } from '@tanstack/react-query';
import { partiesApi, partyKeys, type PartyListFilter } from './partiesApi';

/** Paged party list of one farm; "load more" fetches the next page (prototype list pattern). */
export function usePartiesQuery(farmId: string | null, filter: PartyListFilter) {
  return useInfiniteQuery({
    queryKey: partyKeys.list(farmId ?? '', filter),
    queryFn: ({ pageParam, signal }) => partiesApi.list(farmId ?? '', filter, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: ({ meta }) =>
      meta.page * meta.limit < meta.total ? meta.page + 1 : undefined,
    // Parties belong to a farm; in "all orchards" mode there is nothing to request (docs/API_NEEDS.md AN-5).
    enabled: farmId !== null,
  });
}
