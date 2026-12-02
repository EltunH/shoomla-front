// Gate BG6 checker E helpers (BW8j1 .. BW8j4): failures and delays put in front of the page's own MSW mock with
// `worker.use` (page.route never sees requests the MSW service worker answers), the watched /v1 calls with their query
// / body keys, toasts, steps. Read-only: only the page's in-memory mock is written.
export * from '../lib.mjs';
import { show, wait } from '../lib.mjs';

export const clean = (t) => String(t ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

let current;
export const setPage = (p) => {
  current = p;
};
export async function step(tag, fn) {
  console.log(`-- ${tag}`);
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0].slice(0, 300));
    await current?.keyboard.press('Escape').catch(() => {});
    await current?.waitForTimeout(400);
  }
}

/** Puts a handler in front of the mock: a refusal `{status, body}`, or with `delay` only a pause, then the mock. */
export const inject = (p, method, path, { status, body, delay } = {}) =>
  p.evaluate(
    async ({ method, path, status, body, delay }) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const { worker } = await import(names.find((n) => n.includes('/src/mocks/browser.ts')));
      const { http, HttpResponse } = await import(names.find((n) => n.includes('/node_modules/.vite/deps/msw.js')));
      worker.use(
        http[method]('*' + path, async () => {
          if (delay) {
            await new Promise((r) => setTimeout(r, delay));
            return undefined;
          }
          return HttpResponse.json(body, { status });
        }),
      );
      return true;
    },
    { method, path, status, body, delay },
  );
export const reset = (p) =>
  p.evaluate(async () => {
    const names = performance.getEntriesByType('resource').map((e) => e.name);
    const { worker } = await import(names.find((n) => n.includes('/src/mocks/browser.ts')));
    worker.resetHandlers();
  });
export const err = (status, code, extra = {}) => ({ status, body: { error: { code, message: 'stub', requestId: 'stub', ...extra } } });

/** Every /v1 call: method, path (ids as :id), sorted query keys with values, or the JSON body. */
export function watch(p) {
  const calls = [];
  p.on('request', (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    const path = u.pathname.replace(/\/[0-9a-f]{8}-[0-9a-f-]{27,}/g, '/:id');
    if (r.method() === 'GET') calls.push(`GET ${path}${u.search ? ' ' + decodeURIComponent(u.search) : ''}`);
    else calls.push(`${r.method()} ${path} ${(r.postData() ?? '').slice(0, 700)}`);
  });
  return calls;
}
export function calls(tag, list, re) {
  const picked = list.filter((c) => !re || re.test(c));
  show(`${tag} calls`, [...new Set(picked)]);
  list.length = 0;
}
export const toastsNow = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[data-toaster] li, [data-sonner-toast], [data-toast]')].map((t) =>
      t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );
export const dismissToasts = (p) =>
  p.evaluate(() => document.querySelectorAll('[data-sonner-toast] button[aria-label="Close toast"]').forEach((b) => b.click()));
/** A button's state: disabled, aria-busy, a spinner child (svg.animate-spin), text. */
export const btnState = (loc) =>
  loc
    .evaluate(
      (b) => ({
        disabled: b.disabled,
        busy: b.getAttribute('aria-busy'),
        spin: !!b.querySelector('.animate-spin, svg[class*="spin"]'),
        text: b.innerText.trim(),
      }),
      null,
      { timeout: 2500 },
    )
    .catch(() => 'gone');
export const visibleErrors = (host) =>
  host.evaluate((d) =>
    [...d.querySelectorAll('.text-danger, [role=alert]')]
      .filter((e) => e.offsetParent)
      .map((e) => e.innerText.replace(/\s+/g, ' ').trim())
      .filter(Boolean),
  );
export { wait, show };
