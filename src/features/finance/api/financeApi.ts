import { apiPage, apiRequest, signalOption } from '@/shared/api';
import {
  balanceListSchema,
  balancesTodaySchema,
  balanceSummarySchema,
  cashAccountsSchema,
  cashbookRowSchema,
  partyBalanceSchema,
} from '../schemas';
import type { BalanceFilters, CashbookFilters } from '../types';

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
  balanceSummary: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'balance-summary'] as const,
  balancesToday: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'balances-today'] as const,
  balances: (farmId: FarmScope, filters: BalanceFilters) =>
    [...financeKeys.farm(farmId), 'balances', filters] as const,
  partyBalance: (farmId: string, partyId: string) =>
    [...financeKeys.farm(farmId), 'party-balance', partyId] as const,
};

/** Only the set filters go out; `side` always. */
function balanceQuery(farmId: FarmScope, filters: BalanceFilters): Record<string, string> {
  const query: Record<string, string> = { ...farmQuery(farmId), side: filters.side };
  if (filters.bucket) query.bucket = filters.bucket;
  if (filters.type) query.type = filters.type;
  if (filters.sort) query.sort = filters.sort;
  if (filters.from) query.from = filters.from;
  if (filters.to) query.to = filters.to;
  return query;
}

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
  /** Section totals and receivable aging (AN-104, inferred path). */
  balanceSummary: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/balances/summary', balanceSummarySchema, {
      query: farmQuery(farmId),
      ...signalOption(signal),
    }),
  /** «Bu gün» lists (AN-103, inferred path). */
  balancesToday: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/balances/today', balancesTodaySchema, {
      query: farmQuery(farmId),
      ...signalOption(signal),
    }),
  balances: (farmId: FarmScope, filters: BalanceFilters, signal?: AbortSignal) =>
    apiRequest('/balances', balanceListSchema, {
      query: balanceQuery(farmId, filters),
      ...signalOption(signal),
    }),
  partyBalance: (farmId: string, partyId: string, signal?: AbortSignal) =>
    apiRequest(`/balances/${encodeURIComponent(partyId)}`, partyBalanceSchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
};
