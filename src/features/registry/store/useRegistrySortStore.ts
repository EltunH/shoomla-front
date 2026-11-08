import { create } from 'zustand';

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
