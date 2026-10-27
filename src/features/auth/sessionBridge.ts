import { authApi } from './api/authApi';
import { useSessionStore } from './store/useSessionStore';

// Non-secret marker: if the logout request fails, the refresh cookie may still be valid; this stops restoreSession
// from silently signing the user back in until they log in again. localStorage, so a new tab respects it too.
const SIGNED_OUT_KEY = 'shoomla.signed-out';

export const signedOutMarker = {
  set: () => localStorage.setItem(SIGNED_OUT_KEY, '1'),
  clear: () => localStorage.removeItem(SIGNED_OUT_KEY),
  isSet: () => localStorage.getItem(SIGNED_OUT_KEY) !== null,
};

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
export async function restoreSession() {
  if (signedOutMarker.isSet()) return false;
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
