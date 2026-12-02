// Gate AU5 round 2: a fetch wrapper in the page before the app (page.route does not see what the MSW worker answers).
// `GET /v1/search`: logs `{q, farmId, status, hits}` in `window.__search` (hits reduced to kind, id, farmId, farmName,
// amount, label fields); `window.__slow = {q, ms}` delays that text's answer; `window.__failQ = {q, status}` answers that
// text with an error. `GET /v1/auth/me`: the last answer is kept in `window.__me` (farms, permissions per farm).
export const WRAP_INIT = () => {
  const orig = window.fetch.bind(window);
  window.__search = [];
  window.__me = null;
  window.fetch = async (input, init) => {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(raw, location.href);
    if (url.pathname.endsWith('/v1/auth/me')) {
      const res = await orig(input, init);
      try {
        window.__me = await res.clone().json();
      } catch {
        window.__me = null;
      }
      return res;
    }
    if (!url.pathname.endsWith('/v1/search')) return orig(input, init);
    // The caller's token and the API base, so `me(page)` can read `/auth/me` itself.
    const h = init?.headers ?? (typeof input === 'object' && !(input instanceof URL) ? input.headers : null);
    window.__auth = h instanceof Headers ? h.get('Authorization') : (h?.Authorization ?? h?.authorization ?? null);
    window.__api = url.origin + url.pathname.replace(/\/search$/, '');
    window.__origFetch = orig;
    const entry ={ q: url.searchParams.get('q'), farmId: url.searchParams.get('farmId'), at: Date.now() };
    window.__search.push(entry);
    if (window.__failQ && window.__failQ.q === entry.q) {
      entry.status = window.__failQ.status;
      return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'stub', requestId: 'stub' } }), {
        status: window.__failQ.status,
        headers: { 'content-type': 'application/json' },
      });
    }
    const res = await orig(input, init);
    entry.status = res.status;
    try {
      const json = await res.clone().json();
      const data = Array.isArray(json) ? json : json.data;
      entry.hits = (data ?? []).map((h) => ({
        kind: h.kind,
        id: h.id,
        farmId: h.farmId,
        farmName: h.farmName,
        ...('amount' in h ? { amount: h.amount } : {}),
        ...('state' in h ? { state: h.state } : {}),
        ...('docNo' in h ? { docNo: h.docNo } : {}),
        ...('name' in h ? { name: h.name } : {}),
        ...('varietyName' in h ? { varietyName: h.varietyName } : {}),
        ...('partyName' in h ? { partyName: h.partyName, categoryName: h.categoryName } : {}),
      }));
    } catch {
      entry.hits = null;
    }
    if (window.__slow && window.__slow.q === entry.q) await new Promise((r) => setTimeout(r, window.__slow.ms));
    entry.done = Date.now();
    return res;
  };
};
export const searchLog = (page) => page.evaluate(() => window.__search);
export const clearLog = (page) => page.evaluate(() => { window.__search = []; });
export const setWrap = (page, patch) => page.evaluate((p) => Object.assign(window, p), patch);
/** `/auth/me` read with the caller's own token (after at least one search request). */
export const me = (page) =>
  page.evaluate(async () => {
    if (!window.__auth) return { error: 'no token seen yet' };
    const res = await window.__origFetch(`${window.__api}/auth/me`, { headers: { Authorization: window.__auth } });
    return res.json();
  });
