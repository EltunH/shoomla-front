import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { isApiError } from './ApiError';
import { queryRoots } from './queryRoots';

const MAX_RETRIES = 2;
const STALE_MS = 30_000;

// Only transient failures are retried; a 4xx is an answer, not a glitch.
function shouldRetry(failureCount: number, error: unknown) {
  if (failureCount >= MAX_RETRIES) return false;
  return isApiError(error) && (error.code === 'NETWORK' || error.code === 'UNAVAILABLE');
}

export function createQueryClient() {
  // A 403 means the caller's permissions changed (the Sahib's role editor, group RE5): read `/me` again so the nav and
  // the write buttons follow (owner Q492 a; no push channel exists).
  const onError = (error: unknown) => {
    if (isApiError(error) && error.status === 403)
      void client.invalidateQueries({ queryKey: [...queryRoots.auth, 'me'] });
  };
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    // A solved cause drops its alert at once, as the prototype derives them on render (P:14765, BF gate G-9). Not after
    // an «auth» mutation: the logout would re-read with the ended session before it clears the cache (BF gate G-22).
    mutationCache: new MutationCache({
      onError,
      onSuccess: (_data, _variables, _context, mutation) => {
        if (mutation.options.mutationKey?.[0] === queryRoots.auth[0]) return;
        void client.invalidateQueries({ queryKey: queryRoots.alerts });
        // Every write is a journal row (group LG): the open «Audit jurnalı» reads it again.
        void client.invalidateQueries({ queryKey: queryRoots.audit });
      },
    }),
    defaultOptions: {
      queries: { retry: shouldRetry, staleTime: STALE_MS, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });
  return client;
}
