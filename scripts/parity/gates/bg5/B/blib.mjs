// Gate BG5 round 1, checker B helpers (BW8h2 purchase drawer / bulk price, BW8h3 stocktake / transfer / import).
// Playwright's page.route cannot answer a request the MSW service worker serves, so a failed backend answer is stubbed
// in the page itself: `stubInit` wraps window.fetch before the app loads; `stub(page, list)` sets the rules
// ({method, re, status, body, once, delay, mode}); mode 'pass' sends it on after `delay` (busy-button check), mode
// 'afterWrite' sends it on (the mock writes) and then answers the stubbed failure (a lost answer).
export * from '../lib.mjs';

export function stubInit() {
  const orig = window.fetch.bind(window);
  window.__stubs = [];
  window.__stubHits = [];
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = String(init?.method ?? (typeof input === 'string' ? 'GET' : input.method) ?? 'GET').toUpperCase();
    const path = new URL(url, location.href).pathname;
    const i = window.__stubs.findIndex((s) => s.method === method && new RegExp(s.re).test(path));
    if (i < 0) return orig(input, init);
    const s = window.__stubs[i];
    if (s.once) window.__stubs.splice(i, 1);
    window.__stubHits.push(`${method} ${path} -> ${s.mode ?? s.status} ${typeof init?.body === 'string' ? init.body.slice(0, 500) : ''}`);
    if (s.delay) await new Promise((r) => setTimeout(r, s.delay));
    if (s.mode === 'pass') return orig(input, init);
    if (s.mode === 'afterWrite') await orig(input, init);
    return new Response(JSON.stringify(s.body ?? {}), { status: s.status, headers: { 'content-type': 'application/json' } });
  };
}
export const stub = (page, list) => page.evaluate((l) => { window.__stubs = l; window.__stubHits = []; }, list);
export const stubHits = (page) => page.evaluate(() => { const h = window.__stubHits; window.__stubHits = []; return h; });
export const err = (status, code, extra = {}) => ({ status, body: { error: { code, message: 'stub', ...extra } } });
export const clean = (s) => String(s ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
/** Button state: enabled, aria-busy, a spinner inside, its text. */
export const btnState = (loc) =>
  loc.evaluate((b) => ({
    text: b.innerText.trim(),
    disabled: b.disabled,
    busy: b.getAttribute('aria-busy'),
    spinner: !!b.querySelector('.animate-spin, [class*="spin"]'),
    bg: getComputedStyle(b).backgroundColor,
    cursor: getComputedStyle(b).cursor,
  }));
/** Writes of a path since the last call (the network log of `open`). */
export function takeWrites(log, re) {
  const hits = log.writes.filter((w) => re.test(w));
  log.writes.length = 0;
  return hits;
}
export const keysOf = (write) => {
  try {
    const json = JSON.parse(write.slice(write.indexOf('{')));
    return Object.keys(json).sort().join(',');
  } catch {
    return '?';
  }
};
