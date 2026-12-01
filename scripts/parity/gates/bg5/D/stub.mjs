// Gate BG5 checker D: a window.fetch wrapper installed before the app (page.route does not see the requests the MSW
// service worker answers). `window.__stubs` = [{method, re, status?, body?, delay?}]: a match waits `delay` ms, then
// answers `status` with `body`, or (no status) goes on to the mock. `window.__calls` logs every non-GET /v1 call with
// its body, stubbed or not.
export const STUB_INIT = () => {
  const orig = window.fetch.bind(window);
  window.__stubs = [];
  window.__calls = [];
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const method = String(init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET')).toUpperCase();
    if (method !== 'GET' && url.includes('/v1/')) window.__calls.push(`${method} ${new URL(url, location.href).pathname} ${typeof init?.body === 'string' ? init.body : ''}`);
    const stub = window.__stubs.find((s) => s.method === method && new RegExp(s.re).test(url));
    if (stub) {
      if (stub.delay) await new Promise((r) => setTimeout(r, stub.delay));
      if (stub.status)
        return new Response(JSON.stringify(stub.body ?? {}), { status: stub.status, headers: { 'content-type': 'application/json' } });
      if (stub.patch) {
        // `patch`: the body of a function (json) => json applied to the mock's answer.
        const res = await orig(input, init);
        const json = await res.json();
        return new Response(JSON.stringify(new Function('json', stub.patch)(json)), { status: res.status, headers: { 'content-type': 'application/json' } });
      }
    }
    return orig(input, init);
  };
};
export const setStubs = (page, stubs) => page.evaluate((s) => { window.__stubs = s; }, stubs);
export const calls = (page, re) =>
  page.evaluate((r) => window.__calls.filter((c) => new RegExp(r).test(c)), re);
export const clearCalls = (page) => page.evaluate(() => { window.__calls = []; });
export const err = (status, error) => ({ status, body: { error: { message: 'stub', requestId: 'stub', ...error } } });
