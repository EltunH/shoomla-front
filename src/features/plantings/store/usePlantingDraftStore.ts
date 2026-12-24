import { create } from 'zustand';
import { useSessionStore } from '@/features/auth';
import type { PlantingFormValues } from '../types';

/**
 * The planting drawer keeps its create form between opens (prototype `plantForm`, P:16651-16652, P:16678, P:13544;
 * owner OQ-30 a): a closed create comes back on the next header open, a parcel entry keeps its date, age and lifespan.
 * An edit is never written here (OQ-30 a). In memory like the prototype state; tied to the signed-in user, so another
 * login in the same tab never sees it.
 */
export const usePlantingDraftStore = create<{
  /** `savedBy` = the drawer whose save wrote it (P:13544); that drawer's close then leaves it as it is. */
  draft: { userId: string; values: PlantingFormValues; savedBy?: string } | null;
  setDraft: (userId: string, values: PlantingFormValues, savedBy?: string) => void;
  /** A drawer going away keeps its form, unless its own save already wrote the draft. */
  keepDraft: (userId: string, values: PlantingFormValues, drawerId: string) => void;
}>()((set, get) => ({
  draft: null,
  setDraft: (userId, values, savedBy) =>
    set({ draft: { userId, values, ...(savedBy ? { savedBy } : {}) } }),
  keepDraft: (userId, values, drawerId) => {
    if (get().draft?.savedBy !== drawerId) set({ draft: { userId, values } });
  },
}));

// A support session goes from customer to customer in one tab (BR-162) under one user id, the administrator's: the
// draft of one must not open in the next.
useSessionStore.subscribe((state, previous) => {
  if (
    state.sessionId !== previous.sessionId &&
    (state.isPlatformEntry || previous.isPlatformEntry)
  ) {
    usePlantingDraftStore.setState({ draft: null });
  }
});
