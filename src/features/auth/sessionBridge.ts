import { authApi } from './api/authApi';
import { useSessionStore } from './store/useSessionStore';

/** Hooks for shared/api's apiClient: token lookup, refresh-and-rotate, and session expiry. */
export function createSessionBridge(onSessionExpired: () => void) {
  return {
    getAccessToken: () => useSessionStore.getState().accessToken,
    refresh: async () => {
      const { refreshToken, startSession } = useSessionStore.getState();
      if (!refreshToken) return false;
      try {
        startSession(await authApi.refresh(refreshToken));
        return true;
      } catch {
        // Any refresh failure means the session is over; the caller signs the user out.
        return false;
      }
    },
    onSessionExpired: () => {
      useSessionStore.getState().endSession();
      onSessionExpired();
    },
  };
}
