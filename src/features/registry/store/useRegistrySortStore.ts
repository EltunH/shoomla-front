import { create } from 'zustand';
import { useSessionStore } from '@/features/auth';

/**
 * One column sort for the whole Registry (`regSort {tab, ci, dir}`, P:9755-9760, P:10054-10059): another tab shows
 * unsorted, coming back keeps it unless another tab was sorted meanwhile.
 */
export type RegistrySort = { tab: string; column: string; dir: 'asc' | 'desc' } | null;

export const useRegistrySortStore = create<{
  sort: RegistrySort;
  setSort: (sort: RegistrySort) => void;
}>()((set) => ({
  sort: null,
  setSort: (sort) => set({ sort }),
}));

// A session that ends clears it, like the journal view (owner Q66 b).
useSessionStore.subscribe((state, previous) => {
  if (previous.accessToken !== null && state.accessToken === null) {
    useRegistrySortStore.setState({ sort: null });
  }
});
