// Gate BG1b checker G: shared helpers. `wire(page)` logs every /v1 request of the people / parties / cash routes with
// its query and body keys, checks them against api/openapi.json (undeclared key, missing required key, unknown route)
// and logs every /v1 answer >= 400 and console error. UI helpers as in scripts/parity/s3-bw/bw8c*-app.mjs.
import { readFileSync } from 'node:fs';

const api = JSON.parse(readFileSync(new URL('../../../../api/openapi.json', import.meta.url), 'utf8'));
const schemas = api.components.schemas;
const deref = (s) => (s && s.$ref ? schemas[s.$ref.split('/').at(-1)] : s);
const ops = [];
for (const [path, item] of Object.entries(api.paths)) {
  const re = new RegExp(`^${path.replace(/\{[^}]+\}/g, '[^/]+')}$`);
  const literal = path.split('/').filter((x) => x && !x.startsWith('{')).length;
  for (const [method, op] of Object.entries(item)) {
    if (!op?.responses) continue;
    const body = deref(op.requestBody?.content?.['application/json']?.schema);
    ops.push({
      method: method.toUpperCase(),
      path,
      re,
      literal,
      query: (op.parameters ?? []).filter((p) => p.in === 'query'),
      bodyKeys: body ? Object.keys(body.properties ?? {}) : null,
      bodyRequired: body?.required ?? [],
    });
  }
}
const findOp = (method, pathname) =>
  ops
    .filter((o) => o.method === method && o.re.test(pathname))
    .toSorted((a, b) => b.literal - a.literal)[0];

export const WATCH = /\/v1\/(parties|employees|users|imports\/parties|finance\/opening-balances|cash-permissions)/;

export function wire(page, filter = WATCH) {
  const log = { req: [], bad: [], viol: [] };
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (!url.pathname.startsWith('/v1/') || !filter.test(url.pathname)) return;
    let body = null;
    try {
      body = r.postDataJSON();
    } catch {}
    const qk = [...url.searchParams.keys()];
    const bk = body && typeof body === 'object' ? Object.keys(body) : [];
    const op = findOp(r.method(), url.pathname);
    const line = `${r.method()} ${url.pathname}${url.search}${body ? ` body=${JSON.stringify(body).slice(0, 300)}` : ''}`;
    log.req.push(line);
    if (!op) {
      log.viol.push(`NO-ROUTE ${r.method()} ${url.pathname}`);
      return;
    }
    const declared = op.query.map((p) => p.name);
    for (const k of qk) if (!declared.includes(k)) log.viol.push(`UNDECLARED-QUERY ${k} ${op.method} ${op.path}`);
    for (const p of op.query) if (p.required && !qk.includes(p.name)) log.viol.push(`MISSING-QUERY ${p.name} ${op.method} ${op.path}`);
    const q = url.searchParams.get('q');
    if (q !== null && op.path === '/v1/parties' && q.length < 2) log.viol.push(`Q-TOO-SHORT ${q}`);
    const limit = Number(url.searchParams.get('limit'));
    if (limit > 100) log.viol.push(`LIMIT>${limit} ${op.path}`);
    if (op.bodyKeys) {
      for (const k of bk) if (!op.bodyKeys.includes(k)) log.viol.push(`UNDECLARED-BODY ${k} ${op.method} ${op.path}`);
      for (const k of op.bodyRequired) if (!bk.includes(k)) log.viol.push(`MISSING-BODY ${k} ${op.method} ${op.path}`);
    }
  });
  page.on('response', async (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 200);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
  });
  page.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  page.on('pageerror', (e) => log.bad.push(`pageerror: ${String(e).slice(0, 200)}`));
  return log;
}

export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
export const wait = (p, ms = 500) => p.waitForTimeout(ms);
export const toasts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
export const overflow = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const scrollers = d
      ? [d, ...d.querySelectorAll('*')].filter(
          (e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible',
        )
      : [];
    return {
      page: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      dialogScrollX: scrollers.map((e) => `${e.tagName}.${String(e.className).slice(0, 40)} ${e.scrollWidth}/${e.clientWidth}`),
    };
  });
/** Client-side navigation (a reload would reseed the mock database). */
export const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1400);
};
export const listTexts = (p, phone, cells = 3) =>
  p.evaluate(
    ([isPhone, n]) => {
      const list = document.querySelector('[aria-label="Siyahının qeydləri"]');
      if (isPhone && list) return [...list.querySelectorAll('li')].map((li) => li.innerText.replace(/\n/g, ' · ').slice(0, 120));
      return [...document.querySelectorAll('table tbody tr')].map((tr) =>
        [...tr.querySelectorAll('td')].slice(0, n).map((td) => td.innerText.trim()).join(' | '),
      );
    },
    [phone, cells],
  );
export const buttons = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main button, main [role=switch], main a[href]')]
      .filter((b) => b.getBoundingClientRect().width > 0)
      .map((b) => (b.getAttribute('aria-label') || b.textContent || '').trim().slice(0, 40))
      .filter(Boolean),
  );
export const dialogLines = (p) =>
  p.getByRole('dialog').last().innerText().then((x) => x.split('\n').filter(Boolean));
export const errors = (d) =>
  d.evaluate((el) => [...el.querySelectorAll('[id$="-error"]')].map((x) => x.textContent));
export const step = async (page, tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
