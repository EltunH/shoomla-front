import { create } from 'zustand';
import { useSessionStore } from '@/features/auth';
import { NO_FILTER, type JournalFilter, type PlanSegment } from '../api/irrigationApi';

export type IrrigationTab = 'schedule' | 'journal' | 'lakes';

/** The «Suvarma & Göllər» view: the tab, the filters (with the farm they were set on) and the schedule segment. */
type IrrigationView = {
  tab: IrrigationTab;
  filterState: { farmId: string | null; filter: JournalFilter };
  segment: PlanSegment;
};

/**
 * The view kept for the session, like the prototype's root state `irTab` / `irFP` .. `irFSt` (P:10324, P:10338):
 * leaving the module and coming back keeps it (gate BG4 G-4; the field-work journal does the same,
 * `useJournalViewStore`). Null until the first change.
 */
export const useIrrigationViewStore = create<{
  view: IrrigationView | null;
  setView: (patch: Partial<IrrigationView>) => void;
}>()((set) => ({
  view: null,
  setView: (patch) =>
    set((state) => ({
      view: {
        ...(state.view ?? {
          tab: 'schedule',
          filterState: { farmId: null, filter: NO_FILTER },
          segment: 'ACTIVE',
        }),
        ...patch,
      },
    })),
}));

// A session that ends clears the view, so the next user of the device starts from the defaults (owner Q66 b).
useSessionStore.subscribe((state, previous) => {
  if (previous.accessToken !== null && state.accessToken === null) {
    useIrrigationViewStore.setState({ view: null });
  }
});
