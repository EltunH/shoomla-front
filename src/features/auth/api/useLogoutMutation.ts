import { useMutation, useQueryClient } from '@tanstack/react-query';
import { signedOutMarker } from '../sessionBridge';
import { useSessionStore } from '../store/useSessionStore';
import { authApi } from './authApi';

/**
 * Revokes the refresh cookie, then always clears the local session, even if the server call fails. The signed-out
 * marker covers that failure: a cookie the server did not clear is not used to restore the session.
 */
export function useLogoutMutation() {
  const queryClient = useQueryClient();
  const endSession = useSessionStore((state) => state.endSession);

  return useMutation({
    mutationFn: () => {
      signedOutMarker.set();
      return authApi.logout();
    },
    onSettled: () => {
      endSession();
      queryClient.clear();
    },
  });
}
