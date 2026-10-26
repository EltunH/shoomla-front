import { setupServer } from 'msw/node';
import { handlers } from '@/mocks/handlers';

/** The same mock backend as the browser (src/mocks), running in Node for tests. */
export const server = setupServer(...handlers);
