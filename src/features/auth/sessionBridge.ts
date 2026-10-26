import { authApi } from './api/authApi';
import { useSessionStore } from './store/useSessionStore';

/** Hooks for shared/api's apiClient: token lookup, refresh-and-rotate, and session expiry. */
export function createSessionBridge(onSessionExpired: () => void) {
  return {
    getAccessToken: () => useSessionStore.getState().accessToken,
    refresh: async () => {
      const usedToken = useSessionStore.getState().refreshToken;
      if (!usedToken) return false;
      try {
        const tokens = await authApi.refresh(usedToken);
        // A logout (or another login) during the request must not be undone by a late response.
        if (useSessionStore.getState().refreshToken !== usedToken) return false;
        useSessionStore.getState().startSession(tokens);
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
