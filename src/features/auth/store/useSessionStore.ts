import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { TokenPair } from '../types';

// Tokens are kept in memory only, never persisted (CONTRIBUTING: no secrets in storage). A reload therefore
// signs the user out until the backend decides on an httpOnly refresh cookie (MORNING_QUESTIONS Q1).
type SessionState = {
  accessToken: string | null;
  refreshToken: string | null;
  startSession: (tokens: TokenPair) => void;
  endSession: () => void;
};

export const useSessionStore = create<SessionState>()(
  devtools(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      startSession: (tokens) =>
        set({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }),
      endSession: () => set({ accessToken: null, refreshToken: null }),
    }),
    { name: 'session', enabled: import.meta.env.DEV },
  ),
);
