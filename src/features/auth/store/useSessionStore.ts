import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

// The access token is kept in memory only, never persisted (CONTRIBUTING: no secrets in storage). After a reload the
// session comes back through the httpOnly refresh cookie (restoreSession), not from storage.
type SessionState = {
  accessToken: string | null;
  /** Bumped on every start/end, so a refresh that resolves after a logout or a new login can be ignored. */
  epoch: number;
  startSession: (accessToken: string) => void;
  endSession: () => void;
};

export const useSessionStore = create<SessionState>()(
  devtools(
    (set) => ({
      accessToken: null,
      epoch: 0,
      startSession: (accessToken) => set((state) => ({ accessToken, epoch: state.epoch + 1 })),
      endSession: () => set((state) => ({ accessToken: null, epoch: state.epoch + 1 })),
    }),
    { name: 'session', enabled: import.meta.env.DEV },
  ),
);
