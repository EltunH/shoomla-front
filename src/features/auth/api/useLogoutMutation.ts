import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSessionStore } from '../store/useSessionStore';
import { authApi } from './authApi';

/** Revokes the refresh cookie, then always clears the local session, even if the server call fails. */
export function useLogoutMutation() {
  const queryClient = useQueryClient();
  const endSession = useSessionStore((state) => state.endSession);

  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      endSession();
      queryClient.clear();
    },
  });
}
