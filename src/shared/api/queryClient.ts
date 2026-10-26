import { QueryClient } from '@tanstack/react-query';
import { isApiError } from './ApiError';

const MAX_RETRIES = 2;
const STALE_MS = 30_000;

// Only transient failures are retried; a 4xx is an answer, not a glitch.
function shouldRetry(failureCount: number, error: unknown) {
  if (failureCount >= MAX_RETRIES) return false;
  return isApiError(error) && (error.code === 'NETWORK' || error.code === 'UNAVAILABLE');
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: shouldRetry, staleTime: STALE_MS, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });
}
