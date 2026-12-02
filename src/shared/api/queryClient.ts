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
    // A solved cause drops its alert at once, as the prototype derives them on render (P:14765, BF gate G-9).
    mutationCache: new MutationCache({
      onError,
      onSuccess: () => void client.invalidateQueries({ queryKey: queryRoots.alerts }),
    }),
    defaultOptions: {
      queries: { retry: shouldRetry, staleTime: STALE_MS, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });
  return client;
}
