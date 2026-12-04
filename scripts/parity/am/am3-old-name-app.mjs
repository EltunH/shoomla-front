// Group AM slice AM3: the builder's own live run of «qeyddə köhnə ad: …» (audit F-7), measured like am-proto.mjs f7.
// ONE login, in-app navigation only (a reload ends a real-backend session, BR-02). Mock (seed=1): through the mock
// modules the app runs on, the same rename the mock's PATCH handlers make (`keepWrittenName`, then the new name):
// supplier pty-s-03 → «… (yeni ad)», customer pty-c-02 → «… (yeni ad)», category QA-Sığorta → «QA-Sığorta (yeni)»,
// with two added records MS-950 (QA-Sığorta + pty-s-03) and SR-950 (pty-s-03). Real backend (seed=0): no writes; the
// lists are read and the old-name text must be absent (the backend sends no `formerNames`).
// Usage: node scripts/parity/am/am3-old-name-app.mjs [appUrl] [width] [seed=1|0] > out/am3-app-<mock|real>-<width>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const seed = process.argv[4] !== '0';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
const reqs = [];
const bad = [];
page.on('response', async (r) => {
  const u = new URL(r.url());
  if (!u.pathname.startsWith('/v1/')) return;
  const method = r.request().method();
  if (u.pathname === '/v1/finance/events' && method === 'GET') {
    const body = await r.json().catch(() => null);
    const rows = Array.isArray(body?.data) ? body.data : [];
    const withOld = rows.filter((row) => row.formerNames?.length).map((row) => `${row.docNo}=${row.formerNames.join('|')}`);
    reqs.push(`${method} ${u.pathname}?${u.searchParams.get('kind') ?? ''} ${r.status()} rows=${rows.length} formerNames=${JSON.stringify(withOld)}`);
  } else if (r.status() >= 400) bad.push(`${r.status()} ${method} ${u.pathname}`);
});
page.on('console', (m) => {
  if (m.type() === 'error' || /contract|zod/i.test(m.text())) bad.push(m.text().split('\n')[0].slice(0, 200));
});
const flush = (tag) => {
  show(`${tag} requests`, reqs.splice(0));
  if (bad.length) show(`${tag} errors`, bad.splice(0));
};
const style = (locator) =>
  locator.evaluate((e) => {
    const s = getComputedStyle(e);
    const b = e.getBoundingClientRect();
    return `${Math.round(b.width)}x${Math.round(b.height)}|${s.fontSize} ${s.fontWeight} ${s.color}|truncate=${s.textOverflow}|title=${e.getAttribute('title') !== null}`;
  });
/** The mock modules the app runs on (their `?t=` URLs from the resources): the renames and the two added records. */
const mockState = () =>
  page.evaluate(async () => {
    const urls = performance.getEntriesByType('resource').map((e) => e.name);
    const dbUrl = urls.find((n) => /\/src\/mocks\/db\.ts(\?|$)/.test(n));
    const finUrl = urls.find((n) => /\/src\/mocks\/finance\.ts(\?|$)/.test(n));
    if (!dbUrl || !finUrl) return `module url not listed: db ${!!dbUrl} finance ${!!finUrl}`;
    const { db, keepWrittenName } = await import(/* @vite-ignore */ dbUrl);
    const { FINANCE_CATEGORIES } = await import(/* @vite-ignore */ finUrl);
    const base = db.financeEvents.find((e) => e.docNo === 'MS-001');
    const add = (docNo, changes) =>
      db.financeEvents.push({ ...base, id: `fe-am3-${docNo}`, docNo, note: null, assignedById: null, paidById: null, ...changes });
    add('MS-950', { categoryId: 'fc-f1-u-qa-sigorta', partyId: 'pty-s-03' });
    add('SR-950', { kind: 'CAPEX', categoryId: 'fc-f1-well-water', partyId: 'pty-s-03' });
    const renameParty = (id) => {
      const party = db.parties.find((p) => p.id === id);
      keepWrittenName(id, party.name);
      db.parties = db.parties.map((p) => (p.id === id ? { ...p, name: `${p.name} (yeni ad)` } : p));
      return party.name;
    };
    const category = FINANCE_CATEGORIES.find((c) => c.id === 'fc-f1-u-qa-sigorta');
    keepWrittenName(category.id, category.name);
    const oldCategory = category.name;
    category.name = `${category.name} (yeni)`;
    return { supplier: renameParty('pty-s-03'), customer: renameParty('pty-c-02'), category: oldCategory };
  });

await step('login', async () => {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
});
show('width', width);
if (seed) await step('seed', async () => show('seed (old names)', await mockState()));
await step('nav finance', async () => {
  if (width < 1024) await page.getByRole('button', { name: /menyu|menu/i }).first().click();
  await page.getByRole('link', { name: 'Maliyyə' }).first().click();
  await page.waitForLoadState('networkidle');
});
const tab = async (name) => {
  // A tab is a button, or a link of the Maliyyə menu (Sərmayə); the visible one.
  const target = page.locator('button:visible, a:visible').filter({ hasText: name }).first();
  show(`tab ${name}`, `${await target.evaluate((e) => `${e.tagName} ${e.innerText.slice(0, 30)}`)}`);
  await target.click();
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
};
/** Every span carrying the old-name text in the shown tab: its text and look. */
const oldNameSpans = async (tag) => {
  const spans = page.locator('span').filter({ hasText: /qeyddə köhnə ad:/ });
  const count = await spans.count();
  show(`${tag} old-name spans`, count);
  for (let i = 0; i < Math.min(count, 6); i += 1) {
    const span = spans.nth(i);
    show(`${tag} span ${i}`, [(await span.innerText()).slice(0, 220), await style(span)]);
  }
  show(`${tag} overflow`, await page.evaluate(() => `${document.documentElement.scrollWidth}/${window.innerWidth}`));
};
await step('Məsrəf', async () => {
  await tab(/^Məsrəf/);
  await oldNameSpans('F7 Məsrəf');
});
flush('Məsrəf');
await step('Sərmayə', async () => {
  // Sərmayə sits behind the strip's «Daha çox» toggle (FinanceTabs).
  await page.locator('nav button[aria-expanded="false"]').last().click();
  await wait(page, 300);
  await tab(/^Sərmayə/);
  await oldNameSpans('F7 Sərmayə');
});
flush('Sərmayə');
await step('Gəlir', async () => {
  await tab(/^Gəlir/);
  await oldNameSpans('F7 Gəlir');
});
flush('Gəlir');
await step('Kassa', async () => {
  await tab(/^Kassa/);
  await oldNameSpans('F7 Kassa');
  if (seed) show('F7 Kassa new names shown', await page.getByText(/\(yeni ad\)/).count());
});
flush('Kassa');
await browser.close();
