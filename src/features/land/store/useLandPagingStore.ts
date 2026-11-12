import { create } from 'zustand';
import { useSessionStore } from '@/features/auth';

/**
 * Per fruit group paging of the land list, the prototype's `lgOver` (P:10910): key `{farmId}|{productId}` → how many
 * parcels that group shows. Kept for the session across orchard switches (live); closed again after a reload or a
 * sign-out (OQ-B12-2, owner Q100 open, default applied).
 */
export const useLandPagingStore = create<{
  overrides: Record<string, number>;
  setOverride: (key: string, limit: number) => void;
}>()((set) => ({
  overrides: {},
  setOverride: (key, limit) =>
    set((state) => ({ overrides: { ...state.overrides, [key]: limit } })),
}));

useSessionStore.subscribe((state, previous) => {
  if (previous.accessToken !== null && state.accessToken === null) {
    useLandPagingStore.setState({ overrides: {} });
  }
});
