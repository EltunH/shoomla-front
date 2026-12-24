import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

// The access token is kept in memory only, never persisted (CONTRIBUTING: no secrets in storage). After a reload the
// session comes back through the httpOnly refresh cookie (restoreSession), not from storage.
type SessionState = {
  accessToken: string | null;
  /** True when the session was opened with a Super Admin org-entry token (never refresh via tenant cookie, BR-162). */
  isPlatformEntry: boolean;
  /** Bumped on every token change, so a refresh that resolves after a logout or a new login can be ignored. */
  epoch: number;
  /** Changes only when a session starts (login) or ends, never on token rotation: binds in-flight requests to it. */
  sessionId: number;
  /** The last session ended because the organisation is suspended (403 `3.1-suspended`): the login page says so. */
  suspended: { reason: string | null } | null;
  startSession: (accessToken: string, options?: { platformEntry?: boolean }) => void;
  /** A refresh inside the running session: new token, same sessionId. */
  rotateToken: (accessToken: string) => void;
  endSession: () => void;
  setSuspended: (reason: string | null) => void;
};

export const useSessionStore = create<SessionState>()(
  devtools(
    (set) => ({
      accessToken: null,
      isPlatformEntry: false,
      epoch: 0,
      sessionId: 0,
      suspended: null,
      startSession: (accessToken, options) =>
        set((state) => ({
          accessToken,
          isPlatformEntry: options?.platformEntry === true,
          epoch: state.epoch + 1,
          sessionId: state.sessionId + 1,
          suspended: null,
        })),
      rotateToken: (accessToken) => set((state) => ({ accessToken, epoch: state.epoch + 1 })),
      endSession: () =>
        set((state) => ({
          accessToken: null,
          isPlatformEntry: false,
          epoch: state.epoch + 1,
          sessionId: state.sessionId + 1,
        })),
      setSuspended: (reason) => set({ suspended: { reason } }),
    }),
    { name: 'session', enabled: import.meta.env.DEV },
  ),
);
