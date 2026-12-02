// BG5 fix round 1: the checker D fetch wrapper (`D/stub.mjs`: page.route does not see what the MSW worker answers) plus
// two stub kinds the fixes need: `lost` (the mock writes, then the answer is replaced by `status`: a lost answer) and
// `bodyRe` (the stub applies only when the request body matches). `window.__calls` logs every non-GET /v1 call.
export const WRAP_INIT = () => {
  const orig = window.fetch.bind(window);
  window.__stubs = [];
  window.__calls = [];
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const method = String(init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET')).toUpperCase();
    const body = typeof init?.body === 'string' ? init.body : '';
    if (method !== 'GET' && url.includes('/v1/')) window.__calls.push(`${method} ${new URL(url, location.href).pathname} ${body}`);
    const at = window.__stubs.findIndex(
      (s) => s.method === method && new RegExp(s.re).test(url) && (!s.bodyRe || new RegExp(s.bodyRe).test(body)),
    );
    const stub = at < 0 ? null : window.__stubs[at];
    if (stub) {
      if (stub.once) window.__stubs.splice(at, 1);
      const answer = (status, json) =>
        new Response(JSON.stringify(json), { status, headers: { 'content-type': 'application/json' } });
      if (stub.lost) {
        await orig(input, init);
        return answer(stub.status, stub.body ?? {});
      }
      if (stub.patch) {
        const res = await orig(input, init);
        const json = await res.json();
        return answer(res.status, new Function('json', stub.patch)(json));
      }
      if (stub.status) return answer(stub.status, stub.body ?? {});
    }
    return orig(input, init);
  };
};
export const setStubs = (page, stubs) => page.evaluate((s) => { window.__stubs = s; }, stubs);
export const calls = (page, re) => page.evaluate((r) => window.__calls.filter((c) => new RegExp(r).test(c)), re);
export const clearCalls = (page) => page.evaluate(() => { window.__calls = []; });
export const err = (status, error) => ({ status, body: { error: { message: 'stub', requestId: 'stub', ...error } } });
