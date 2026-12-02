// Gate FF round 1: a fetch wrapper for the app page (page.route does not see what the MSW worker answers). Logs every
// /v1 call with its method, path + query and body (`window.__log`), and applies `window.__stubs`: a `status` answer, or
// a `patch` (a function body over the real answer's json).
export const WRAP = () => {
  const orig = window.fetch.bind(window);
  // Stubs survive a reload (an app language change reloads the page).
  try {
    window.__stubs = JSON.parse(localStorage.getItem('ffgate.stubs') ?? '[]');
  } catch {
    window.__stubs = [];
  }
  window.__log = [];
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const method = String(init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET')).toUpperCase();
    const body = typeof init?.body === 'string' ? init.body : '';
    if (url.includes('/v1/')) {
      const u = new URL(url, location.href);
      window.__log.push(`${method} ${u.pathname}${u.search} ${body}`.trim());
    }
    const at = window.__stubs.findIndex((s) => s.method === method && new RegExp(s.re).test(url));
    const stub = at < 0 ? null : window.__stubs[at];
    const answer = (status, json) =>
      new Response(JSON.stringify(json), { status, headers: { 'content-type': 'application/json' } });
    if (stub?.patch) {
      const res = await orig(input, init);
      const json = await res.json();
      return answer(res.status, new Function('json', stub.patch)(json));
    }
    if (stub?.status) return answer(stub.status, stub.body ?? {});
    return orig(input, init);
  };
};
export const setStubs = (page, stubs) =>
  page.evaluate((s) => {
    window.__stubs = s;
    localStorage.setItem('ffgate.stubs', JSON.stringify(s));
  }, stubs);
export const logOf = (page, re) => page.evaluate((r) => window.__log.filter((c) => new RegExp(r).test(c)), re);
export const clearLog = (page) => page.evaluate(() => { window.__log = []; });
