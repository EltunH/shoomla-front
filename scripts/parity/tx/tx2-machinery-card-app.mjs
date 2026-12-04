// Group TX slice TX2: the builder's own live run of the opened machine card on the app
// (docs/inventory/drafts/tx2-machinery-card.md, measured like tx2-machinery-card-proto.mjs C1 .. C5, R). In-app
// navigation only after ONE login per account (a reload ends a real-backend session, BR-02).
// Mock (5173): sahib@ f1 (Belarus MTZ-82, MTZ-80, Çiləyici, «Xərc yaz»), menecer@, muhasib@, baxis@, teskilat@ («Bütün
// bağlar», QA-Traktor). Real (5180): sahib@ only, one login, its first orchard, first machine; «Xərc yaz» opens the drawer
// (no write).
// Usage: node scripts/parity/tx/tx2-machinery-card-app.mjs [appUrl] [width] > scripts/parity/tx/out/tx2-app-<mock|real>-<width>.txt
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
const page = await context.newPage();
const reqs = [];
const bad = [];
page.on('request', (r) => {
  const u = new URL(r.url());
  if (/^\/v1\/machines\//.test(u.pathname) && !u.pathname.endsWith('/options'))
    reqs.push({ id: r, line: `${r.method()} ${u.pathname}${decodeURIComponent(u.search)}` });
});
page.on('response', (r) => {
  const hit = reqs.find((x) => x.id === r.request());
  if (hit) hit.status = r.status();
  else if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
});
page.on('console', (m) => {
  if (m.type() === 'error') bad.push(m.text().split('\n')[0].slice(0, 200));
});
const flush = (tag) => {
  show(`${tag} requests`, reqs.splice(0).map((x) => `${x.line} ${x.status ?? '-'}`));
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
async function clickTab(name, scope = page) {
  await scope.getByRole('tab', { name }).first().click();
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

const measure = () =>
  page.evaluate(() => {
    const B = (el) => {
      if (!el) return null;
      const c = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        t: (el.innerText || '').trim().replace(/\n/g, ' | ').slice(0, 90),
        box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
        pad: c.padding, bg: c.backgroundColor, col: c.color, fs: c.fontSize, fw: c.fontWeight,
        rad: c.borderTopLeftRadius, bd: `${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor}`,
      };
    };
    const card = document.querySelector('main [role=region]');
    if (!card) return { card: null, docW: document.documentElement.scrollWidth };
    const inner = card.firstElementChild;
    const labels = [...card.querySelectorAll('[data-kpi-label]')];
    const grid = labels[0]?.parentElement.parentElement;
    const bar = card.querySelector('[role=progressbar]');
    return {
      card: B(card),
      inner: { ...B(inner), gap: getComputedStyle(inner).rowGap },
      due: B([...card.querySelectorAll('p')].find((p) => p.innerText.startsWith('BAXIM VAXTIDIR'))),
      grid: grid ? getComputedStyle(grid).gridTemplateColumns : null,
      kpis: labels.map((l) => {
        const tile = l.parentElement;
        return { tile: B(tile), label: B(l), value: B(l.nextElementSibling), sub: B(tile.lastElementChild) };
      }),
      bar: bar ? { now: bar.getAttribute('aria-valuenow'), fill: B(bar.firstElementChild) } : null,
      tabs: [...card.querySelectorAll('[role=tab]')].map((x) => ({ ...B(x), sel: x.getAttribute('aria-selected') })),
      buttons: [...card.querySelectorAll('button:not([role=tab])')].map(B),
      rows: [...card.querySelectorAll('[role=tabpanel] dl > div')].map((d) => ({
        row: B(d), key: B(d.children[0]), value: B(d.children[1]),
      })),
      table: [...card.querySelectorAll('[role=tabpanel] tr')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()),
      head: B(card.querySelector('[role=tabpanel] th')),
      panel: (card.querySelector('[role=tabpanel]')?.innerText || '').replace(/\n/g, ' | ').slice(0, 160),
      error: B(card.querySelector('[role=alert]')),
      docW: document.documentElement.scrollWidth,
    };
  });

async function view(tag) {
  await step(tag, async () => {
    show(tag, await measure());
    flush(tag);
  });
}
async function tabs(tag) {
  for (const name of ['Xərclər', 'Dəyər', 'Baxım']) {
    await step(`${tag} ${name}`, () => clickTab(name, page.locator('main [role=region]')));
    await view(`${tag} ${name}`);
  }
}
async function expense(tag) {
  await step(tag, async () => {
    await page.locator('main [role=region]').getByRole('button', { name: 'Xərc yaz' }).click();
    await page.waitForLoadState('networkidle');
    await wait(page, 1500);
    const drawer = page.getByRole('dialog', { name: 'Yeni məsrəf' });
    show(`${tag} url`, new URL(page.url()).pathname + new URL(page.url()).search);
    show(`${tag} drawer`, await drawer.count());
    const select = drawer.getByRole('combobox', { name: /^Texnika/ });
    show(`${tag} machine`, (await select.count()) ? await select.evaluate((s) => s.options[s.selectedIndex].text) : 'no select');
    const farm = drawer.getByRole('combobox', { name: /^Bağ/ });
    show(`${tag} farm`, (await farm.count()) ? await farm.first().evaluate((s) => s.options[s.selectedIndex].text) : 'no farm select');
    flush(tag);
    // Back to Texnika (in-app history, no reload): the drawer goes with the finance page, nothing is written.
    await page.evaluate(() => window.history.back());
    await wait(page, 1500);
    show(`${tag} back`, new URL(page.url()).pathname);
  });
}

if (isReal) {
  await step('login', () => login('sahib@shoomla.az'));
  await step('nav', nav);
  await step('R1 open', () => openRow(null));
  await view('R1 sahib first card');
  await tabs('R1');
  await step('R2 Aqreqat', async () => {
    await clickTab(/^Aqreqat/);
    if (await page.locator('main li > button[aria-expanded]').count()) await openRow(null);
  });
  await view('R2 sahib first implement');
  await step('R3 back', async () => {
    await clickTab(/^Özügedən/);
    await openRow(null);
  });
  await expense('R3 Xərc yaz');
} else {
  await step('sahib login', () => login('sahib@shoomla.az'));
  await step('sahib f1', () => pickFarm('Quba Bağı'));
  await step('nav', nav);
  await step('C1 open', () => openRow('Belarus MTZ-82'));
  await view('C1 Belarus MTZ-82');
  await tabs('C1');
  await step('C2 open MTZ-80', () => openRow('MTZ-80'));
  await view('C2 MTZ-80 (tab kept)');
  await step('C3 Aqreqat', async () => {
    await clickTab(/^Aqreqat/);
    await openRow('Çiləyici');
    await clickTab('Xərclər', page.locator('main [role=region]'));
  });
  await view('C3 Çiləyici');
  await step('C1 back', async () => {
    await clickTab(/^Özügedən/);
    await openRow('Belarus MTZ-82');
  });
  await expense('C4 Xərc yaz');
  await step('sahib logout', logout);
  for (const email of ['menecer@shoomla.az', 'muhasib@shoomla.az', 'baxis@shoomla.az']) {
    await step(`${email} login`, () => login(email));
    await step(`${email} nav`, nav);
    await step(`${email} open`, () => openRow('Belarus MTZ-82'));
    await step(`R ${email} buttons`, async () =>
      show(`R ${email} buttons`, await page.locator('main [role=region] button:not([role=tab])').allInnerTexts()),
    );
    flush(`R ${email}`);
    await step(`${email} logout`, logout);
  }
  await step('teskilat login', () => login('teskilat@shoomla.az'));
  await step('teskilat nav', nav);
  await step('teskilat all', () => pickFarm('Bütün bağlar'));
  await step('C5 open', () => openRow('QA-Traktor'));
  await view('C5 teskilat QA-Traktor');
  await step('teskilat logout', logout);
}
await browser.close();
