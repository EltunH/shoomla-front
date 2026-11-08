import { create } from 'zustand';
import { defaultJournalView, type JournalView } from '../journalView';

/**
 * The field-work page view kept for the session, like the prototype's state `fwFrom` / `fwTo` / filters / `attFarm`
 * (P:6973, P:11019-11022): leaving the module and coming back keeps it (journal range gate G-1). Null until the first
 * change: the default is built on use, not at module load (today's date, and no import-order trap).
 */
export const useJournalViewStore = create<{
  view: JournalView | null;
  setView: (patch: Partial<JournalView>) => void;
}>()((set) => ({
  view: null,
  setView: (patch) =>
    set((state) => ({ view: { ...(state.view ?? defaultJournalView()), ...patch } })),
}));
