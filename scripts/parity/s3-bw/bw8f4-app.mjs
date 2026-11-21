// Group BW8f sub-slice BW8f4 (docs/inventory/drafts/bw8f-plantings.md F4-1 .. F4-19): seasons, the «yığım bitdi» marks,
// the harvest windows, the bearing year and close / reopen on the backend contract (`SeasonResponseDTO` with
// `harvestDone[]`, `GET /seasons/{id}/parcels`, `PATCH /seasons/{id}/parcels/{parcelId}`, `POST …/harvest-done` /
// `…/harvest-reopen`, `CloseSeasonRequestDTO`, `ReopenSeasonRequestDTO`) and the reads that stay called (pending: status,
// close-checks, harvest-window), measured on http://localhost:5173 (dev server: npx vite). The Sahib on Quba Bağı: the
// strip and the «Sezonlar» panel, the Fuji sort modal (mark, take back, window date), the bearing year of 1-ci kvartal
// (2028, then «Avtomatik»), close of «Quba Bağı · Alma» with a reason, reopen of the closed one; then the readers of the
// same data (the Maya tab, the field-work journal) and the Manager's read-only panel. Prints every season write and read
// (method, path, query keys, body keys), every /v1 answer >= 400, every console error, the texts read, overflow.
// Usage: node scripts/parity/s3-bw/bw8f4-app.mjs [width] > scripts/parity/s3-bw/out/bw8f4-app-<width>.txt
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
const lines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]')].map((t) =>
      t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );

/** Logs the season reads and writes, /v1 answers >= 400 and console errors of a page. */
function watch(p) {
  const log = { bad: [], calls: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!/^\/v1\/(seasons|farms\/[^/]+\/varieties\/[^/]+\/harvest-window|parcels\/[^/]+\/maturity|finance\/maya$)/.test(url.pathname))
      return;
    const method = r.method();
    const keys = [...new Set(url.searchParams.keys())].join(',');
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) body = ` body {${Object.keys(json).toSorted().join(',')}}`;
    } catch {}
    log.calls.push(`${method} ${url.pathname} ?${keys}${body}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 220);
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
  show(`${tag} calls`, [...new Set(log.calls)]);
  show(`${tag} bad`, log.bad);
  log.calls.length = 0;
  log.bad.length = 0;
};

const dialog = () => page.getByRole('dialog');
const seasons = () => page.getByRole('region', { name: 'Sezonlar' });
const openPanel = async () => {
  await go(page, '/plantings');
  const manage = page.getByRole('button', { name: 'İdarə et ›' });
  await manage.waitFor();
  if (!(await seasons().isVisible())) await manage.click();
  await seasons().waitFor();
  await wait(page, 1200);
};
// The page, not the region: an open modal hides the region from the role tree.
const sortRows = () =>
  page
    .locator('[data-season-sort-row]')
    .allInnerTexts()
    .then((all) => all.map((text) => text.replace(/\s+/g, ' ').trim()));
const openSort = async (variety) => {
  await seasons().locator('[data-season-sort-row]', { hasText: variety }).first().click();
  await dialog().waitFor();
  await wait(page, 500);
};
const parcelRow = (label) => seasons().getByText(`Alma · ${label}`, { exact: true }).locator('..');

console.log(`== width ${width} ==`);
page = await openApp(browser, '/plantings', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 1200);
if (!new URL(page.url()).pathname.startsWith('/plantings')) await go(page, '/plantings');
await pickFarm(page, 'Quba Bağı');

await step('F4-1 / F4-4 / F4-9 strip and panel', async () => {
  show('strip', await page.locator('p', { hasText: /→ açıq/ }).allInnerTexts());
  await openPanel();
  show('blocks', await seasons().getByRole('button', { name: /^[▾▸]?\s*Quba Bağı · / }).allInnerTexts());
  show('sort rows', await sortRows());
  show('overflow panel', await overflow(page));
});
flush(log, 'F4-1');

await step('F4-5 / F4-6 Fuji «Yığım bitdi», then «Geri al»', async () => {
  await openSort('Fuji');
  show('F4-5 dialog', lines(await dialog().innerText()));
  show('overflow dialog', await overflow(page));
  await dialog().getByRole('button', { name: 'Yığım bitdi', exact: true }).click();
  await wait(page, 1500);
  show('F4-5 toasts', await toasts(page));
  show('F4-5 Fuji row', (await sortRows()).filter((row) => row.startsWith('Fuji')));
  await dialog().getByRole('button', { name: 'Geri al', exact: true }).click();
  await wait(page, 1500);
  show('F4-6 Fuji row', (await sortRows()).filter((row) => row.startsWith('Fuji')));
});
flush(log, 'F4-5');

await step('F4-8 Fuji window start 01.09', async () => {
  await dialog().getByLabel('Yığım pəncərəsi — başlanğıc').fill('2026-09-01');
  await wait(page, 1500);
  show('F4-8 toasts', await toasts(page));
  show('F4-8 Fuji row', (await sortRows()).filter((row) => row.startsWith('Fuji')));
  await dialog().getByRole('button', { name: 'Bağla', exact: true }).click();
  await wait(page, 500);
});
flush(log, 'F4-8');

await step('F4-10 / F4-11 bearing year of 1-ci kvartal: 2028, then «Avtomatik»', async () => {
  await seasons().getByRole('button', { name: /Kvartal: 3/ }).first().click();
  await wait(page, 600);
  for (const label of ['1-ci kvartal', '2-ci kvartal', '3-cü kvartal'])
    show(`F4-10 ${label}`, lines(await parcelRow(label).innerText()));
  const input = parcelRow('1-ci kvartal').getByRole('spinbutton');
  await input.fill('2028');
  await input.blur();
  await wait(page, 1500);
  show('F4-11 toasts', await toasts(page));
  show('F4-11 row', lines(await parcelRow('1-ci kvartal').innerText()));
  await parcelRow('1-ci kvartal').getByRole('button', { name: 'Avtomatik', exact: true }).click();
  await wait(page, 1500);
  show('F4-11 row after reset', lines(await parcelRow('1-ci kvartal').innerText()));
  show('overflow parcels', await overflow(page));
});
flush(log, 'F4-11');

await step('F4-13 «Sezonu bağla» Quba Bağı · Alma with a reason', async () => {
  await seasons().getByRole('button', { name: 'Sezonu bağla', exact: true }).first().click();
  await dialog().waitFor();
  await wait(page, 1500);
  show('F4-13 checks', await dialog().getByRole('listitem').allInnerTexts());
  show('overflow close', await overflow(page));
  await dialog().getByPlaceholder('Niyə indi bağlanır?').fill('Yığım bitdi, sezonu bağlayırıq');
  const submit = dialog().getByRole('button', { name: 'Sezonu bağla', exact: true });
  for (let i = 0; i < 20 && (await submit.isDisabled()); i += 1) await wait(page, 300);
  await submit.click();
  await wait(page, 2000);
  show('F4-13 toasts', await toasts(page));
});
flush(log, 'F4-13');

await step('F4-17 «Yenidən aç» the closed season', async () => {
  await seasons().getByRole('button', { name: /^▸ Arxiv: 2 bağlı sezon/ }).first().click();
  await wait(page, 600);
  show('archive lines', await seasons().getByText(/^bağladı:/).allInnerTexts());
  await seasons().getByRole('button', { name: 'Yenidən aç', exact: true }).first().click();
  await dialog().waitFor();
  await dialog().getByRole('textbox').fill('səhv bağlanıb');
  await dialog().getByRole('button', { name: 'Yenidən aç', exact: true }).click();
  await wait(page, 2000);
  show('F4-17 toasts', await toasts(page));
  show('blocks after', await seasons().getByRole('button', { name: /^[▾▸]?\s*Quba Bağı · / }).allInnerTexts());
});
flush(log, 'F4-17');

await step('readers: the Maya tab and the field-work journal', async () => {
  await go(page, '/finance?tab=cost-price');
  await wait(page, 1500);
  show('maya headings', await page.getByRole('heading').allInnerTexts());
  show('overflow maya', await overflow(page));
  await go(page, '/field-work');
  await wait(page, 1500);
  show('field-work headings', await page.getByRole('heading').allInnerTexts());
});
flush(log, 'readers');
await page.close();

await step('F4-18 the Manager: read-only panel', async () => {
  page = await openApp(browser, '/plantings', width, 900, 'menecer@shoomla.az');
  const manager = watch(page);
  await wait(page, 1200);
  if (!new URL(page.url()).pathname.startsWith('/plantings')) await go(page, '/plantings');
  await pickFarm(page, 'Quba Bağı');
  await openPanel();
  show('F4-18 close buttons', await seasons().getByRole('button', { name: 'Sezonu bağla', exact: true }).count());
  await openSort('Fuji');
  show('F4-18 mark buttons', await dialog().getByRole('button', { name: 'Yığım bitdi', exact: true }).count());
  show('F4-18 window disabled', await dialog().getByLabel('Yığım pəncərəsi — başlanğıc').isDisabled());
  flush(manager, 'F4-18');
  await page.close();
});

await browser.close();
