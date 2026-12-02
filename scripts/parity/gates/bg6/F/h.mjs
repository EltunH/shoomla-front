// Gate BG6 round 1, checker F: shared helpers for the BW8j5 .. BW8j8 scripts (maya, shipments / lots, salaries, Ziyan).
// Failures and delays are put in front of the app's MSW mock with `worker.use` of the module instance the page loaded
// (page.route never sees requests the MSW service worker answers; pattern of gates/bg3/B/B-fail.mjs).
export * from '../lib.mjs';

export const clean = (s) => String(s ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
export const text = async (loc, max = 600) => clean(await loc.innerText()).slice(0, max);

/** Runs one step; a failure prints and the run goes on (Escape closes what was open). */
export async function step(page, tag, fn) {
  console.log(`-- ${tag}`);
  try {
    await fn();
  } catch (e) {
    console.log(`${tag} FAILED: ${String(e).split('\n')[0].slice(0, 300)}`);
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(300);
  }
}

/** A failure answer in front of the mock: `method` get / post / put, `path` an MSW path (`*` wildcards). */
export const inject = (p, method, path, status, body) =>
  p.evaluate(
    async ({ method, path, status, body }) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const { worker } = await import(names.find((n) => n.includes('/src/mocks/browser.ts')));
      const { http, HttpResponse } = await import(names.find((n) => n.includes('/node_modules/.vite/deps/msw.js')));
      worker.use(http[method](path, () => HttpResponse.json(body, { status })));
      return true;
    },
    { method, path, status, body },
  );

/** A delay in front of the mock: the handler waits `ms`, then falls through to the real mock handler. */
export const delayed = (p, method, path, ms) =>
  p.evaluate(
    async ({ method, path, ms }) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const { worker } = await import(names.find((n) => n.includes('/src/mocks/browser.ts')));
      const { http } = await import(names.find((n) => n.includes('/node_modules/.vite/deps/msw.js')));
      worker.use(
        http[method](path, async () => {
          await new Promise((r) => setTimeout(r, ms));
        }),
      );
      return true;
    },
    { method, path, ms },
  );

export const reset = (p) =>
  p.evaluate(async () => {
    const names = performance.getEntriesByType('resource').map((e) => e.name);
    const { worker } = await import(names.find((n) => n.includes('/src/mocks/browser.ts')));
    worker.resetHandlers();
  });

/** A SearchSelect: type, then the first option that matches. */
export async function choose(page, scope, label, query, option) {
  const box = scope.getByRole('combobox', { name: label });
  await box.click();
  await box.fill(query);
  await page.waitForTimeout(400);
  await page.getByRole('option', { name: option }).first().click();
}

/** Visible toasts (sonner-like toaster or the aria-live region). */
export const allToasts = (p) =>
  p.evaluate(() => {
    const a = [...document.querySelectorAll('[data-toaster] li, [data-toast], [aria-live] [role=status], [aria-live] [role=alert]')]
      .map((t) => t.innerText.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    return [...new Set(a)];
  });
export const alerts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[role=dialog] [role=alert], main [role=alert], [aria-invalid=true]')]
      .filter((a) => a.offsetParent)
      .map((a) => (a.innerText || a.getAttribute('aria-label') || a.tagName).replace(/\s+/g, ' ').trim().slice(0, 160)),
  );
/** State of a button: disabled, aria-busy, a spinner child (svg.animate-spin / [role=status]). */
export const btnState = (loc) =>
  loc.evaluate((b) => ({
    text: b.innerText.replace(/\s+/g, ' ').trim(),
    disabled: b.disabled,
    busy: b.getAttribute('aria-busy'),
    spinner: !!b.querySelector('.animate-spin, [role=status], svg[class*=spin]'),
  }));
/** Prints the request / write / bad / console logs of `open()` and clears them. */
export function dump(tag, log) {
  console.log(`${tag} reqs: ${JSON.stringify([...new Set(log.reqs)])}`);
  console.log(`${tag} writes: ${JSON.stringify(log.writes)}`);
  console.log(`${tag} bad: ${JSON.stringify(log.bad)}`);
  console.log(`${tag} console: ${JSON.stringify(log.errors)}`);
  log.reqs.length = 0;
  log.writes.length = 0;
  log.bad.length = 0;
  log.errors.length = 0;
}
