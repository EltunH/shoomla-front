import { useQuery } from '@tanstack/react-query';
import { apiPageWith, queryRoots, signalOption } from '@/shared/api';
import { auditEntrySchema, auditMetaSchema } from '../schemas';
import { instantOf } from '../window';

/** The rows the page opens with (P:10178 `_auditLimit` 50). */
export const AUDIT_PAGE = 50;

/** The four sortable heads (P:10172-10176); the backend has no sort yet (BR-120, owner Q682 a). */
export type AuditSortKey = 'actorName' | 'occurredAt' | 'sourceModule' | 'operation';
export type AuditSort = { key: AuditSortKey; dir: 'asc' | 'desc' };

/**
 * The shown days of the window (local `YYYY-MM-DD`) and the head sort (none: the backend's newest first). The header
 * orchard is not part of it (Q678 a).
 */
export type AuditAsk = { from: string; to: string; sort: AuditSort | null };

export const auditKeys = {
  all: queryRoots.audit,
  list: (ask: AuditAsk) => [...auditKeys.all, 'list', ask] as const,
};

/** The reader's journal in the window, newest first (the backend filters by role and farms, `audit-reader.helper.ts`). */
export function useAuditQuery(ask: AuditAsk) {
  return useQuery({
    queryKey: auditKeys.list(ask),
    queryFn: ({ signal }) =>
      apiPageWith('/audit', auditEntrySchema, auditMetaSchema, {
        query: {
          from: instantOf(ask.from, 'start'),
          to: instantOf(ask.to, 'end'),
          page: 1,
          limit: AUDIT_PAGE,
          ...(ask.sort && { sort: ask.sort.key, dir: ask.sort.dir }),
        },
        ...signalOption(signal),
      }),
  });
}
