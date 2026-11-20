import { useQuery } from '@tanstack/react-query';
import { useSessionStore } from '../store/useSessionStore';
import { authApi, authKeys } from './authApi';

/** The signed-in user (name, role, farm scope, accessible farms). Server state: lives in the query cache. */
export function useMeQuery() {
  const hasSession = useSessionStore((state) => state.accessToken !== null);
  return useQuery({
    queryKey: authKeys.me(),
    queryFn: ({ signal }) => authApi.me(signal),
    enabled: hasSession,
    staleTime: Infinity,
    // The permissions may change while the user works (group RE5, owner Q492 a): read again on a return to the window.
    refetchOnWindowFocus: 'always',
  });
}
