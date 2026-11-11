import { create } from 'zustand';
import { useSessionStore } from '@/features/auth';
import type { MachineClass, MaterialCategory, StockSummary } from '../types';

type StockState = keyof StockSummary['states'];

type StockView = {
  /** Segment «Anbar» / «Tara» (`matTab`, P:6971, P:11746). */
  tab: 'stock' | 'tara';
  /** Store category card (`matCat`, P:11121). */
  category: MaterialCategory | null;
  /** Texnika / Aqreqat card: the register mirror (`matCat` texnika / aqreqat, P:11125). */
  machine: MachineClass | null;
  /** State card (`matFilter`, P:10215-10221). */
  stateFilter: StockState | null;
  /** Search text (`matQ`, P:10226). */
  search: string;
  /** Tara balance place search and type filter (`taraMatQ`, `taraMatT`, P:11534-11535). */
  taraSearch: string;
  taraTypeId: string;
};

const EMPTY: StockView = {
  tab: 'stock',
  category: null,
  machine: null,
  stateFilter: null,
  search: '',
  taraSearch: '',
  taraTypeId: '',
};

/**
 * The Anbar view kept for the session like the prototype's state: a farm switch (P:8652 writes only `activeFarm`) and
 * leaving the module and coming back keep the cards and the search (map `Materials Stock Logic.md` §2, gate B10b G-1,
 * G-2). Not saved: a reload starts from the defaults.
 */
export const useStockViewStore = create<StockView & { set: (patch: Partial<StockView>) => void }>()(
  (set) => ({ ...EMPTY, set: (patch) => set(patch) }),
);

// A session that ends clears it, like the journal view (owner Q66 b).
useSessionStore.subscribe((state, previous) => {
  if (previous.accessToken !== null && state.accessToken === null) {
    useStockViewStore.setState(EMPTY);
  }
});
