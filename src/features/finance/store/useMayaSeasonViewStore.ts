import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { useSessionStore } from '@/features/auth';

/**
 * The archive views of the Maya tab (`mayaSzView`, P:7277): per `{farmId}|{productId}` the closed season it shows,
 * set by «Mayaya bax» on a Plantings archive row (P:14455). Not saved, as in the prototype: a reload starts current.
 */
export const useMayaSeasonViewStore = create<{
  views: Record<string, string>;
  view: (key: string, seasonId: string) => void;
  /** «Cari sezona qayıt» of one chip (P:1575). */
  clearSeason: (seasonId: string) => void;
  /** A close of that orchard · product (P:7313). */
  clearKey: (key: string) => void;
  /** A reopen (P:7327). */
  clearAll: () => void;
}>()((set) => ({
  views: {},
  view: (key, seasonId) => set((state) => ({ views: { ...state.views, [key]: seasonId } })),
  clearSeason: (seasonId) =>
    set((state) => ({
      views: Object.fromEntries(Object.entries(state.views).filter(([, id]) => id !== seasonId)),
    })),
  clearKey: (key) =>
    set((state) => ({
      views: Object.fromEntries(Object.entries(state.views).filter(([item]) => item !== key)),
    })),
  clearAll: () => set({ views: {} }),
}));

/** The viewed closed season ids, sorted so the query key is stable (AN-173 `season`). */
export const useMayaSeasons = () =>
  useMayaSeasonViewStore(useShallow((state) => Object.values(state.views).toSorted()));

// A session that ends clears the views, like the journal view (owner Q66 b).
useSessionStore.subscribe((state, previous) => {
  if (previous.accessToken !== null && state.accessToken === null) {
    useMayaSeasonViewStore.setState({ views: {} });
  }
});
