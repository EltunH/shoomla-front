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
  // Org-entry tokens must never silently rotate into a cached tenant refresh cookie (BR-162).
  if (useSessionStore.getState().isPlatformEntry) return false;
  // An explicit sign-out (in any tab) is final until the next login, even when the server did not revoke the cookie:
  // checked on every refresh, not only at start-up, so a later 401 cannot sign the user back in (audit run-2).
  if (signedOutMarker.isSet()) return false;
  const startedAt = useSessionStore.getState().epoch;
  try {
    const { accessToken } = await authApi.refresh();
    // A logout (or another login) during the request must not be undone by a late response.
    if (useSessionStore.getState().epoch !== startedAt) return false;
    useSessionStore.getState().rotateToken(accessToken);
    return true;
  } catch {
    // Any refresh failure (no cookie, expired, revoked) means there is no session; callers decide what follows.
    return false;
  }
}

/** On app start: brings back the session after a reload when the refresh cookie is still valid. */
export async function restoreSession() {
  return refreshAccessToken();
}

/** Calls `onSignedOut` when another tab signs out (the marker is written there). Returns the unsubscribe. */
export function watchSignOutElsewhere(onSignedOut: () => void) {
  const listener = (event: StorageEvent) => {
    if (event.key === SIGNED_OUT_KEY && event.newValue !== null) onSignedOut();
  };
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}

/**
 * Hooks for shared/api's apiClient: token lookup, refresh, and session expiry. `platformEntry`: the session that ended
 * was a Super Admin org-entry one, which has no customer login to go back to (BR-162, SA-46). Such a session is not
 * ended here: the customer app's guard would send the admin to the customer login before the move to the panel lands;
 * the customer layout ends it when it unmounts.
 */
export function createSessionBridge(onSessionExpired: (platformEntry: boolean) => void) {
  return {
    getAccessToken: () => useSessionStore.getState().accessToken,
    getSessionId: () => useSessionStore.getState().sessionId,
    refresh: refreshAccessToken,
    onSessionExpired: () => {
      const { isPlatformEntry } = useSessionStore.getState();
      if (!isPlatformEntry) useSessionStore.getState().endSession();
      onSessionExpired(isPlatformEntry);
    },
  };
}
