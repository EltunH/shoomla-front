// Group AM slice AM4: the builder's own live run of the land «Göllər & Suvarma» lake tiles (audit LND-32), measured
// like am-proto.mjs land. ONE login, in-app navigation only (a reload ends a real-backend session, BR-02); read only.
// Steps: the land list card, then the first kvartal's detail card (same LakesCard). Per request: status and the
// lakes / served parcels counted.
// Usage: node scripts/parity/am/am4-lakes-app.mjs [appUrl] [width] [login] > out/am4-app-<mock|real>-<width>[-role].txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const login = process.argv[4] ?? 'sahib@shoomla.az';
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
const reqs = [];
const bad = [];
page.on('response', async (r) => {
  const u = new URL(r.url());
  if (!u.pathname.startsWith('/v1/')) return;
  const method = r.request().method();
  if (u.pathname === '/v1/lakes' || u.pathname === '/v1/irrigation/lakes') {
    const body = await r.json().catch(() => null);
    const rows = Array.isArray(body?.data) ? body.data : (body?.data?.items ?? []);
    const what = rows.map((row) => row.name ?? `${row.lakeId}:${(row.parcelIds ?? []).length}`);
    reqs.push(`${method} ${u.pathname}?${u.search.slice(1)} ${r.status()} ${JSON.stringify(what)}`);
  } else if (r.status() >= 400) bad.push(`${r.status()} ${method} ${u.pathname}`);
});
page.on('console', (m) => {
  if (m.type() === 'error' || /contract|zod/i.test(m.text())) bad.push(m.text().split('\n')[0].slice(0, 200));
});
const flush = (tag) => {
  show(`${tag} requests`, reqs.splice(0));
  if (bad.length) show(`${tag} errors`, bad.splice(0));
};
/** The card: its lines, the grid, and per tile the box and every leaf's look (the prototype script's fields). */
const card = (tag) =>
  page.evaluate((tag) => {
    const head = [...document.querySelectorAll('h2')].find((h) => h.textContent === 'Göllər & Suvarma');
    const box = head?.closest('section, div.rounded-card, [class*="rounded-card"]') ?? head?.parentElement?.parentElement;
    if (!box) return `${tag}: no card`;
    const cs = (e, keys) => {
      const s = getComputedStyle(e);
      return keys.map((k) => s[k]).join(' ');
    };
    const grid = box.querySelector('ul') ?? box.querySelector('.grid');
    const tiles = [...box.querySelectorAll('[data-lake-tile]')];
    return {
      lines: box.innerText.split('\n').map((l) => l.trim()).filter(Boolean),
      grid: grid ? cs(grid, ['gridTemplateColumns', 'gap', 'paddingTop']) : null,
      body: grid?.parentElement ? cs(grid.parentElement, ['paddingTop', 'paddingLeft']) : null,
      tiles: tiles.slice(0, 3).map((t) => {
        const b = t.getBoundingClientRect();
        return {
          box: `${Math.round(b.width)}x${Math.round(b.height)}`,
          st: cs(t, ['border', 'borderRadius', 'padding']),
          kids: [...t.querySelectorAll('*')]
            .filter((e) => e.children.length === 0 || e.dataset.testid)
            .slice(0, 12)
            .map((e) => {
              const r = e.getBoundingClientRect();
              return `${e.tagName}|${e.innerText?.trim().slice(0, 40)}|${cs(e, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderRadius'])} ${Math.round(r.width * 10) / 10}x${Math.round(r.height * 10) / 10}`;
            }),
        };
      }),
      overflow: `${document.documentElement.scrollWidth}/${window.innerWidth}`,
    };
  }, tag);

await step('login', async () => {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(login);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
});
show('width', width);
show('login', login);
flush('start');
await step('nav land', async () => {
  if (width < 1024) await page.getByRole('button', { name: /menyu|menu/i }).first().click();
  await page.getByRole('link', { name: 'Bağlar & Torpaq' }).first().click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
});
await step('list card', async () => show('L list card', await card('list')));
flush('list');
await step('detail', async () => {
  const link = page.locator('a[href^="/orchards/"]:visible').first();
  show('detail link', await link.getAttribute('href'));
  await link.click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  show('L detail card', await card('detail'));
});
flush('detail');
await browser.close();
