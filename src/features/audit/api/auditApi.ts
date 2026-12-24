import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiPageWith, apiRequest, queryRoots, signalOption } from '@/shared/api';
import { auditEntrySchema, auditFieldSchema, auditMetaSchema } from '../schemas';
import { searchKeys } from '../search';
import { instantOf } from '../window';

/** The rows the page opens with and adds per «Daha … göstər» (P:10178 `_auditLimit` 50, `+ 50`). */
export const AUDIT_PAGE = 50;

/** The four sortable heads (P:10172-10176) (BR-120, owner Q682 a). */
export type AuditSortKey = 'actorName' | 'occurredAt' | 'sourceModule' | 'operation';
export type AuditSort = { key: AuditSortKey; dir: 'asc' | 'desc' };

/**
 * The bar's filters (OA1): the header orchard (`null`: «Bütün bağlar», owner Q678 b), the module and operation choices
 * as comma lists of codes / action words (`''`: all) and «Yalnız rədd» (owner Q677 b).
 */
export type AuditFilter = {
  farmId: string | null;
  module: string;
  operation: string;
  rejected: boolean;
};

/**
 * The shown days of the window (local `YYYY-MM-DD`), the search the backend takes (`''`: none), the head sort (none:
 * the backend's newest first) and the filters.
 */
export type AuditAsk = AuditFilter & {
  from: string;
  to: string;
  q: string;
  sort: AuditSort | null;
};

/**
 * The filters as the backend's keys (`audit-list-query.dto.ts`): `module` repeated (an exact match), `operation`
 * repeated (a whole code or its last word, BR-156), `farmId`, `rejected=true`.
 */
export function filterQuery({ farmId, module, operation, rejected }: AuditFilter) {
  return {
    ...(farmId && { farmId }),
    ...(module && { module: module.split(',') }),
    ...(operation && { operation: operation.split(',') }),
    ...(rejected && { rejected: 'true' }),
  };
}

export const auditKeys = {
  all: queryRoots.audit,
  list: (ask: AuditAsk) => [...auditKeys.all, 'list', ask] as const,
  // Outside the `audit` root: the drawer close and every write read that root again, the catalogue only once (gate
  // LGF + MX G-1).
  fields: ['audit-fields'] as const,
};

/**
 * The search the backend takes (owner Q676 a, `audit-list-query.dto.ts:35-45`): the trimmed text when it holds three
 * letters or digits in a row, else none.
 */
export function auditSearch(text: string) {
  const trimmed = text.trim();
  return /[\p{L}\p{N}]{3}/u.test(trimmed) ? trimmed : '';
}

/**
 * `q` and the codes and range its words name (BR-123, LGF1, gate LGF + MX G-3): a row matches the text or one of them.
 */
export function searchQuery(q: string): Record<string, string | string[]> {
  if (!q) return {};
  const { qFrom, qTo, ...codes } = searchKeys(q);
  return { q, ...codes, ...(qFrom && qTo ? { qFrom, qTo } : {}) };
}

/** The reader's journal in the window, page by page, newest first (the backend filters by role and farms). */
export function useAuditQuery(ask: AuditAsk, enabled: boolean) {
  return useInfiniteQuery({
    enabled,
    queryKey: auditKeys.list(ask),
    queryFn: ({ pageParam, signal }) =>
      apiPageWith('/audit', auditEntrySchema, auditMetaSchema, {
        query: {
          from: instantOf(ask.from, 'start'),
          to: instantOf(ask.to, 'end'),
          ...searchQuery(ask.q),
          ...filterQuery(ask),
          page: pageParam,
          limit: AUDIT_PAGE,
          ...(ask.sort && { sort: ask.sort.key, dir: ask.sort.dir }),
        },
        ...signalOption(signal),
      }),
    initialPageParam: 1,
    getNextPageParam: ({ meta }) =>
      meta.page * meta.limit < meta.total ? meta.page + 1 : undefined,
  });
}

/**
 * The field catalogue (BR-125), read once per session; a refused read leaves the change worded without it (`change.ts`).
 */
export function useAuditFields() {
  return useQuery({
    queryKey: auditKeys.fields,
    queryFn: ({ signal }) =>
      apiRequest('/audit/fields', z.array(auditFieldSchema), signalOption(signal)),
    staleTime: Infinity,
    retry: false,
    // A refused read is not asked again by the next table or detail that mounts (two reads per visit).
    retryOnMount: false,
  });
}
