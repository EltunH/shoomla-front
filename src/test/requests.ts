import { act, fireEvent } from '@testing-library/react';
import { http } from 'msw';
import { onTestFinished } from 'vitest';
import { env } from '@/shared/config/env';
import { server } from './server';

/** Every request of this method whose path matches, from now to the end of the test. */
export function recordRequests(method: string, path: string | RegExp) {
  const seen: string[] = [];
  const on = ({ request }: { request: Request }) => {
    const { pathname } = new URL(request.url);
    const matches = typeof path === 'string' ? pathname.includes(path) : path.test(pathname);
    if (request.method === method && matches) seen.push(request.url);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

/**
 * Two clicks on a busy machine (owner rule 2026-11-09, task_plan S4): every clock read is 500 ms later than the last,
 * so the clicks are further apart than any time window, and the microtasks between two separate events run before
 * the second one. Only a synchronous in-flight guard stops the second request.
 */
export async function slowDoubleClick(element: Element) {
  let now = Date.now();
  const clock = vi.spyOn(Date, 'now').mockImplementation(() => (now += 500));
  try {
    await act(async () => {
      fireEvent.click(element);
      for (let tick = 0; tick < 5; tick += 1) await Promise.resolve();
      fireEvent.click(element);
    });
  } finally {
    clock.mockRestore();
  }
}

/**
 * Holds every answer to this request until `release()`, so a busy state can be seen; the real mock handler answers
 * after it (a resolver that returns nothing falls through to the next handler).
 */
export function holdRequests(method: 'get' | 'post' | 'put' | 'patch' | 'delete', path: string) {
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http[method](`${env.apiBaseUrl}${path}`, async () => {
      await held;
    }),
  );
  return () => release();
}
