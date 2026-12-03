import { useInfiniteQuery } from '@tanstack/react-query';
import { apiPageWith, queryRoots, signalOption } from '@/shared/api';
import { auditEntrySchema, auditMetaSchema } from '../schemas';
import { instantOf } from '../window';

/** The rows the page opens with and adds per «Daha … göstər» (P:10178 `_auditLimit` 50, `+ 50`). */
export const AUDIT_PAGE = 50;

/** The four sortable heads (P:10172-10176); the backend has no sort yet (BR-120, owner Q682 a). */
export type AuditSortKey = 'actorName' | 'occurredAt' | 'sourceModule' | 'operation';
export type AuditSort = { key: AuditSortKey; dir: 'asc' | 'desc' };

/**
 * The shown days of the window (local `YYYY-MM-DD`), the search the backend takes (`''`: none) and the head sort
 * (none: the backend's newest first). The header orchard is not part of it (Q678 a).
 */
export type AuditAsk = { from: string; to: string; q: string; sort: AuditSort | null };

export const auditKeys = {
  all: queryRoots.audit,
  list: (ask: AuditAsk) => [...auditKeys.all, 'list', ask] as const,
};

/**
 * The search the backend takes (owner Q676 a, `audit-list-query.dto.ts:35-45`): the trimmed text when it holds three
 * letters or digits in a row, else none.
 */
export function auditSearch(text: string) {
  const trimmed = text.trim();
  return /[\p{L}\p{N}]{3}/u.test(trimmed) ? trimmed : '';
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
          ...(ask.q && { q: ask.q }),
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
