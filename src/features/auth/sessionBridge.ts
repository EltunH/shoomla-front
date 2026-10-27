import { authApi } from './api/authApi';
import { useSessionStore } from './store/useSessionStore';

/** Asks the backend for a new access token using the refresh cookie. Returns true when a session is active. */
async function refreshAccessToken() {
  const startedAt = useSessionStore.getState().epoch;
  try {
    const { accessToken } = await authApi.refresh();
    // A logout (or another login) during the request must not be undone by a late response.
    if (useSessionStore.getState().epoch !== startedAt) return false;
    useSessionStore.getState().startSession(accessToken);
    return true;
  } catch {
    // Any refresh failure (no cookie, expired, revoked) means there is no session; callers decide what follows.
    return false;
  }
}

/** On app start: brings back the session after a reload when the refresh cookie is still valid. */
export function restoreSession() {
  return refreshAccessToken();
}

/** Hooks for shared/api's apiClient: token lookup, refresh, and session expiry. */
export function createSessionBridge(onSessionExpired: () => void) {
  return {
    getAccessToken: () => useSessionStore.getState().accessToken,
    refresh: refreshAccessToken,
    onSessionExpired: () => {
      useSessionStore.getState().endSession();
      onSessionExpired();
    },
  };
}
