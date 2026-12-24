import { create } from 'zustand';
import { useSessionStore } from '@/features/auth';

/**
 * «Kvartallar» search text (prototype `plantSearch`, P:9022): it stays across an orchard switch, «Bütün bağlar» and
 * leaving the screen, and starts empty after a reload (P:6957), so it lives in memory, not in the URL or storage.
 */
export const usePlantSearchStore = create<{
  search: string;
  setSearch: (search: string) => void;
}>()((set) => ({
  search: '',
  setSearch: (search) => set({ search }),
}));

// A session that ends clears it, like the journal view (owner Q66 b).
useSessionStore.subscribe((state, previous) => {
  if (previous.accessToken !== null && state.accessToken === null) {
    usePlantSearchStore.setState({ search: '' });
  }
});
