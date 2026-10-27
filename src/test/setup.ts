import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { useSessionStore } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { resetMockDb } from '@/mocks/db';
import { configureApiAuth } from '@/shared/api';
import { initI18n } from '@/shared/i18n';
import { server } from './server';

initI18n('az');

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetMockDb();
  configureApiAuth(null);
  useSessionStore.getState().endSession();
  useFarmScopeStore.setState({ selection: null });
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
});
afterAll(() => server.close());
