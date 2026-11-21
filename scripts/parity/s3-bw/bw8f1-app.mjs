// Group BW8f sub-slice BW8f1 (docs/inventory/drafts/bw8f-plantings.md F1-1 .. F1-17): the plantings list and the
// planting card on the backend contract (`PlantingResponseDTO`, `PlantingDetailResponseDTO`, `PlantingLossResponseDTO`),
// the no-route reads that stay called (parcel summary, KPIs, season history: pending), measured on
// http://localhost:5173 (dev server: npx vite). The Sahib: «Əkmələr» on Quba, Şamaxı and «Bütün bağlar» (KPI row, list
// rows), the f1k1 panel (a card opened, the row map legend, the history loss lines and their buttons), f1k3, then the
// land readers of the same data (the kvartal detail «Sortlar», the row card of row 61 with its loss history). Then
// baxis@ (Viewer: no write control) and menecer@ (Manager: write controls). Prints every /v1/plantings*, /v1/seasons*
// and /v1/loss-reasons request (path + query keys), every /v1 answer >= 400, every console error, the texts read,
// overflow.
// Usage: node scripts/parity/s3-bw/bw8f1-app.mjs [width] > scripts/parity/s3-bw/out/bw8f1-app-<width>.txt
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
  p.evaluate(() => ({
    page: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }));
/** Client-side navigation (a reload would reseed the mock database). */
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1500);
};
const pickFarm = async (p, name) => {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 1500);
};
const visibleText = (p, selector) =>
  p.evaluate(
    (sel) =>
      [...document.querySelectorAll(sel)]
        .filter((e) => e.offsetParent !== null)
        .map((e) => e.innerText.replace(/\s+/g, ' ').trim()),
    selector,
  );
const kpis = (p) => visibleText(p, 'main [role=group]');
const panelText = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main section[aria-label]')]
      .filter((s) => s.offsetParent !== null && s.querySelector('h2'))
      .map((s) => s.innerText.split('\n').filter(Boolean)),
  );

/** Logs the plantings reads (path + query keys), /v1 answers >= 400 and console errors of a page. */
function watch(p) {
  const log = { bad: [], reads: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!/^\/v1\/(plantings|seasons|loss-reasons)(\/|$)/.test(url.pathname)) return;
    const keys = [...new Set(url.searchParams.keys())].join(',');
    const farm = url.searchParams.get('farmId');
    log.reads.push(`${r.method()} ${url.pathname} ?${keys}${farm ? ` farmId=${farm}` : ''}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 160);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${url.replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
  });
  p.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  return log;
}
const flush = (log, tag) => {
  show(`${tag} requests`, [...new Set(log.reads)]);
  show(`${tag} bad`, log.bad);
  log.reads.length = 0;
  log.bad.length = 0;
};

console.log(`== width ${width} ==`);
page = await openApp(browser, '/plantings', width, 900, 'sahib@shoomla.az');
let log = watch(page);
await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 1200);
if (!new URL(page.url()).pathname.startsWith('/plantings')) await go(page, '/plantings');

await step('F1-1, F1-11, F1-13 Quba list', async () => {
  await pickFarm(page, 'Quba Bağı');
  show('Quba KPI', await kpis(page));
  show('Quba rows', (await visibleText(page, 'main li')).filter((r) => /kvartal/.test(r)).slice(0, 6));
  show('overflow Quba', await overflow(page));
});
flush(log, 'Quba');

await step('F1-4 .. F1-10 f1k1 panel', async () => {
  await go(page, '/plantings?parcel=f1k1');
  await wait(page, 800);
  await page.getByRole('region', { name: 'Alma · 1-ci kvartal' }).getByRole('button', { name: /^Fuji/ }).click();
  await wait(page, 600);
  show('f1k1 varieties tab', await panelText(page));
  await page.getByRole('button', { name: 'Cərgə xəritəsi' }).click();
  await wait(page, 600);
  show('f1k1 row map', await panelText(page));
  await page.getByRole('button', { name: 'Tarixçə' }).click();
  await wait(page, 1500);
  show('f1k1 history', await panelText(page));
  show(
    'f1k1 history buttons',
    await page.evaluate(() =>
      [...document.querySelectorAll('main section[aria-label] li button')].map(
        (b) => b.getAttribute('aria-label') ?? b.innerText.trim(),
      ),
    ),
  );
  show('overflow f1k1', await overflow(page));
});
flush(log, 'f1k1');

await step('f1k3 panel', async () => {
  await go(page, '/plantings?parcel=f1k3');
  await wait(page, 800);
  show('f1k3 panel', await panelText(page));
});
flush(log, 'f1k3');

// F1-9, F1-10: a move written through the app (F3's dialog, unchanged here), then its badge and its history line.
await step('F1-9, F1-10 f1k3 Fuji: move 20 trees of row 30 to 2-ci kvartal row 1', async () => {
  const panel = page.getByRole('region', { name: 'Alma · 3-cü kvartal' });
  await panel.getByRole('button', { name: /^Fuji/ }).click();
  await panel.getByRole('button', { name: 'İtki / köçür' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByText('Başqa yerə köçürmə').click();
  await dialog.getByLabel(/Köçən ağac sayı/).fill('20');
  await dialog.getByLabel(/Köhnə yerdə cərgə/).fill('30');
  await dialog.getByLabel(/Hara/).selectOption({ label: 'Alma · 2-ci kvartal' });
  await dialog.getByLabel(/Yeni yerdə cərgə/).fill('1');
  await dialog.getByRole('button', { name: 'Köçürməni qeyd et' }).click();
  await wait(page, 1500);
  show('f1k3 after move (varieties)', await panelText(page));
  await page.getByRole('button', { name: 'Tarixçə' }).click();
  await wait(page, 1500);
  show('f1k3 after move (history)', await panelText(page));
  show(
    'f1k3 history buttons',
    await page.evaluate(() =>
      [...document.querySelectorAll('main section[aria-label] li button')]
        .map((b) => b.getAttribute('aria-label') ?? b.innerText.trim())
        .filter((text) => !/kvartal$/.test(text)),
    ),
  );
});
flush(log, 'move');

await step('Şamaxı list', async () => {
  await go(page, '/plantings');
  await pickFarm(page, 'Şamaxı Bağı');
  show('Şamaxı KPI', await kpis(page));
  show('Şamaxı rows', (await visibleText(page, 'main li')).filter((r) => /parsel/.test(r)).slice(0, 6));
});
flush(log, 'Şamaxı');

await step('F1-16 «Bütün bağlar»', async () => {
  await pickFarm(page, 'Bütün bağlar');
  show('all KPI', await kpis(page));
  show('all headings', await visibleText(page, 'main h3'));
  show('overflow all', await overflow(page));
});
flush(log, 'all');

await step('land readers: f1k1 «Sortlar» and the row card of row 61', async () => {
  await pickFarm(page, 'Quba Bağı');
  await go(page, '/orchards/f1k1');
  await wait(page, 1000);
  show(
    'f1k1 Sortlar',
    await page.evaluate(() =>
      [...document.querySelectorAll('main dt')]
        .filter((dt) => dt.textContent === 'Sortlar')
        .map((dt) => dt.nextElementSibling?.textContent),
    ),
  );
  await go(page, '/orchards/f1k1?row=61');
  await wait(page, 1200);
  show(
    'row 61 loss lines',
    (await page.locator('body').innerText())
      .split('\n')
      .filter((line) => /İTKİ|Quruma|köçür/i.test(line))
      .slice(0, 8),
  );
});
flush(log, 'land');
await page.close();

for (const [email, tag] of [
  ['baxis@shoomla.az', 'F1-17 Viewer'],
  ['menecer@shoomla.az', 'F1-17 Manager'],
]) {
  page = await openApp(browser, '/plantings?parcel=f1k1', width, 900, email);
  log = watch(page);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 1200);
  await step(tag, async () => {
    if (!new URL(page.url()).search.includes('parcel=f1k1')) await go(page, '/plantings?parcel=f1k1');
    await page.getByRole('region', { name: 'Alma · 1-ci kvartal' }).getByRole('button', { name: /^Golden/ }).click();
    await wait(page, 600);
    show(
      `${tag} card buttons`,
      await page.evaluate(() =>
        [...document.querySelectorAll('main section[aria-label] li button')]
          .map((b) => b.innerText.trim())
          .filter(Boolean),
      ),
    );
  });
  flush(log, tag);
  await page.close();
}

await browser.close();
