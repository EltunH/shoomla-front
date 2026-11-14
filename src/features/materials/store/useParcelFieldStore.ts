import { create } from 'zustand';
import { useSessionStore } from '@/features/auth';

/**
 * The kvartal detail «Sahədəki materiallar» open flag, the prototype's `kvMatOpen` (P:10709, P:10713): one for the
 * session, so the next kvartal opens the same way (live 1280 and 390); gone after a reload or a sign-out (owner Q116 a).
 */
export const useParcelFieldStore = create<{ open: boolean; toggle: () => void }>()((set) => ({
  open: false,
  toggle: () => set((state) => ({ open: !state.open })),
}));

useSessionStore.subscribe((state, previous) => {
  if (previous.accessToken !== null && state.accessToken === null) {
    useParcelFieldStore.setState({ open: false });
  }
});
