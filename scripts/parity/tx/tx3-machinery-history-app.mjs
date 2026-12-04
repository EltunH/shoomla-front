// Group TX slice TX3: the builder's own live run of the card's «İş tarixçəsi» on the app
// (docs/inventory/drafts/tx3-machinery-history.md, measured like tx3-machinery-history-proto.mjs H0 .. H5). In-app
// navigation only after ONE login per account (a reload ends a real-backend session, BR-02).
// Mock (5173): H0 adds to the mock db (module import through the `performance` resource URL) 24 clones of Sİ-007 on
// Belarus MTZ-82 (three 1, 6, 11 days ago, 21 in 2025, 15 L each), one PENDING (2 days ago), one CANCELLED (3 days ago,
// 9 h), one with the sprayer as implement (4 days ago, 2,5 h, 15 L); then sahib@ f1: H1 «Hamısı», H2 «Daha», H3 chips,
// H4 period across cards (MTZ-80), H5 the aqreqat side; muhasib@, baxis@ read; teskilat@ «Bütün bağlar» QA-Traktor.
// Real (5180): sahib@ only, one login, first machine: the pending route's answer and what the tab shows.
// Usage: node scripts/parity/tx/tx3-machinery-history-app.mjs [appUrl] [width] > scripts/parity/tx/out/tx3-app-<mock|real>-<width>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const isReal = APP.includes('5180');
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
const context = await browser.newContext({ viewport: { width, height: 900 } });
await context.addInitScript(() => performance.setResourceTimingBufferSize(10000));
const page = await context.newPage();
const reqs = [];
const bad = [];
page.on('request', (r) => {
  const u = new URL(r.url());
  if (/^\/v1\/machines\/[^/]+\/work-entries/.test(u.pathname))
    reqs.push({ id: r, line: `${r.method()} ${u.pathname}${decodeURIComponent(u.search)}` });
});
page.on('response', async (r) => {
  const hit = reqs.find((x) => x.id === r.request());
  if (hit) {
    hit.status = r.status();
    const j = await r.json().catch(() => null);
    hit.meta = j?.meta ? { total: j.meta.total, sum: j.meta.sum, rows: j.data?.length } : j?.error?.code;
  } else if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
});
page.on('console', (m) => {
  if (m.type() === 'error') bad.push(m.text().split('\n')[0].slice(0, 200));
});
const flush = (tag) => {
  show(`${tag} requests`, reqs.splice(0).map((x) => `${x.line} ${x.status ?? '-'} ${JSON.stringify(x.meta ?? null)}`));
  if (bad.length) show(`${tag} console errors`, bad.splice(0));
};

async function login(email) {
  if (!page.url().includes('/login')) await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 800);
}
async function menu() {
  if (width < 1024) {
    await page.getByRole('button', { name: /menyu|menu/i }).first().click();
    await wait(page, 300);
  }
}
async function logout() {
  await menu();
  await page.getByRole('button', { name: 'Çıxış' }).click();
  await page.waitForURL((url) => url.pathname.startsWith('/login'), { timeout: 15000 });
  await wait(page, 500);
}
async function nav() {
  await menu();
  await page.getByRole('link', { name: 'Texnika' }).first().click();
  await page.waitForLoadState('networkidle');
  await wait(page, 1500);
}
async function pickFarm(name) {
  await page.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await page.getByRole('menuitemradio', { name }).click();
  await page.waitForLoadState('networkidle');
  await wait(page, 1200);
}
async function clickTab(name) {
  await page.getByRole('tab', { name }).first().click();
  await page.waitForLoadState('networkidle');
  await wait(page, 800);
}
async function openRow(name) {
  const row = name
    ? page.locator('main li > button[aria-expanded]', { hasText: name }).first()
    : page.locator('main li > button[aria-expanded]').first();
  if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click();
  await page.waitForLoadState('networkidle');
  await wait(page, 1000);
}
const panel = () => page.locator('main [role=region] [role=tabpanel]');
async function chip(name) {
  await panel().getByRole('radio', { name }).click();
  await page.waitForLoadState('networkidle');
  await wait(page, 800);
}

const measure = () =>
  page.evaluate(() => {
    const B = (el) => {
      if (!el) return null;
      const c = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        t: (el.innerText || '').trim().replace(/\n/g, ' | ').slice(0, 120),
        box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
        pad: c.padding, bg: c.backgroundColor, col: c.color, fs: c.fontSize, fw: c.fontWeight,
        rad: c.borderTopLeftRadius, bd: `${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor}`,
      };
    };
    const p = document.querySelector('main [role=region] [role=tabpanel]');
    if (!p) return { panel: null };
    const visible = (el) => el && el.getClientRects().length > 0;
    const table = p.querySelector('[role=table]');
    const list = p.querySelector('ul');
    const rows = table ? [...table.querySelectorAll('[role=row]')] : [];
    const items = list ? [...list.querySelectorAll('li')] : [];
    const group = p.querySelector('[role=radiogroup]');
    const more = [...p.querySelectorAll('button')].find((b) => b.innerText.startsWith('Daha'));
    const row1 = rows[1];
    return {
      sum: B(p.querySelector('p')),
      group: group ? { ...B(group), chips: [...group.children].map((c) => ({ ...B(c), on: c.getAttribute('aria-checked') })) } : null,
      empty: B([...p.querySelectorAll('p')].find((x) => x.innerText.startsWith('Bu dövrdə'))),
      tableShown: visible(table),
      listShown: visible(list),
      head: rows[0] ? { ...B(rows[0]), cols: getComputedStyle(rows[0]).gridTemplateColumns, ls: getComputedStyle(rows[0]).letterSpacing, tt: getComputedStyle(rows[0]).textTransform } : null,
      row1: row1 ? { row: B(row1), cells: [...row1.children].map(B) } : null,
      rowCount: rows.length ? rows.length - 1 : 0,
      rowTexts: rows.slice(1, 9).map((r) => r.innerText.replace(/\s+/g, ' ').trim()),
      items: items.length,
      item1: items[0] ? { li: B(items[0]), lines: [...items[0].querySelectorAll('p, span')].map(B) } : null,
      itemTexts: items.slice(0, 8).map((r) => r.innerText.replace(/\n/g, ' / ').trim()),
      more: B(more),
      error: B(p.querySelector('[role=alert]')),
      text: (p.innerText || '').replace(/\n/g, ' | ').slice(0, 200),
      docW: document.documentElement.scrollWidth,
    };
  });

async function view(tag) {
  await step(tag, async () => {
    show(tag, await measure());
    flush(tag);
  });
}

/** H0: the prototype run's state, in the mock db (inventory «Live»). */
const inject = () =>
  page.evaluate(async () => {
    const names = performance.getEntriesByType('resource').map((e) => e.name);
    const dbUrl = names.find((n) => /\/src\/mocks\/db\.ts(\?|$)/.test(n));
    if (!dbUrl) return { error: 'db module url not listed' };
    const { db } = await import(dbUrl);
    const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const ago = (n) => iso(new Date(Date.now() - n * 864e5));
    const base = db.workEntries.find((e) => e.id === 'we-2');
    if (!base) return { error: 'we-2 missing' };
    const add = (n, over, litres) => {
      const id = `we-tx3-${n}`;
      db.workEntries.push({ ...structuredClone(base), id, docNo: `Sİ-${String(900 + n)}`, machineHoursMilli: 2000, ...over });
      if (litres) db.fuelIssues.push({ docNo: `YN-${String(900 + n)}`, tankId: 'tk-f1-reserve', entryId: id, litresMilli: litres });
    };
    [1, 6, 11].forEach((d, i) => add(i + 1, { businessDate: ago(d) }, 15000));
    for (let i = 0; i < 21; i += 1) add(4 + i, { businessDate: `2025-${String(1 + (i % 12)).padStart(2, '0')}-${String(10 + (i % 15)).padStart(2, '0')}` }, 15000);
    add(30, { businessDate: ago(2), status: 'PENDING', machineHoursMilli: null }, 0);
    add(31, { businessDate: ago(3), status: 'CANCELLED', machineHoursMilli: 9000 }, 0);
    add(32, { businessDate: ago(4), implementId: 'mc-f1-sprayer', implementName: 'Çiləyici', machineHoursMilli: 2500 }, 15000);
    return { added: db.workEntries.filter((e) => e.id.startsWith('we-tx3-')).length };
  });

if (isReal) {
  await step('login', () => login('sahib@shoomla.az'));
  await step('nav', nav);
  await step('R1 open', () => openRow(null));
  await view('R1 sahib first card «İş tarixçəsi»');
  await step('R2 chip', () => chip('Son 30 gün'));
  await view('R2 «Son 30 gün»');
  await step('R3 Aqreqat', async () => {
    await clickTab(/^Aqreqat/);
    if (await page.locator('main li > button[aria-expanded]').count()) await openRow(null);
  });
  await view('R3 sahib first implement');
} else {
  await step('sahib login', () => login('sahib@shoomla.az'));
  await step('sahib f1', () => pickFarm('Quba Bağı'));
  await step('nav', nav);
  await step('H0 inject', async () => show('H0', await inject()));
  await step('H1 open', () => openRow('Belarus MTZ-82'));
  await view('H1 Belarus «Hamısı»');
  await step('H2 more', async () => {
    await panel().getByRole('button', { name: /^Daha/ }).click();
    await page.waitForLoadState('networkidle');
    await wait(page, 800);
  });
  await view('H2 after «Daha»');
  await step('H3 last30', () => chip('Son 30 gün'));
  await view('H3 «Son 30 gün»');
  await step('H3 year', () => chip('Bu il'));
  await view('H3 «Bu il»');
  await step('H3 year again', () => chip('Bu il'));
  flush('H3 «Bu il» again (no request expected)');
  await step('H3 all', () => chip('Hamısı'));
  await view('H3 «Hamısı» after paging');
  await step('H4 last30', () => chip('Son 30 gün'));
  await step('H4 open MTZ-80', () => openRow('MTZ-80'));
  await view('H4 MTZ-80 (period kept)');
  await step('H5 Aqreqat', async () => {
    await clickTab(/^Aqreqat/);
    await openRow('Çiləyici');
  });
  await view('H5 Çiləyici «Son 30 gün»');
  await step('sahib logout', logout);
  for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az']) {
    await step(`${email} login`, () => login(email));
    await step(`${email} nav`, nav);
    await step(`${email} open`, () => openRow('Belarus MTZ-82'));
    await view(`R ${email}`);
    await step(`${email} logout`, logout);
  }
  await step('teskilat login', () => login('teskilat@shoomla.az'));
  await step('teskilat nav', nav);
  await step('teskilat all', () => pickFarm('Bütün bağlar'));
  await step('V5 open', () => openRow('QA-Traktor'));
  await view('V5 teskilat QA-Traktor');
  await step('teskilat logout', logout);
}
await browser.close();
