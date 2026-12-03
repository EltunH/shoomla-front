import { useQuery } from '@tanstack/react-query';
import { apiPageWith, queryRoots, signalOption } from '@/shared/api';
import { auditEntrySchema, auditMetaSchema } from '../schemas';
import { instantOf } from '../window';

/** The rows the page opens with (P:10178 `_auditLimit` 50). */
export const AUDIT_PAGE = 50;

/** The shown days of the window (local `YYYY-MM-DD`). The header orchard is not part of it (Q678 a). */
export type AuditAsk = { from: string; to: string };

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
        },
        ...signalOption(signal),
      }),
  });
}
