// Fix slice AU-units (docs/inventory/drafts/au-pregate-readers.md «AU-units», U-1 .. U-5): the Agronomist's «Sahə işləri»
// reads `GET /v1/units` (the task types' units, BW8b4) and must get 200, measured on http://localhost:5173 (dev server:
// npx vite). Per role: «Sahə işləri» (journal FAKT cells, an entry detail; the plan drawer and «Tamamla» where the role
// has them), then the registry readers of units the role opens (Vahidlər, Əməliyyatlar, Məhsullar). Prints every
// /v1/units request with its status, every /v1 answer >= 400, every console error, overflow.
// Usage: node scripts/parity/s3-bw/au-units-app.mjs [width] > scripts/parity/s3-bw/out/au-units-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const overflow = (p) =>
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
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1500);
};
/** The journal's FAKT texts by document number: the table's «Axşam: fakt» cells, or the cards on a phone. */
const facts = (p) =>
  p.evaluate(() => {
    const table = document.querySelector('table');
    if (table) {
      const heads = [...table.querySelectorAll('thead th')].map((th) => th.textContent.trim());
      const at = heads.indexOf('Axşam: fakt');
      // Done lines only (a pending line's FAKT is «—»): the unit shows there.
      return [...table.querySelectorAll('tbody tr')]
        .map((tr) => {
          const cells = [...tr.querySelectorAll('td')];
          return `${cells[0]?.innerText.match(/Sİ-\d+/)?.[0] ?? '?'} | ${cells[at]?.innerText.replace(/\n/g, ' ') ?? '?'}`;
        })
        .filter((line) => !line.endsWith('| —'))
        .slice(0, 8);
    }
    return [...document.querySelectorAll('li')]
      .filter((li) => /Sİ-\d+/.test(li.innerText) && /tamamlandı/i.test(li.innerText))
      .slice(0, 6)
      .map((li) => li.innerText.replace(/\n/g, ' · ').slice(0, 160));
  });
const dialogLines = (p) =>
  p.getByRole('dialog').last().innerText().then((x) => x.split('\n').filter(Boolean));

function watch(p) {
  const log = { bad: [], units: [] };
  p.on('response', async (r) => {
    const url = new URL(r.url());
    if (url.pathname.startsWith('/v1/units')) log.units.push(`${r.status()} ${r.request().method()} ${url.pathname}${url.search}`);
    if (url.pathname.startsWith('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 140);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${url.pathname}${url.search} ${body}`);
    }
  });
  p.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  return log;
}

const ROLES = [
  { email: 'aqronom@shoomla.az', registry: [] },
  { email: 'sahib@shoomla.az', registry: ['units', 'tasks', 'products'] },
  { email: 'menecer@shoomla.az', registry: ['units', 'tasks'] },
  { email: 'muhasib@shoomla.az', registry: ['units', 'products'] },
  { email: 'operator@shoomla.az', registry: [] },
  { email: 'baxis@shoomla.az', registry: ['units', 'tasks'] },
];

console.log(`== width ${width} ==`);
for (const { email, registry } of ROLES) {
  page = await openApp(browser, '/field-work', width, 900, email);
  const log = watch(page);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 1500);
  // The sign-in may land on the role's home first: open «Sahə işləri» in the app.
  if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
  const heading =await page.locator('h1').first().innerText().catch(() => 'none');
  show(`${email} heading`, heading);
  show(`${email} journal FAKT`, await facts(page));
  show(`${email} overflow journal`, await overflow(page));
  const plan = page.getByRole('button', { name: 'Yeni iş qeydi' }).first();
  const complete = page.getByRole('button', { name: 'Tamamla' }).first();
  show(`${email} buttons`, { plan: await plan.count(), complete: await complete.count() });

  // A done line with a unit (Sİ-008, 420 metr); a role without «Sahə işləri» lands elsewhere.
  if (heading === 'Sahə işləri') await step(`${email} entry detail`, async () => {
    const doc = page.getByText('Sİ-008', { exact: true }).first();
    await doc.click();
    await wait(page, 1200);
    if (await page.getByRole('dialog').count()) {
      show(`${email} detail`, (await dialogLines(page)).slice(0, 16));
      show(`${email} overflow detail`, await overflow(page));
      await page.keyboard.press('Escape');
      await wait(page, 600);
    } else show(`${email} detail`, 'no dialog');
  });

  if (await plan.count()) {
    await step(`${email} plan drawer`, async () => {
      await plan.click();
      await wait(page, 1500);
      const d = page.getByRole('dialog').last();
      const task = d.getByLabel(/^İş növü|^Əməliyyat/).first();
      if (await task.count()) {
        await task.click();
        await wait(page, 500);
        show(`${email} task options`, (await page.getByRole('option').allInnerTexts()).slice(0, 8));
        await page.keyboard.press('Escape');
      }
      show(`${email} overflow plan`, await overflow(page));
      await page.keyboard.press('Escape');
      await wait(page, 400);
      await page.keyboard.press('Escape');
      await wait(page, 600);
    });
  }
  if (await complete.count()) {
    await step(`${email} complete dialog`, async () => {
      await complete.click();
      await wait(page, 1500);
      show(`${email} complete`, (await dialogLines(page)).slice(0, 18));
      show(`${email} overflow complete`, await overflow(page));
      await page.keyboard.press('Escape');
      await wait(page, 600);
    });
  }
  for (const tab of registry) {
    await step(`${email} registry ${tab}`, async () => {
      await go(page, `/registry/${tab}`);
      const rows = await page.evaluate(() =>
        [...document.querySelectorAll('table tbody tr, [aria-label="Siyahının qeydləri"] li')]
          .slice(0, 4)
          .map((x) => x.innerText.replace(/\n/g, ' · ').slice(0, 120)),
      );
      show(`${email} ${tab} rows`, rows);
      show(`${email} overflow ${tab}`, await overflow(page));
    });
  }
  show(`${email} units`, log.units);
  show(`${email} problems`, log.bad);
  await page.close();
}
await browser.close();
