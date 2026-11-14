import { create } from 'zustand';
import { useSessionStore } from '@/features/auth';
import type { TimelineGroup } from '../types';

type TimelineState = {
  open: boolean;
  group: TimelineGroup;
  toggle: () => void;
  pick: (group: TimelineGroup) => void;
};

/**
 * The kvartal detail «Tarixçə» open flag and filter, the prototype's `landHistOpen` and `kvTlF` (P:10735, P:10746):
 * one for the session, so the next kvartal opens the same way; each kvartal starts at its first page (owner Q116 a).
 * Gone after a reload or a sign-out.
 */
export const useParcelTimelineStore = create<TimelineState>()((set) => ({
  open: false,
  group: 'ALL',
  toggle: () => set((state) => ({ open: !state.open })),
  pick: (group) => set({ group }),
}));

useSessionStore.subscribe((state, previous) => {
  if (previous.accessToken !== null && state.accessToken === null) {
    useParcelTimelineStore.setState({ open: false, group: 'ALL' });
  }
});
