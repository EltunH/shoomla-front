// LIC4 live check: İcmal KPI grid (B-6), prototype (P:89) vs app (PlatformOverviewView), at 1280 x 900 and 390 x 844.
// Usage: node scripts/parity/lic/lic4-live.mjs <label>. Out: scripts/parity/lic/out/lic4-live-<label>.json (gitignored).
// Needs the prototype on :8090 and the mock app on :5173. Own browser, closed in finally.
import { mkdirSync, writeFileSync } from 'node:fs';
import { APP, SA_URL, chromium, ownerStorage, stepper, wait } from '../agv/sa/lib.mjs';

const label = process.argv[2] ?? 'run';
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const r = {};
const step = stepper(r);
const seed = ownerStorage();

/** Grid box, computed columns, classes and every card's box. */
const grid = (page, sel) =>
  page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return {
      cls: el.className || null,
      box: { w: Math.round(b.width), h: Math.round(b.height) },
      gtc: getComputedStyle(el).gridTemplateColumns,
      gap: getComputedStyle(el).columnGap,
      kids: [...el.children].map((c) => {
        const q = c.getBoundingClientRect();
        return { t: c.innerText.replace(/\s+/g, ' ').trim().slice(0, 40), x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height) };
      }),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  }, sel);

const browser = await chromium.launch();
try {
  for (const width of [1280, 390]) {
    const height = width < 500 ? 844 : 900;
    const proto = await browser.newContext({ viewport: { width, height } });
    await proto.addInitScript((s) => {
      if (location.port !== '8090' || localStorage.getItem('__seeded')) return;
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
      localStorage.setItem('__seeded', '1');
    }, seed);
    const pp = await proto.newPage();
    pp.setDefaultTimeout(8000);
    await pp.goto(SA_URL);
    await wait(1800);
    await step(`proto.${width}`, () => grid(pp, 'main div[style*="minmax(150px"]'));
    await proto.close();

    const app = await browser.newContext({ viewport: { width, height } });
    const page = await app.newPage();
    page.setDefaultTimeout(8000);
    await step(`app.${width}`, async () => {
      await page.goto(APP + '/platform/login');
      await page.getByLabel('E-poçt').fill('admin@shoomla.az');
      await page.getByLabel('Şifrə').fill('demo1234');
      await page.getByRole('button', { name: 'Daxil ol', exact: true }).click();
      await page.waitForURL(/\/platform$/);
      await wait(1500);
      const main = await page.evaluate(() => {
        const m = document.querySelector('main');
        return m ? Math.round(m.getBoundingClientRect().width) : null;
      });
      return { mainW: main, grid: await grid(page, 'main div.grid') };
    });
    await app.close();
  }
} finally {
  await browser.close();
}
writeFileSync(new URL(`lic4-live-${label}.json`, outDir), JSON.stringify(r, null, 2));
for (const [k, v] of Object.entries(r)) {
  const g = v?.grid ?? v;
  console.log(k, v?.mainW ?? '', g?.gtc, g?.box, (g?.kids ?? []).map((c) => `${c.w}@${c.y}`).join(' '), 'ovf', g?.overflow, v?.error ?? '');
}
