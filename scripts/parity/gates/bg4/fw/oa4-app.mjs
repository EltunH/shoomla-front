// Phase OA slice OA4 (owner Q395 a + note, 2026-11-30): the «Davamiyyət tabeli» staff sheet counts a driver's worked
// days whatever his pay mode (HOURLY Elnur, DAILY Kamran on f1; MONTHLY Tural on f2). Measured on
// http://localhost:5173 (dev server: npx vite) as the Sahib, Sahə işləri › Davamiyyət tabeli, the current month.
// The seed has no completed driver line in the current month (only Sİ-007, 20.10), so the script adds them into the
// page's mock db (dynamic import of /src/mocks/db.ts, the module the MSW worker reads; copies of Sİ-007 with only a
// driver): f1 Kamran 2 lines today + 1 the other day, Elnur 1 the other day; f2 Tural today + the other day. The
// lines go in before the tab is opened, so its first report request reads them. A reload resets the mock db.
// Usage: node scripts/parity/s3-bw/oa4-app.mjs [width] > scripts/parity/s3-bw/out/oa4-app-<width>.txt
import { chromium, openApp } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const page = await openApp(browser, '/field-work', width);
const errors = [];
const bad = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));

const PLAN = {
  f1: [
    ['emp-f1-4', 'today'],
    ['emp-f1-4', 'today'],
    ['emp-f1-4', 'other'],
    ['emp-f1-3', 'other'],
  ],
  f2: [
    ['emp-f2-2', 'today'],
    ['emp-f2-2', 'other'],
  ],
};

for (const farm of ['f1', 'f2']) {
  await page.evaluate((selection) => {
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection }, version: 1 }));
  }, farm);
  await page.reload();
  await page.waitForLoadState('networkidle');
  const added = await page.evaluate(
    async ({ farm, lines }) => {
      // Gate BG4: the module the app loaded (a vite HMR `?t=` stamp makes the bare URL a second, unread module).
      const loaded = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/db\.ts/.test(n));
      const { db } = await import(loaded ?? '/src/mocks/db.ts');
      const pad = (n) => String(n).padStart(2, '0');
      const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      const now = new Date();
      const today = iso(now);
      const prev = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const other = iso(prev).slice(0, 7) === today.slice(0, 7) ? iso(prev) : iso(next);
      const base = db.workEntries.find((entry) => entry.docNo === 'Sİ-007');
      lines.forEach(([driverId, when], index) => {
        const n = `${farm}-${String(index + 1)}`;
        db.workEntries.push({
          ...base,
          id: `we-oa4-${n}`,
          planId: `wp-oa4-${n}`,
          docNo: `Sİ-9${farm === 'f1' ? '1' : '2'}${String(index + 1)}`,
          farmId: farm,
          parcelId: farm === 'f1' ? 'f1k1' : 'f2k1',
          businessDate: when === 'today' ? today : other,
          status: 'COMPLETED',
          attendeeIds: [],
          crew: [],
          wageShare: null,
          driverId,
        });
      });
      return { today, other, added: lines.length };
    },
    { farm, lines: PLAN[farm] },
  );
  show(`${farm} injected`, added);
  // The tab is opened after the lines are in, so its first report request reads them.
  await page.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
  await page.waitForTimeout(1500);
  show(`${farm} month`, await page.getByLabel('Ay:').inputValue());
  const rows = await page.evaluate(() => {
    const heading = [...document.querySelectorAll('h3')].find((h) =>
      h.innerText.startsWith('Daimi işçilər'),
    );
    const section = heading?.closest('section');
    return [...(section?.querySelectorAll('button') ?? [])].map((b) => {
      const parts = [...b.querySelectorAll('span')].map((s) => s.innerText.trim()).filter(Boolean);
      const r = b.getBoundingClientRect();
      return { parts, box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}` };
    });
  });
  for (const row of rows) show(`${farm} row`, row);
  show(
    `${farm} overflow`,
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  );
}
show('/v1 >= 400', bad);
show('console errors', errors);
await browser.close();
