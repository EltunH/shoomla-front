import '@testing-library/jest-dom/vitest';
import { basename } from 'node:path';
import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, expect } from 'vitest';
import { useSessionStore } from '@/features/auth';
import { usePlatformAuthStore } from '@/features/platform';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { useSortFinderStore } from '@/features/land/store/useSortFinderStore';
import { usePlantingDraftStore } from '@/features/plantings/store/usePlantingDraftStore';
import { usePlantSearchStore } from '@/features/plantings/store/usePlantSearchStore';
import { useRegistrySortStore } from '@/features/registry/store/useRegistrySortStore';
import { useJournalViewStore } from '@/features/field-work/store/useJournalViewStore';
import { useIrrigationViewStore } from '@/features/irrigation/store/useIrrigationViewStore';
import { useStockViewStore } from '@/features/materials/store/useStockViewStore';
import { resetMockDb } from '@/mocks/db';
import { configureApiAuth } from '@/shared/api';
import { initI18n } from '@/shared/i18n';
import az from '@/shared/i18n/locales/az.json';
import en from '@/shared/i18n/locales/en.json';
import { server } from './server';

// Both languages preloaded: no chunk load, so i18next is ready synchronously for every test.
void initI18n('az', { az, en });
// The first visit of a lazy route compiles its chunk; with every test file running in parallel that can pass the
// default 1 s of findBy*, so async queries wait up to 6 s (3 s still failed with the machine busy: 3.5 s and 5.3 s
// first headings measured on 2026-11-08).
configure({ asyncUtilTimeout: 6000 });
// jsdom has no scrollIntoView or matchMedia (every browser has them); tests that check a scroll or a media query
// replace them themselves.
// (jsdom declares matchMedia but leaves it undefined, so the check reads the value, not the key.)
if (!(Element.prototype as Partial<Element>).scrollIntoView) {
  Object.assign(Element.prototype, { scrollIntoView: () => undefined });
}
if (!(window as Partial<Window>).matchMedia) {
  Object.assign(window, {
    matchMedia: (media: string) => ({ matches: false, media }) as MediaQueryList,
  });
}

// jsdom has no ResizeObserver either (the Radix switch measures its thumb with it).
if (!('ResizeObserver' in window)) {
  Object.assign(window, {
    ResizeObserver: class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  });
}

// Loaded only when asked: the contract file is about 3 MB (docs/process/BACKEND_SYNC_PLAN.md, BS0).
if (import.meta.env.VITE_CONTRACT_ANSWERS === 'record') {
  const { createAnswerRecorder } = await import('./contractAnswers');
  const record = createAnswerRecorder(basename(expect.getState().testPath ?? ''));
  // Before every test, not once: a test's own `removeAllListeners()` drops the recorder as well.
  beforeEach(() => {
    server.events.removeListener('response:mocked', record);
    server.events.on('response:mocked', record);
  });
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetMockDb();
  configureApiAuth(null);
  useSessionStore.getState().endSession();
  usePlatformAuthStore.getState().endSession();
  useFarmScopeStore.setState({ selection: null });
  usePlantSearchStore.setState({ search: '' });
  useRegistrySortStore.setState({ sort: null });
  useJournalViewStore.setState({ view: null });
  useIrrigationViewStore.setState({ view: null });
  useStockViewStore.setState({
    category: null,
    machine: null,
    stateFilter: null,
    search: '',
    taraSearch: '',
    taraTypeId: '',
    journal: { q: '', kind: '', typeId: '', from: '', to: '', limit: 30 },
    purchase: null,
  });
  usePlantingDraftStore.setState({ draft: null });
  useSortFinderStore.setState({ open: false, variety: null });
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
});
afterAll(() => server.close());
