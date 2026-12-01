// Gate BG5 checker C: failed / slow answers under the MSW service worker. `page.route` never sees a request the
// worker answers, so the page's own `fetch` is wrapped (an init script): a rule `{method, path (regex on path+query),
// status, body, once, hold}` answers that status, or holds the request until `release(page)`.
// Usage: open(browser, { ..., init: failInit }); await setFail(page, [{ method: 'POST', path: '^/v1/x$', status: 500 }]);
export const failInit = () => {
  const orig = window.fetch.bind(window);
  window.__rules = [];
  window.__held = 0;
  window.fetch = async (input, init) => {
    const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method ?? 'GET')).toUpperCase();
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    const rule = window.__rules.find((r) => r.method === method && new RegExp(r.path).test(url.pathname + url.search));
    if (rule) {
      if (rule.once) window.__rules = window.__rules.filter((x) => x !== rule);
      if (rule.widen) {
        // a paged answer stretched to `widen` rows in all (copies of the real rows with new ids)
        const res = await orig(input, init);
        const j = await res.json();
        const pg = Number(url.searchParams.get('page') ?? 1);
        const lim = Number(url.searchParams.get('limit') ?? 30);
        // later pages copy the first non-empty answer's rows (the real page 2 may be empty)
        if (j.data.length) window.__widenBase = j.data;
        const base = window.__widenBase ?? [];
        const n = Math.max(0, Math.min(lim, rule.widen - (pg - 1) * lim));
        j.data = Array.from({ length: n }, (_, i) => ({ ...base[i % base.length], id: `00000000-0000-4000-8000-${String(pg * 1000 + i).padStart(12, '0')}`, docNo: `TX-${pg}-${i}` }));
        j.meta = { ...j.meta, total: rule.widen };
        window.__widened = [...(window.__widened ?? []), `${url.pathname}${url.search}`];
        return new Response(JSON.stringify(j), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      if (rule.hold) {
        window.__held += 1;
        await new Promise((res) => (window.__release = res));
        return orig(input, init);
      }
      return new Response(JSON.stringify(rule.body ?? { error: { code: 'INTERNAL', message: 'gate' } }), {
        status: rule.status,
        headers: { 'content-type': 'application/json' },
      });
    }
    return orig(input, init);
  };
};
export const setFail = (page, rules) => page.evaluate((r) => { window.__rules = r; window.__held = 0; }, rules);
export const held = (page) => page.evaluate(() => window.__held);
export const release = (page) => page.evaluate(() => { window.__rules = []; window.__release?.(); });
export const err = (code, rule, extra = {}) => ({ error: { code, message: code, ...(rule ? { rule } : {}), ...extra } });
