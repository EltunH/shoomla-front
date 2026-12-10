// LIC2 inventory: the app's platform screens as built today (MSW mock :5173), at one width: what Phase LIC replaces.
// Read-only: opens dialogs and closes them with Escape, saves nothing.
// Usage: node scripts/parity/lic/app-lic.mjs [1280|390]. Out: scripts/parity/lic/out/app-lic-<w>.json (gitignored).
import { mkdirSync, writeFileSync } from 'node:fs';
import { APP, chromium, measure, stepper, wait } from '../agv/sa/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const r = { width };
const step = stepper(r);

const mainText = (page) =>
  page.evaluate(() => document.querySelector('main')?.innerText.replace(/\n+/g, ' | ').slice(0, 1600) ?? null);
const btn = (page, name) => page.getByRole('button', { name, exact: true });
const dlg = (page) => page.locator('[role="dialog"]').last();
const go = async (page, path) => {
  await page.goto(APP + path);
  await wait(1500);
};
const dialogFacts = (page) =>
  page.evaluate(() => {
    const card = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    if (!card) return null;
    const b = card.getBoundingClientRect();
    const ctl = [...card.querySelectorAll('input, select, textarea, button')].map((c) => {
      const q = c.getBoundingClientRect();
      return { tag: c.tagName, type: c.type ?? null, ph: c.placeholder || null, t: (c.innerText || c.value || '').slice(0, 40), x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height) };
    });
    return { text: card.innerText.replace(/\n+/g, ' | ').slice(0, 700), box: { x: Math.round(b.x), w: Math.round(b.width), h: Math.round(b.height) }, ctl };
  });
const headLines = (page) =>
  page.evaluate(() => {
    const card = { innerText: (document.querySelector('main')?.innerText ?? '').split('Xülasə')[0] };
    return card.innerText.split('\n').filter(Boolean).slice(0, 16);
  });

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await btn(page, 'Daxil ol').click();
  await page.waitForURL(/\/platform$/);
  await wait(1500);

  await step('icmal.main', () => mainText(page));
  await step('icmal.measure', () => measure(page, { h1: 'main h1' }));

  await go(page, '/platform/customers');
  await step('cust.sortOpts', () =>
    page.evaluate(() => [...document.querySelectorAll('main select')].map((s) => [...s.options].map((o) => o.text))),
  );
  await step('cust.header', () => page.evaluate(() => [...document.querySelectorAll('main thead th')].map((th) => th.innerText)));
  await step('cust.firstRow', () => page.evaluate(() => document.querySelector('main tbody tr')?.innerText.replace(/\s+/g, ' ')));

  await go(page, '/platform/licences');
  await step('lic.main', () => mainText(page));
  await step('lic.header', () => page.evaluate(() => [...document.querySelectorAll('main thead th')].map((th) => th.innerText)));
  await step('lic.measure', () =>
    measure(page, { kpiGrid: 'main div.grid', table: 'main table', wrapper: 'main div.overflow-x-auto' }),
  );
  await step('lic.dialog', async () => {
    await btn(page, 'Dəyiş').first().click();
    await wait(400);
    const facts = await dialogFacts(page);
    await page.keyboard.press('Escape');
    await wait(300);
    return facts;
  });

  for (const id of ['org-1', 'org-2', 'org-3', 'org-4']) {
    await go(page, `/platform/customers/${id}`);
    await step(`${id}.head`, () => headLines(page));
  }

  await go(page, '/platform/customers/org-1');
  await step('org-1.licTab', async () => {
    await page.getByRole('tab', { name: 'Lisenziya', exact: true }).click();
    await wait(800);
    return mainText(page);
  });
  await step('org-1.licTabMeasure', () => measure(page, { grid: 'main [role="tabpanel"] div.grid, main div.grid' }));
  await step('org-1.licDialog', async () => {
    await page.locator('main').getByRole('button', { name: 'Lisenziya' }).first().click();
    await wait(400);
    const facts = await dialogFacts(page);
    await page.keyboard.press('Escape');
    await wait(300);
    return facts;
  });
  await step('org-1.statusDialog', async () => {
    await btn(page, 'Dondur').click();
    await wait(400);
    const facts = await dialogFacts(page);
    const options = await dlg(page).locator('select option').allInnerTexts();
    await page.keyboard.press('Escape');
    await wait(300);
    return { ...facts, options };
  });
  await step('org-3.statusDialogTrial', async () => {
    await go(page, '/platform/customers/org-3');
    await btn(page, 'Dondur').click();
    await wait(400);
    const options = await dlg(page).locator('select option').allInnerTexts();
    await page.keyboard.press('Escape');
    return options;
  });
  await step('overflow', () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  await context.close();
} finally {
  await browser.close();
  writeFileSync(new URL(`app-lic-${width}.json`, outDir), JSON.stringify(r, null, 2));
}
console.log('saved', `app-lic-${width}.json`);
