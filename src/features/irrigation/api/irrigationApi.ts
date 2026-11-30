import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { landKeys } from '@/features/land';
import {
  apiPage,
  apiRequest,
  farmScopeQuery,
  signalOption,
  type ApiBody,
  type ApiQuery,
} from '@/shared/api';
import { journalRowSchema, journalSummarySchema, logSchema } from '../schemas';

/** The journal's page (backend `IRRIGATION_LIMIT.journalPage`, P:10439 «Daha 30 göstər»). */
export const JOURNAL_PAGE = 30;

/** The filter bar (P:2454-2459) and the backend's own parcel / lake filters; '' = not set. */
export type JournalFilter = {
  q: string;
  productId: string;
  from: string;
  to: string;
  parcelId: string;
  lakeId: string;
};

export const NO_FILTER: JournalFilter = {
  q: '',
  productId: '',
  from: '',
  to: '',
  parcelId: '',
  lakeId: '',
};

export const isFiltered = (filter: JournalFilter) => Object.values(filter).some(Boolean);

// `q` is not in the backend yet (BR-81, AN-315; drift `pending`): the screen sends it, the mock answers it.
type FilterQuery = ApiQuery<'/v1/irrigation/journal/summary', 'get'> & { q?: string };
export type CreateLogBody = ApiBody<'/v1/irrigation/logs', 'post'>;
type CancelBody = ApiBody<'/v1/irrigation/logs/{id}/cancel', 'post'>;

/** The query of a read: the scope and the filters that are set (an unset one is left out, not sent empty). */
function filterQuery(farmId: string | null, filter: JournalFilter): FilterQuery {
  return {
    ...farmScopeQuery(farmId),
    ...Object.fromEntries(Object.entries(filter).filter(([, value]) => value.trim() !== '')),
  };
}

export const irrigationKeys = {
  all: ['irrigation'] as const,
  /** The scope is part of every key: another farm or «Bütün bağlar» is another journal. */
  scope: (farmId: string | null) => [...irrigationKeys.all, farmId ?? '*all'] as const,
  journal: (farmId: string | null, filter: JournalFilter) =>
    [...irrigationKeys.scope(farmId), 'journal', filter] as const,
  summary: (farmId: string | null, filter: JournalFilter) =>
    [...irrigationKeys.scope(farmId), 'summary', filter] as const,
  sameDay: (farmId: string, parcelId: string, day: string) =>
    [...irrigationKeys.scope(farmId), 'same-day', parcelId, day] as const,
};

const id = (value: string) => encodeURIComponent(value);

export const irrigationApi = {
  journal: (farmId: string | null, filter: JournalFilter, page: number, signal?: AbortSignal) =>
    apiPage('/irrigation/journal', journalRowSchema, {
      query: { ...filterQuery(farmId, filter), page, limit: JOURNAL_PAGE },
      ...signalOption(signal),
    }),
  summary: (farmId: string | null, filter: JournalFilter, signal?: AbortSignal) =>
    apiRequest('/irrigation/journal/summary', journalSummarySchema, {
      query: filterQuery(farmId, filter),
      ...signalOption(signal),
    }),
  createLog: (body: CreateLogBody) =>
    apiRequest('/irrigation/logs', logSchema, { method: 'POST', body }),
  cancelLog: (logId: string, body: CancelBody) =>
    apiRequest(`/irrigation/logs/${id(logId)}/cancel`, logSchema, { method: 'POST', body }),
};

/** The journal, page by page (pages of 30, «Daha 30 göstər»). */
export function useJournalQuery(farmId: string | null, filter: JournalFilter, enabled = true) {
  return useInfiniteQuery({
    queryKey: irrigationKeys.journal(farmId, filter),
    queryFn: ({ pageParam, signal }) => irrigationApi.journal(farmId, filter, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: ({ meta }) =>
      meta.page * meta.limit < meta.total ? meta.page + 1 : undefined,
    enabled,
  });
}

export function useJournalSummaryQuery(
  farmId: string | null,
  filter: JournalFilter,
  enabled = true,
) {
  return useQuery({
    queryKey: irrigationKeys.summary(farmId, filter),
    queryFn: ({ signal }) => irrigationApi.summary(farmId, filter, signal),
    enabled,
  });
}

/**
 * The facts already on this parcel and day, for the same-day warning before a save (P:10401-10404): the journal read
 * of that parcel and day (map «Backend mapping»: a read, no new route); the cancelled logs are not facts.
 */
export function useSameDayQuery(farmId: string, parcelId: string, day: string) {
  const filter = { ...NO_FILTER, parcelId, from: day, to: day };
  return useQuery({
    queryKey: irrigationKeys.sameDay(farmId, parcelId, day),
    queryFn: async ({ signal }) =>
      (await irrigationApi.journal(farmId, filter, 1, signal)).items.filter(
        (row) => row.cancelledAt === null,
      ),
    enabled: parcelId !== '' && day !== '',
    staleTime: 0,
  });
}

/** After a log write: the journal, its sums and the kvartal's «Bu sezon su» (the backend counts the logs, W12-11). */
function useRefresh() {
  const client = useQueryClient();
  return (farmId: string, parcelId: string) =>
    Promise.all([
      client.invalidateQueries({ queryKey: irrigationKeys.all }),
      client.invalidateQueries({ queryKey: landKeys.seasonWater(farmId, parcelId) }),
    ]);
}

export function useCreateLogMutation() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: irrigationApi.createLog,
    onSuccess: (log) => refresh(log.farmId, log.parcelId),
  });
}

export function useCancelLogMutation() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ logId, body }: { logId: string; body: CancelBody }) =>
      irrigationApi.cancelLog(logId, body),
    onSuccess: (log) => refresh(log.farmId, log.parcelId),
  });
}
