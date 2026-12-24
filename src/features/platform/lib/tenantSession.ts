import type { QueryClient } from '@tanstack/react-query';
import { useSessionStore } from '@/features/auth';

/**
 * Ends the customer session of this tab and drops all that was read in it, so the next customer the Super Admin enters
 * never shows the last one's data: the view stores clear with the session, a removed query cancels its running request.
 */
export function dropTenantSession(queryClient: QueryClient) {
  useSessionStore.getState().endSession();
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'platform' });
}

/** Opens the customer app under an org-entry token. */
export function enterTenantSession(queryClient: QueryClient, entryToken: string) {
  dropTenantSession(queryClient);
  useSessionStore.getState().startSession(entryToken, { platformEntry: true });
}
