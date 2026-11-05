import { create } from 'zustand';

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
