import { useQuery } from '@tanstack/react-query';
import { apiRequest, farmScopeQuery, signalOption, type ApiQuery } from '@/shared/api';
import { dashboardSummarySchema } from '../schemas';

// The five blocks load on their own (vault `3.14-dashboard.md:191` №1): one query per route, DS2 .. DS5 add theirs here.
export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: (farmId: string | null) => [...dashboardKeys.all, 'summary', farmId] as const,
};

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
