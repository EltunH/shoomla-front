import { apiPage, apiRequest, signalOption } from '@/shared/api';
import { cashAccountsSchema, cashbookRowSchema } from '../schemas';
import type { CashbookFilters } from '../types';

/** Farm of the request; null = «Bütün bağlar»: no `farmId`, every farm of the user's scope (AN-117). */
type FarmScope = string | null;

const farmQuery = (farmId: FarmScope): Record<string, string> => (farmId ? { farmId } : {});

/** The prototype shows the newest 25 movements and says how many older ones are left (P:9214, P:9225). */
export const CASHBOOK_LIMIT = 25;

export const financeKeys = {
  all: ['finance'] as const,
  farm: (farmId: FarmScope) => [...financeKeys.all, farmId] as const,
  cash: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'cash'] as const,
  cashbook: (farmId: FarmScope, filters: CashbookFilters) =>
    [...financeKeys.farm(farmId), 'cashbook', filters] as const,
};

export const financeApi = {
  cash: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/accounts/cash', cashAccountsSchema, {
      query: farmQuery(farmId),
      ...signalOption(signal),
    }),
  cashbook: (farmId: FarmScope, filters: CashbookFilters, signal?: AbortSignal) =>
    apiPage('/accounts/cashbook', cashbookRowSchema, {
      query: {
        ...farmQuery(farmId),
        ...(filters.q ? { q: filters.q } : {}),
        ...(filters.kind ? { kind: filters.kind } : {}),
        limit: String(CASHBOOK_LIMIT),
      },
      ...signalOption(signal),
    }),
};
