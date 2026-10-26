import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetMockDb } from '@/mocks/db';
import { initI18n } from '@/shared/i18n';
import { server } from './server';

initI18n('az');

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetMockDb();
  localStorage.clear();
  vi.restoreAllMocks();
});
afterAll(() => server.close());
