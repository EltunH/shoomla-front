import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

type NavState = {
  /** Desktop sidebar shrunk to the icon rail (prototype panel-left toggle). */
  isCollapsed: boolean;
  toggleCollapsed: () => void;
};

// A UI preference, so it survives reloads.
export const useNavStore = create<NavState>()(
  devtools(
    persist(
      (set) => ({
        isCollapsed: false,
        toggleCollapsed: () => set((state) => ({ isCollapsed: !state.isCollapsed })),
      }),
      { name: 'shoomla.nav', version: 1 },
    ),
    { name: 'nav', enabled: import.meta.env.DEV },
  ),
);
