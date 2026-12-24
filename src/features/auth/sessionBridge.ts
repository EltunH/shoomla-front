import { isApiError } from '@/shared/api';
import { authApi } from './api/authApi';
import { suspendedReason } from './schemas';
import { useSessionStore } from './store/useSessionStore';

// Non-secret marker: if the logout request fails, the refresh cookie may still be valid; this stops restoreSession
// from silently signing the user back in until they log in again. localStorage, so a new tab respects it too.
const SIGNED_OUT_KEY = 'shoomla.signed-out';

export const signedOutMarker = {
  set: () => localStorage.setItem(SIGNED_OUT_KEY, '1'),
  clear: () => localStorage.removeItem(SIGNED_OUT_KEY),
  isSet: () => localStorage.getItem(SIGNED_OUT_KEY) !== null,
};

// The backend's client contract (auth.controller.ts:86): another tab rotated the cookie a moment ago, nothing is revoked;
// wait the header's seconds and refresh again, three attempts in all. An early or header-less retry could be taken for a
// stolen token and end every session of the user, so without a usable header there is none.
const REFRESH_ATTEMPTS = 3;
const MAX_WAIT_S = 60;

function retryWaitOf(error: unknown): number | null {
  if (!isApiError(error) || error.code !== 'REFRESH_RETRY') return null;
  const { retryAfter = 0 } = error;
  return retryAfter > 0 && retryAfter <= MAX_WAIT_S ? retryAfter : null;
}

/**
 * Asks the backend for a new access token using the refresh cookie. True: a session is active; false: it is over (a
 * refusal). A refresh that got no such answer (network, 429, 5xx) throws: it says nothing about the session.
 */
async function refreshAccessToken() {
  // Org-entry tokens must never silently rotate into a cached tenant refresh cookie (BR-162).
  if (useSessionStore.getState().isPlatformEntry) return false;
  // An explicit sign-out (in any tab) is final until the next login, even when the server did not revoke the cookie:
  // checked on every refresh, not only at start-up, so a later 401 cannot sign the user back in (audit run-2).
  if (signedOutMarker.isSet()) return false;
  const startedAt = useSessionStore.getState().epoch;
  // A logout (or another login) during the request or the wait must not be undone by a late response.
  const isStale = () => useSessionStore.getState().epoch !== startedAt || signedOutMarker.isSet();
  for (let attempt = 1; ; attempt += 1) {
    try {
      const { accessToken } = await authApi.refresh();
      if (isStale()) return false;
      useSessionStore.getState().rotateToken(accessToken);
      return true;
    } catch (error) {
      if (isStale()) return false;
      const wait = attempt < REFRESH_ATTEMPTS ? retryWaitOf(error) : null;
      if (wait === null) {
        const reason = suspendedReason(error);
        if (reason !== undefined) useSessionStore.getState().setSuspended(reason);
        if (isApiError(error) && (error.status === 401 || error.status === 403)) return false;
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, wait * 1000));
      if (isStale()) return false;
    }
  }
}

/** On app start: brings back the session after a reload when the refresh cookie is still valid. */
export async function restoreSession() {
  // No answer (network, 5xx): no session to show, the cookie stays for the next reload.
  return refreshAccessToken().catch(() => false);
}

/**
 * Calls `onSignedOut` when another tab signs out (the marker is written there). Returns the unsubscribe. A support
 * session is the Super Admin's, not of the customer's cookie that ended: it goes on (BR-162).
 */
export function watchSignOutElsewhere(onSignedOut: () => void) {
  const listener = (event: StorageEvent) => {
    if (useSessionStore.getState().isPlatformEntry) return;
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
