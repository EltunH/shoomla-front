import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiPageWith, apiRequest, queryRoots, signalOption } from '@/shared/api';
import { env } from '@/shared/config/env';
import { backendOperation } from '../labels';
import { auditEntrySchema, auditFieldSchema, auditMetaSchema } from '../schemas';
import { searchKeys } from '../search';
import { instantOf } from '../window';

/** The rows the page opens with and adds per «Daha … göstər» (P:10178 `_auditLimit` 50, `+ 50`). */
export const AUDIT_PAGE = 50;

/** The four sortable heads (P:10172-10176); the backend has no sort yet (BR-120, owner Q682 a). */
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
 * The filters as the backend's keys (`audit-list-query.dto.ts:47-79`): `module` repeated, `operation`, `farmId`,
 * `rejected=true`. The backend takes one exact operation code; an action word matching the codes that end with it is
 * BR-156 (AN-385): the mock gets every word of the choice, the real backend the word's one code (owner Q718 b: the bar
 * offers it only those words).
 */
export function filterQuery({ farmId, module, operation, rejected }: AuditFilter) {
  const words = operation ? operation.split(',') : [];
  return {
    ...(farmId && { farmId }),
    ...(module && { module: module.split(',') }),
    ...(words.length > 0 && {
      operation: env.isApiMocking ? words : (backendOperation(words) ?? ''),
    }),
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
 * `q` and the codes and range its words name (BR-123, LGF1, gate LGF + MX G-3). The real backend refuses these keys
 * today (`forbidNonWhitelisted`), which would turn most searches into an error, so they go to the mock only until it
 * has them (inventory `lgf-audit-followups.md` «Decision»); there `q` goes alone, as before.
 */
export function searchQuery(q: string): Record<string, string | string[]> {
  if (!q) return {};
  if (!env.isApiMocking) return { q };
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
 * The field catalogue (BR-125 proposal, AN-352), read once per session; the real backend has no such route yet (a
 * 404): then no catalogue, and the change is worded as before (`change.ts`).
 */
export function useAuditFields() {
  return useQuery({
    queryKey: auditKeys.fields,
    queryFn: ({ signal }) =>
      apiRequest('/audit/fields', z.array(auditFieldSchema), signalOption(signal)),
    staleTime: Infinity,
    retry: false,
    // A refused read is not asked again by the next table or detail that mounts (live: two 404s per visit).
    retryOnMount: false,
  });
}
