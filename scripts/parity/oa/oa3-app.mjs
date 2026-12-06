// Group OA slice OA3: the builder's own live run of docs/inventory/drafts/oa3-agronomy-quarter.md (B1 .. B14, owner Q688 b).
// Usage: node scripts/parity/oa/oa3-app.mjs [appUrl] [width] [part] > scripts/parity/oa/out/oa3-app-<part>-<width>.txt
//   appUrl: http://localhost:5173 (mock, default) | http://localhost:5180 (real backend)
//   part: mock (default; writes only into the page's own mock) | backend (one Sahib login, in-app navigation only, 1280
//   then 390 in the same session, ONE create without a kvartal; its id printed)
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'mock';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const DIALOG = 'div[role="dialog"]';
const LIST = 'ul[aria-label="Aqronom tövsiyələri"] > li';
const browser = await chromium.launch();

async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const log = { writes: [], errors: [] };
  page.on('console', (m) => {
    if (m.type() === 'error') log.errors.push(m.text().split('\n')[0].slice(0, 200));
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (r.request().method() !== 'POST' || u.pathname !== '/v1/agro-tasks') return;
    const j = await r.json().catch(() => null);
    log.writes.push(
      `${r.status()} body ${r.request().postData()} → id ${j?.data?.id ?? '-'} parcelId ${JSON.stringify(j?.data?.parcelId)} docNo ${j?.data?.docNo ?? '-'} ${j?.error ? JSON.stringify(j.error) : ''}`,
    );
  });
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  return { page, log };
}
const go = async (p, to) => {
  await p.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
};
async function openForm(p) {
  await p.getByRole('button', { name: '+ Tövsiyə yaz' }).click();
  await p.waitForSelector(DIALOG);
  await p.waitForLoadState('networkidle');
  await wait(p, 600);
}
const selects = (p) => p.locator(`${DIALOG} select`);
const field = (p) =>
  p.evaluate(() => {
    const d = document.querySelector('div[role="dialog"]');
    const s = d.querySelectorAll('select')[1];
    const label = d.querySelector(`label[for="${s.id}"]`);
    const r = s.getBoundingClientRect();
    return {
      label: label?.innerText,
      value: s.value,
      options: [...s.options].slice(0, 3).map((o) => o.textContent),
      count: s.options.length,
      box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
      sortField: [...d.querySelectorAll('button')].some((b) => /Bütün sortlar|sortlar/.test(b.innerText) && b.hasAttribute('aria-expanded')),
      line: d.querySelector('[data-testid="agro-missing"]')?.innerText ?? null,
      overflow: `${document.documentElement.scrollWidth - window.innerWidth} / dialog ${d.scrollWidth - d.clientWidth}`,
    };
  });
const cards = (p) => p.evaluate((sel) => [...document.querySelectorAll(sel)].map((li) => li.innerText.replace(/\n/g, ' | ').slice(0, 170)), LIST);

/** Target + first preparation, the kvartal left on the whole orchard; save once when asked. */
async function wholeRun(p, log, tag, { save, note }) {
  await openForm(p);
  show(`${tag} B1 B2 open`, await field(p));
  const second = await selects(p).nth(1).evaluate((s) => s.options[1]?.value ?? null);
  if (second) {
    await selects(p).nth(1).selectOption(second);
    await wait(p, 500);
    show(`${tag} B5 kvartal picked`, await field(p));
    await selects(p).nth(1).selectOption('');
    await wait(p, 300);
    show(`${tag} B5 back to whole`, await field(p));
  }
  const targets = await selects(p).nth(2).evaluate((s) => [...s.options].map((o) => o.value));
  if (targets.length > 2) await selects(p).nth(2).selectOption(targets[1]);
  else {
    await selects(p).nth(2).selectOption('__other');
    await p.getByLabel('Yeni hədəf').fill('Monilioz');
  }
  const preps = await p.locator(`${DIALOG} select[aria-label="Preparat"]`).first().evaluate((s) => [...s.options].map((o) => o.value));
  if (preps.length < 2) {
    show(`${tag} STOP`, 'no preparation in the catalogue: nothing to save');
    await p.getByRole('button', { name: 'İmtina' }).click();
    return;
  }
  await p.locator(`${DIALOG} select[aria-label="Preparat"]`).first().selectOption(preps[1]);
  await p.getByLabel('Qeyd').fill(note);
  await wait(p, 300);
  show(`${tag} B2 all set`, await field(p));
  if (!save) {
    await p.getByRole('button', { name: 'İmtina' }).click();
    await wait(p, 300);
    return;
  }
  const before = log.writes.length;
  await p.getByRole('button', { name: 'Tövsiyəni yaz' }).click();
  await wait(p, 1800);
  show(`${tag} B3 writes`, log.writes.slice(before));
  show(`${tag} B3 dialog after`, await p.locator(DIALOG).count());
  show(`${tag} B10 new card`, (await cards(p)).filter((c) => c.includes(note)));
}

if (part === 'backend') {
  const { page, log } = await openAs('sahib@shoomla.az');
  await page.locator('nav a', { hasText: 'Aqronomluq' }).first().click();
  await page.waitForLoadState('networkidle');
  await wait(page, 1500);
  show('R cards before', await cards(page));
  await wholeRun(page, log, 'R 1280', { save: true, note: `OA3 canli butun bag ${new Date().toISOString().slice(0, 16)}` });
  await page.setViewportSize({ width: 390, height: 900 });
  await wait(page, 800);
  await wholeRun(page, log, 'R 390', { save: false, note: 'OA3 390' });
  show('R 390 cards', (await cards(page)).slice(0, 3));
  show('R writes (ids)', log.writes);
  show('R console errors', log.errors);
} else {
  const { page, log } = await openAs('sahib@shoomla.az');
  await go(page, '/agronomy');
  await wholeRun(page, log, `M ${width}`, { save: true, note: 'OA3 mock butun bag' });
  await page.getByPlaceholder(/^Tövsiyə axtar/).fill('bütün bağ');
  await wait(page, 500);
  show(`M ${width} B11 search «bütün bağ»`, await cards(page));
  show(`M ${width} overflow`, await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth));
  show(`M ${width} console errors`, log.errors);
  // B7: the orchard own term on «Böyük Bağ» (parsels).
  const sezon = await openAs('sezon@shoomla.az');
  await go(sezon.page, '/agronomy');
  await openForm(sezon.page);
  const farms = await selects(sezon.page).nth(0).evaluate((s) => [...s.options].map((o) => `${o.value}=${o.textContent}`));
  show(`M ${width} B7 farms`, farms);
  const big = farms.find((f) => f.includes('Böyük Bağ'))?.split('=')[0];
  if (big) {
    await selects(sezon.page).nth(0).selectOption(big);
    await wait(sezon.page, 800);
    show(`M ${width} B7 B8 Böyük Bağ`, await field(sezon.page));
  }
  // B12: «Bütün bağlar» (teskilat@), the whole-orchard cards with their orchard.
  const all = await openAs('teskilat@shoomla.az');
  await go(all.page, '/agronomy');
  show(`M ${width} B12 Bütün bağlar whole cards`, (await cards(all.page)).filter((c) => c.includes('bütün bağ')).slice(0, 4));
}
await browser.close();
