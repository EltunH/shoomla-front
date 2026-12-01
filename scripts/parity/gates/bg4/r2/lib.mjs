// Gate BG4 round 2: shared helpers. A copy of the round 1 bw8g helpers (scripts/parity/gates/bg4/bw8g/lib.mjs) whose
// window.fetch wrapper also records each /v1 answer's status (MSW answers in the service worker, so page.route and
// page.on('response') are not relied on). DTO-only: `stripFn` cuts the work-entry answers to the openapi DTO.
import { chromium } from '../../../proto.mjs';

export { chromium };
export const APP = 'http://localhost:5173';
export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
export const wait = (p, ms = 500) => p.waitForTimeout(ms);
export const lines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean);

const INIT = () => {
  const real = window.fetch.bind(window);
  window.__rules = [];
  window.__log = [];
  window.__status = [];
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method) ?? 'GET').toUpperCase();
    const path = new URL(url, location.href).pathname + new URL(url, location.href).search;
    const isApi = path.startsWith('/v1/');
    if (isApi) {
      let body = null;
      try {
        body = init?.body ? JSON.parse(String(init.body)) : null;
      } catch {}
      window.__log.push({ method, path, body, at: Date.now() });
    }
    const note = (res) => {
      if (isApi) window.__status.push(`${res.status} ${method} ${path.split('?')[0]}`);
      return res;
    };
    const rule = window.__rules.find((r) => r.times !== 0 && r.method === method && new RegExp(r.path).test(path));
    if (!rule) return note(await real(input, init));
    if (rule.times > 0) rule.times -= 1;
    if (rule.delay) await new Promise((r) => setTimeout(r, rule.delay));
    if (rule.status) {
      return note(
        new Response(JSON.stringify(rule.body ?? {}), { status: rule.status, headers: { 'Content-Type': 'application/json' } }),
      );
    }
    const res = await real(input, init);
    if (!rule.fn) return note(res);
    const json = await res.clone().json();
    // eslint-disable-next-line no-new-func
    const out = new Function('json', 'path', rule.fn)(json, path) ?? json;
    return note(new Response(JSON.stringify(out), { status: res.status, headers: res.headers }));
  };
};

/** A page signed in as `email` with the fetch wrapper installed; lands on `path`. */
export async function openStubbed(browser, path, width, email = 'sahib@shoomla.az', height = 900, rules = null) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(INIT);
  if (rules) await context.addInitScript((r) => (window.__rules = r), rules);
  const page = await context.newPage();
  page.__bad = [];
  page.on('console', (m) => {
    if (m.type() === 'error') page.__bad.push(`console: ${m.text().slice(0, 160)}`);
  });
  await page.goto(APP + path);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  await wait(page, 1200);
  return page;
}

export const setRules = (p, rules) => p.evaluate((r) => (window.__rules = r), rules);
export const takeLog = (p) => p.evaluate(() => window.__log.splice(0));
/** /v1 answers >= 400 since the last call. */
export const takeBad = (p) => p.evaluate(() => window.__status.splice(0).filter((s) => Number(s.slice(0, 3)) >= 400));
export const err = (code, message, rule, details) => ({
  error: { code, message, ...(rule ? { rule } : {}), ...(details ? { details } : {}), requestId: 'gate' },
});
export const overflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
export const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status], [data-sonner-toast]')].map(
      (t) => t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );
export const clearToasts = async (p) => {
  const close = p.locator('[aria-live=polite] button');
  for (let i = (await close.count()) - 1; i >= 0; i -= 1) await close.nth(i).click({ timeout: 1000 }).catch(() => {});
  await p.waitForTimeout(300);
};
export const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1500);
};
export const pickFarm = async (p, name) => {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await wait(p, 1500);
};
export const clearFilters = async (p) => {
  const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await clear.count()) await clear.first().click();
  await wait(p, 1200);
};
export const keysOf = (o) => (o && typeof o === 'object' ? Object.keys(o).toSorted() : o);

// The mock's BR extras of a work entry (round 1 s-journal.mjs), cut so the answer is the openapi DTO.
const EXTRAS = [
  'taskName', 'taskUnit', 'names', 'crewText', 'crew', 'staffIds', 'planLineCount', 'dayOverReason', 'fertigation',
  'responsibleName', 'fullSize', 'agronomy', 'createdAt', 'createdBy', 'completedBy', 'financeRecords', 'wageDocNo',
  'imported', 'importedCrew', 'machineName', 'implementName', 'driverName', 'driverPay', 'farmId',
];
const LIST_ONLY = ['wageTotal', 'harvest', 'materials', 'fuel', 'attendeeIds'];
export const stripFn = (edits = {}, { keepFarm = false } = {}) => `
  const EX = ${JSON.stringify(EXTRAS)}.filter((k) => !(${keepFarm} && k === 'farmId'));
  const LO = ${JSON.stringify(LIST_ONLY)};
  const edits = ${JSON.stringify(edits)};
  const fix = (row, isList) => {
    for (const k of EX) delete row[k];
    if (isList) for (const k of LO) delete row[k];
    for (const f of ['doseDeviation', 'phiFlag']) if (row[f]) for (const i of row[f].items) delete i.materialName;
    if (row.phiResolution) delete row.phiResolution.resolvedByName;
    for (const m of row.materials ?? []) { delete m.materialName; delete m.unit; }
    for (const f of row.fuel ?? []) { delete f.tankName; delete f.value; }
    Object.assign(row, edits[row.docNo] ?? {});
    return row;
  };
  if (Array.isArray(json.data)) json.data = json.data.map((r) => fix(r, true));
  else if (json.data && json.data.docNo) json.data = fix(json.data, false);
  return json;`;
export const LIST = '^/v1/work-entries\\?';
export const DETAIL = '^/v1/work-entries/[^/?]+\\?farmId';
