import { create } from 'zustand';
import { useSessionStore } from '@/features/auth';

/**
 * The sort finder «Filtr» of the land list, the prototype's `landFiltOpen` / `landSortFilter` (P:10591, P:10832): the
 * panel and the picked sort NAME. Kept for the session across orchard switches and modules (live); gone after a
 * reload or a sign-out (owner Q100 open, default a, as `useLandPagingStore`).
 */
export const useSortFinderStore = create<{
  open: boolean;
  variety: string | null;
  toggle: () => void;
  /** The same name again unpicks it (P:10836). */
  pick: (name: string) => void;
  /** «Təmizlə ×»: no sort, panel closed (P:10837). */
  clear: () => void;
}>()((set) => ({
  open: false,
  variety: null,
  toggle: () => set((state) => ({ open: !state.open })),
  pick: (name) => set((state) => ({ variety: state.variety === name ? null : name })),
  clear: () => set({ open: false, variety: null }),
}));

useSessionStore.subscribe((state, previous) => {
  if (previous.accessToken !== null && state.accessToken === null) {
    useSortFinderStore.getState().clear();
  }
});
