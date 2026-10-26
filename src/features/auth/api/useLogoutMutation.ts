import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSessionStore } from '../store/useSessionStore';
import { authApi } from './authApi';

/** Revokes the refresh token, then always clears the local session, even if the server call fails. */
export function useLogoutMutation() {
  const queryClient = useQueryClient();
  const endSession = useSessionStore((state) => state.endSession);

  return useMutation({
    mutationFn: async () => {
      const { refreshToken } = useSessionStore.getState();
      if (refreshToken) await authApi.logout({ refreshToken });
    },
    onSettled: () => {
      endSession();
      queryClient.clear();
    },
  });
}
