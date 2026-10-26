import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

export const ALL_FARMS = 'all';

type FarmScopeState = {
  /** Farm id, ALL_FARMS, or null when the user has not chosen yet (then the first farm is used). */
  selection: string | null;
  select: (selection: string) => void;
};

// Persisted on purpose: the chosen orchard should survive a reload. It is a UI preference, not a permission:
// the backend scopes every request by the user's farm scope (FORBIDDEN_SCOPE).
export const useFarmScopeStore = create<FarmScopeState>()(
  devtools(
    persist(
      (set) => ({
        selection: null,
        select: (selection) => set({ selection }),
      }),
      { name: 'shoomla.farm-scope', version: 1 },
    ),
    { name: 'farm-scope', enabled: import.meta.env.DEV },
  ),
);
