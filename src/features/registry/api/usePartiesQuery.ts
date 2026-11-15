import { useInfiniteQuery } from '@tanstack/react-query';
import { partiesApi, partyKeys, type PartyListFilter } from './partiesApi';

/** All orchards («Bütün bağlar») under one key; a party key is a farm id, so this one cannot clash. */
const ALL_FARMS_KEY = 'all';

/**
 * Paged party list of one farm, or of every orchard of the user when `farmId` is null («Bütün bağlar», AN-5); "load
 * more" fetches the next page (prototype list pattern).
 */
export function usePartiesQuery(farmId: string | null, filter: PartyListFilter) {
  return useInfiniteQuery({
    queryKey: partyKeys.list(farmId ?? ALL_FARMS_KEY, filter),
    queryFn: ({ pageParam, signal }) => partiesApi.list(farmId, filter, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: ({ meta }) =>
      meta.page * meta.limit < meta.total ? meta.page + 1 : undefined,
  });
}
