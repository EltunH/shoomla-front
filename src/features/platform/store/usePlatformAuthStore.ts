import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

// Isolated platform administrator session store (SA1 a, BR-178): in-memory only, never collides with tenant auth.
type PlatformAuthState = {
  accessToken: string | null;
  /** Org-entry token received from POST /v1/platform/organizations/:orgId/session so «Müştəri panelinə keç» can enter directly. */
  entryToken: string | null;
  epoch: number;
  sessionId: number;
  startSession: (accessToken: string) => void;
  rotateToken: (accessToken: string) => void;
  setEntryToken: (entryToken: string | null) => void;
  endSession: () => void;
};

export const usePlatformAuthStore = create<PlatformAuthState>()(
  devtools(
    (set) => ({
      accessToken: null,
      entryToken: null,
      epoch: 0,
      sessionId: 0,
      startSession: (accessToken) =>
        set((state) => ({
          accessToken,
          epoch: state.epoch + 1,
          sessionId: state.sessionId + 1,
        })),
      rotateToken: (accessToken) => set((state) => ({ accessToken, epoch: state.epoch + 1 })),
      setEntryToken: (entryToken) => set({ entryToken }),
      endSession: () =>
        set((state) => ({
          accessToken: null,
          entryToken: null,
          epoch: state.epoch + 1,
          sessionId: state.sessionId + 1,
        })),
    }),
    { name: 'platform-auth', enabled: import.meta.env.DEV },
  ),
);
