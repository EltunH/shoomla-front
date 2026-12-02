import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFarmSettingsFullQuery } from '@/features/farm-scope';
import { apiPage, apiRequest, farmScopeQuery, queryRoots, signalOption } from '@/shared/api';
import { alertSchema, alertSummarySchema, seenAnswerSchema, type AlertCategory } from '../schemas';

/** The backend's default page (openapi:31720; owner Q636 a: pages of 20 with «Daha çox göstər»). */
export const ALERTS_PAGE = 20;
/** The bell re-reads its count (vault `3.13-alerts.md` 3.13.10.4 №6: «default 60 s»). */
const BELL_POLL_MS = 60_000;

export type AlertsAsk = {
  farmId: string | null;
  /** The farm's below-norm window (Q635 a); null under «Bütün bağlar»: each farm its own (BR-92). */
  belowNormDays: number | null;
  category: AlertCategory | null;
  /** The «Görüldü» view (owner Q632 a, BR-90). */
  seen: boolean;
};

const queryOf = ({ farmId, belowNormDays, category, seen }: AlertsAsk) => ({
  ...farmScopeQuery(farmId),
  ...(belowNormDays === null ? {} : { belowNormDays }),
  ...(category === null ? {} : { category }),
  ...(seen ? { seen: true } : {}),
});

export const alertKeys = {
  all: queryRoots.alerts,
  list: (ask: AlertsAsk) => [...alertKeys.all, 'list', ask] as const,
  summary: (ask: Omit<AlertsAsk, 'category'>) => [...alertKeys.all, 'summary', ask] as const,
};

/**
 * The window the reads send: the selected farm's own setting (Q635 a), none under «Bütün bağlar» (BR-92); `ready` once
 * the setting is read (or failed: then none is sent), so a read is not sent twice.
 */
export function useBelowNormWindow(farmId: string | null) {
  const settings = useFarmSettingsFullQuery(farmId);
  return {
    days: farmId === null ? null : (settings.data?.belowNormWindowDays ?? null),
    ready: farmId === null || !settings.isPending,
    settings,
  };
}

/** The rows, page by page (pages of 20, Q636 a), in the backend's order (RED first, then the catalogue). */
export function useAlertsQuery(ask: AlertsAsk, enabled = true) {
  return useInfiniteQuery({
    enabled,
    queryKey: alertKeys.list(ask),
    queryFn: ({ pageParam, signal }) =>
      apiPage('/alerts', alertSchema, {
        query: { ...queryOf(ask), page: pageParam, limit: ALERTS_PAGE },
        ...signalOption(signal),
      }),
    initialPageParam: 1,
    getNextPageParam: ({ meta }) =>
      meta.page * meta.limit < meta.total ? meta.page + 1 : undefined,
  });
}

/** The counts of one view (the head, the chips, the toggle and the bell are the backend's). */
export function useAlertSummaryQuery(
  ask: Omit<AlertsAsk, 'category'>,
  { enabled = true, poll = false }: { enabled?: boolean; poll?: boolean } = {},
) {
  return useQuery({
    queryKey: alertKeys.summary(ask),
    queryFn: ({ signal }) =>
      apiRequest('/alerts/summary', alertSummarySchema, {
        query: queryOf({ ...ask, category: null }),
        ...signalOption(signal),
      }),
    enabled,
    ...(poll ? { refetchInterval: BELL_POLL_MS } : {}),
  });
}

/** The header bell: the unseen count of the header farm (P:16879 `bellCount`), polled. */
export function useAlertBellCount(farmId: string | null, enabled: boolean) {
  const period = useBelowNormWindow(enabled ? farmId : null);
  const summary = useAlertSummaryQuery(
    { farmId, belowNormDays: period.days, seen: false },
    { enabled: enabled && period.ready, poll: true },
  );
  return summary.data?.total ?? null;
}

/** «Görüldü» / «Geri qaytar» (BR-90, frontend path): every alert read follows. */
export function useSeenMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { farmId: string; key: string; seen: boolean }) =>
      apiRequest('/alerts/seen', seenAnswerSchema, { method: 'PUT', body }),
    onSuccess: () => client.invalidateQueries({ queryKey: alertKeys.all }),
  });
}
