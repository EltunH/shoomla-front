// Group AM fix slice AMF (docs/inventory/drafts/amf-fixes.md): the builder's own live run of G-5 and G-8 on the mock.
// ONE login, in-app navigation only (history push + popstate). G-5: while armed, every `GET /v1/auth/me` answers 3 s
// late (page.route); a settings save must toast before that read answers (fuel tolerance row, then the land term
// toggle; each saved value is set back). G-8: the Maya explain answer gets three extra lines (CARRY_IN, CARRY_OUT,
// MATERIAL without targets; page.route, the mock has none, Q708 Built); «Tam qeydə bax» is read for disabled + title.
// Usage: node scripts/parity/am/amf-app.mjs [appUrl] [width] > scripts/parity/am/out/amf-live-<width>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const FUEL = 'Yanacaq sayım toleransı (%)';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
const t0 = Date.now();
const log = [];
const mark = (what) => log.push(`${Date.now() - t0} ${what}`);
const bad = [];
page.on('console', (m) => {
  if (m.type() === 'error' || /contract|zod/i.test(m.text())) bad.push(m.text().split('\n')[0].slice(0, 200));
});
/**
 * The mock runs in the page (MSW `setupWorker`, `src/mocks/browser.ts`): page.route never sees its answers, so the
 * extra handlers go into the page's own worker (`worker.use`; a resolver that returns nothing falls through).
 */
const mockUse = () =>
  page.evaluate(async () => {
    const urls = performance.getEntriesByType('resource').map((e) => e.name);
    const workerUrl = urls.find((n) => /\/src\/mocks\/browser\.ts(\?|$)/.test(n));
    const mswUrl = urls.find((n) => /\/deps\/msw\.js(\?|$)/.test(n));
    if (!workerUrl || !mswUrl) return `module url not listed ${workerUrl} ${mswUrl}`;
    const { worker } = await import(/* @vite-ignore */ workerUrl);
    const { http, HttpResponse, delay } = await import(/* @vite-ignore */ mswUrl);
    const line = (key, source) => ({
      source, eventId: null, workEntryId: null, materialId: null, docNo: null, businessDate: '2026-09-01',
      categoryId: null, basis: 'PARCEL', overNorm: false, unpriced: false, amount: 1000, itemAmount: 1000,
      recordKey: key, recordAmount: 1000, description: `AMF ${key}`, partyName: null, assignedByName: null,
      paidByName: null, farmId: 'f1', parcelId: 'f1k1', varietyId: 'var-f1-golden', sharePercent: 100, crew: [],
      materialText: null,
    });
    const lines = [line('carryin', 'CARRY_IN'), line('carryout', 'CARRY_OUT'), line('material', 'MATERIAL')];
    worker.use(
      http.get('*/v1/auth/me', async () => {
        if (!window.__amfHold) return undefined;
        window.__amfLog.push(`${Date.now()} GET /v1/auth/me held 3000 ms`);
        await delay(3000);
        window.__amfLog.push(`${Date.now()} GET /v1/auth/me answers`);
        return undefined;
      }),
      http.get('*/v1/finance/maya/explain', () =>
        window.__amfMaya
          ? HttpResponse.json({ data: lines, meta: { page: 1, limit: 100, total: 3, totalCapped: false } })
          : undefined,
      ),
      http.get('*/v1/finance/maya/categories', () =>
        window.__amfMaya ? HttpResponse.json({ data: [] }) : undefined,
      ),
    );
    window.__amfLog = [];
    return 'mock handlers added';
  });
const setFlag = (name, on) => page.evaluate(([n, v]) => (window[n] = v), [name, on]);
const pageLog = () => page.evaluate(() => window.__amfLog.splice(0));
page.on('response', (r) => {
  const u = new URL(r.url());
  if (u.pathname === '/v1/farm-settings') mark(`${r.request().method()} /v1/farm-settings ${r.status()}`);
});
const go = async (path) => {
  await page.evaluate((p) => {
    window.history.pushState({}, '', p);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
};
const toastCount = () => page.getByText('Yadda saxlanıldı').count();
/** Arms the hold, runs the action, waits for one more «Yadda saxlanıldı», then for the held read. */
const timed = async (tag, action) => {
  const before = await toastCount();
  log.length = 0;
  await setFlag('__amfHold', true);
  mark('click');
  await action();
  await page.waitForFunction(
    (n) => [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.textContent === 'Yadda saxlanıldı').length > n,
    before,
    { timeout: 10000 },
  );
  mark('toast shown');
  await setFlag('__amfHold', false);
  await page.waitForTimeout(3500);
  // Page clock entries (epoch ms) shown relative to this run's start.
  for (const entry of await pageLog()) {
    const [at, ...what] = entry.split(' ');
    log.push(`${Number(at) - t0} ${what.join(' ')}`);
  }
  show(`${tag} timeline`, log.splice(0).sort((a, b) => parseInt(a) - parseInt(b)));
};

await step('login', async () => {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
});
show('width', width);
await step('mock handlers', async () => show('mock', await mockUse()));

await step('G-5 fuel tolerance', async () => {
  await go('/registry/config');
  const input = page.getByRole('textbox', { name: FUEL });
  const first = await input.inputValue();
  const next = first === '7' ? '8' : '7';
  await timed(`G-5 fuel ${first} -> ${next}`, async () => {
    await input.fill(next);
    await input.press('Enter');
  });
  show('G-5 fuel field after', await input.inputValue());
  await input.fill(first);
  await input.press('Enter');
  await page.waitForTimeout(1500);
  show('G-5 fuel restored', await input.inputValue());
});

await step('G-5 term toggle', async () => {
  await go('/orchards');
  const row = page.getByText('Terminologiya', { exact: false }).first().locator('xpath=..');
  const kvartal = row.getByRole('button').first();
  const name = (await kvartal.innerText()).trim();
  await timed(`G-5 toggle ${name}`, () => kvartal.click());
  const after = row.getByRole('button').first();
  show('G-5 toggle after', { text: (await after.innerText()).trim(), disabled: await after.isDisabled() });
  await after.click();
  await page.waitForTimeout(1500);
  show('G-5 toggle restored', (await row.getByRole('button').first().innerText()).trim());
});

await step('G-8 maya lines', async () => {
  await setFlag('__amfMaya', true);
  await go('/finance?tab=cost-price');
  await page.waitForTimeout(800);
  for (const key of ['carryin', 'carryout', 'material']) {
    await page.getByRole('button', { name: new RegExp(`AMF ${key}`) }).first().click();
    await page.waitForTimeout(500);
    const dialog = page.getByRole('dialog').last();
    const full = dialog.getByRole('button', { name: 'Tam qeydə bax' });
    const box = await full.boundingBox();
    show(`G-8 ${key}`, {
      disabled: await full.isDisabled(),
      title: await full.getAttribute('title'),
      cursor: await full.evaluate((e) => getComputedStyle(e).cursor),
      box: box ? `${Math.round(box.width)}x${Math.round(box.height)}` : null,
      overflow: await page.evaluate(() => `${document.documentElement.scrollWidth}/${window.innerWidth}`),
    });
    await full.hover({ force: true });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }
});
show('console errors', bad);
await browser.close();
