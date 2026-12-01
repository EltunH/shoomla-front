// BG1b round 1 fixes: shared helpers of the builder's live runs (app only unless a script says otherwise).
// One headless browser at a time: every script launches through ../lock.mjs.
export { start, show, wait, toasts, toastAfter, clearToasts, dlg, pickFarm } from '../../../s3-rc/rcx-lib.mjs';
export { launchLocked } from '../lock.mjs';

/** Wraps the page's fetch: every write's «METHOD path status body» lands in window.__writes. */
export async function recordWrites(p) {
  await p.evaluate(() => {
    if (window.__writes) return;
    window.__writes = [];
    const orig = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init?.method || (typeof input === 'object' && input.method) || 'GET').toUpperCase();
      const response = await orig(input, init);
      const path = new URL(url, location.href).pathname;
      if (method !== 'GET' || /\/v1\/(seasons|fin-categories|parties)$/.test(path))
        window.__writes.push({ method, path, status: response.status, body: typeof init?.body === 'string' ? init.body.slice(0, 300) : null });
      return response;
    };
  });
}
export const writes = (p) => p.evaluate(() => (window.__writes || []).filter((w) => !w.path.includes('/auth/')));
export const resetWrites = (p) => p.evaluate(() => { window.__writes = []; });

/** Archives a farm in the page's mock (no farm archive in the app yet; as BG2 C-settings-app.mjs does). */
export async function archiveFarm(p, farmId) {
  await p.evaluate(async (id) => {
    const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/src/mocks/fixtures.ts'));
    const mod = await import(urls.at(-1) ?? '/src/mocks/fixtures.ts');
    mod.FARMS.find((farm) => farm.id === id).status = 'ARCHIVED';
  }, farmId);
}

/** Visible texts of the page's main region, one line each. */
export const mainLines = (p) => p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean));

/** The page has no sideways scroll. */
export const noSideScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
