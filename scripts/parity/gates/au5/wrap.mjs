// Gate AU5 round 1: a fetch wrapper for the header search (page.route does not see what the MSW worker answers, so the
// wrapper sits in the page before the app). For `GET /v1/search` only: logs each call `{q, farmId, status}` in
// `window.__search`; `window.__slow = {q, ms}` delays the answer of that text; `window.__fail = status` answers every
// search with that error; `window.__farm = id` rewrites the asked `farmId` (the mock then answers for that farm).
export const WRAP_INIT = () => {
  const orig = window.fetch.bind(window);
  window.__search = [];
  window.fetch = async (input, init) => {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(raw, location.href);
    if (!url.pathname.endsWith('/v1/search')) return orig(input, init);
    if (window.__farm) url.searchParams.set('farmId', window.__farm);
    const entry = { q: url.searchParams.get('q'), farmId: url.searchParams.get('farmId'), at: Date.now() };
    window.__search.push(entry);
    if (window.__fail) {
      entry.status = window.__fail;
      return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'stub', requestId: 'stub' } }), {
        status: window.__fail,
        headers: { 'content-type': 'application/json' },
      });
    }
    const res = await orig(url.href, typeof input === 'object' && !(input instanceof URL) ? { ...init, headers: init?.headers ?? input.headers } : init);
    entry.status = res.status;
    if (res.status >= 400) entry.body = (await res.clone().text()).slice(0, 200);
    if (window.__slow && window.__slow.q === entry.q) await new Promise((r) => setTimeout(r, window.__slow.ms));
    entry.done = Date.now();
    return res;
  };
};
export const searchLog = (page) => page.evaluate(() => window.__search.map(({ q, farmId, status, body }) => ({ q, farmId, status, ...(body ? { body } : {}) })));
export const clearLog = (page) => page.evaluate(() => { window.__search = []; });
export const setWrap = (page, patch) => page.evaluate((p) => Object.assign(window, p), patch);
