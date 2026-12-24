import { useQuery } from '@tanstack/react-query';
import type { FarmSettingsFull } from '@/features/farm-scope';
import { apiRequest, farmScopeQuery, signalOption, type ApiQuery } from '@/shared/api';
import {
  balanceInterFarmSchema,
  dashboardChartSchema,
  dashboardRecentSchema,
  dashboardSeasonYieldSchema,
  dashboardSignalsSchema,
  dashboardSummarySchema,
  payrollTodayFlagsSchema,
} from '../schemas';

// The five blocks load on their own (vault `3.14-dashboard.md:191` №1): one query per route, DS2 .. DS5 add theirs here.
export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: (farmId: string | null) => [...dashboardKeys.all, 'summary', farmId] as const,
  signals: (farmId: string | null, belowNormDays: number | null) =>
    [...dashboardKeys.all, 'signals', farmId, belowNormDays] as const,
  payrollToday: (farmId: string | null) => [...dashboardKeys.all, 'payrollToday', farmId] as const,
  interFarm: (farmId: string | null) => [...dashboardKeys.all, 'interFarm', farmId] as const,
  chart: (farmId: string | null) => [...dashboardKeys.all, 'chart', farmId] as const,
  seasonYield: (farmId: string | null) => [...dashboardKeys.all, 'seasonYield', farmId] as const,
  recent: (farmId: string | null) => [...dashboardKeys.all, 'recent', farmId] as const,
};

/** «Son əməliyyatlar» shows the first 5 rows (P:8811); the backend's default is 5 too (`DASHBOARD_LIMIT.recentDefault`). */
const RECENT_LIMIT = 5;

/** `GET /v1/dashboard/season-yield` for «Bu mövsüm yığım — fakt» (DS5); read again on each visit, as the summary. */
export function useSeasonYieldQuery(farmId: string | null) {
  return useQuery({
    queryKey: dashboardKeys.seasonYield(farmId),
    queryFn: ({ signal }) =>
      apiRequest('/dashboard/season-yield', dashboardSeasonYieldSchema, {
        query: farmScopeQuery(farmId) satisfies ApiQuery<'/v1/dashboard/season-yield', 'get'>,
        ...signalOption(signal),
      }),
    staleTime: 0,
  });
}

/** `GET /v1/dashboard/recent-operations` for «Son əməliyyatlar» (DS5): the journal's latest rows of the farm(s). */
export function useRecentOperationsQuery(farmId: string | null) {
  return useQuery({
    queryKey: dashboardKeys.recent(farmId),
    queryFn: ({ signal }) =>
      apiRequest('/dashboard/recent-operations', dashboardRecentSchema, {
        query: {
          ...farmScopeQuery(farmId),
          limit: RECENT_LIMIT,
        } satisfies ApiQuery<'/v1/dashboard/recent-operations', 'get'>,
        ...signalOption(signal),
      }),
    staleTime: 0,
  });
}

/** `GET /v1/dashboard/monthly-chart` for the «Gəlir və xərc» card (DS4); read again on each visit, as the summary. */
export function useDashboardChartQuery(farmId: string | null, enabled = true) {
  return useQuery({
    queryKey: dashboardKeys.chart(farmId),
    queryFn: ({ signal }) =>
      apiRequest('/dashboard/monthly-chart', dashboardChartSchema, {
        query: farmScopeQuery(farmId) satisfies ApiQuery<'/v1/dashboard/monthly-chart', 'get'>,
        ...signalOption(signal),
      }),
    enabled,
    staleTime: 0,
  });
}

/**
 * The inter-farm debts for the «bağlararası» lines (owner Q665 c) from `GET /v1/balances/summary` (BR-62).
 * Any refusal is no figure: the lines show «—», the cards stay. Not asked without the money right (403 there).
 */
export function useInterFarmDebtsQuery(farmId: string | null, enabled: boolean) {
  return useQuery({
    enabled,
    queryKey: dashboardKeys.interFarm(farmId),
    queryFn: ({ signal }) =>
      apiRequest('/balances/summary', balanceInterFarmSchema, {
        query: farmScopeQuery(farmId),
        ...signalOption(signal),
      }),
    staleTime: 0,
  });
}

/**
 * `GET /v1/dashboard/signals`: the window is the farm's own below-norm setting (the alerts' period, map §3 S3); none
 * under «Bütün bağlar» or before the setting is read, so the backend's default 7 holds (BR-92). The window is in the
 * key: a pick on Xəbərdarlıqlar reads the strip again. `enabled` waits for the setting so one read is sent.
 */
export function useDashboardSignalsQuery(
  farmId: string | null,
  belowNormDays: FarmSettingsFull['belowNormWindowDays'] | null,
  enabled: boolean,
) {
  return useQuery({
    enabled,
    queryKey: dashboardKeys.signals(farmId, belowNormDays),
    queryFn: ({ signal }) =>
      apiRequest('/dashboard/signals', dashboardSignalsSchema, {
        query: {
          ...farmScopeQuery(farmId),
          ...(belowNormDays === null ? {} : { belowNormDays }),
        } satisfies ApiQuery<'/v1/dashboard/signals', 'get'>,
        ...signalOption(signal),
      }),
    staleTime: 0,
  });
}

/**
 * `GET /v1/finance/payroll-today` for S0: is a wage due on the farm's today (P:9264-9265, map §3 S0). Not asked without
 * the money right (403 there).
 */
export function usePayrollTodayFlagsQuery(farmId: string | null, enabled: boolean) {
  return useQuery({
    enabled,
    queryKey: dashboardKeys.payrollToday(farmId),
    queryFn: ({ signal }) =>
      apiRequest('/finance/payroll-today', payrollTodayFlagsSchema, {
        query: farmScopeQuery(farmId) satisfies ApiQuery<'/v1/finance/payroll-today', 'get'>,
        ...signalOption(signal),
      }),
    staleTime: 0,
  });
}

/**
 * `GET /v1/dashboard/summary` for the header farm, `all` under «Bütün bağlar». Every figure comes from other modules'
 * records, so each visit reads it again (`staleTime: 0`) instead of showing a 30 s old answer after a write elsewhere.
 */
export function useDashboardSummaryQuery(farmId: string | null) {
  return useQuery({
    queryKey: dashboardKeys.summary(farmId),
    queryFn: ({ signal }) =>
      apiRequest('/dashboard/summary', dashboardSummarySchema, {
        query: farmScopeQuery(farmId) satisfies ApiQuery<'/v1/dashboard/summary', 'get'>,
        ...signalOption(signal),
      }),
    staleTime: 0,
  });
}
