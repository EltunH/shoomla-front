// Group BW8f sub-slice BW8f2 (docs/inventory/drafts/bw8f-plantings.md F2-1 .. F2-18): the planting create, edit and
// delete on the backend contract (`CreatePlantingRequestDTO`, `UpdatePlantingRequestDTO`, `DELETE` 200 with the row), the
// preview and the delete check that stay called (pending), measured on http://localhost:5173 (dev server: npx vite).
// The Sahib: a whole-row create on Şamaxı «Alma bağı · 2-ci parsel» (f2k4), a block create with a count and a lifespan,
// a section over Fuji's whole rows on f1k1 (the refused split, 409 carveRefused), the f1k2 Gala edit with the lifespan
// cleared, the f1k1 Fuji edit that would leave its loss rows (422 3.5.5-loss-rows), the delete of Şamaxı Bayanşirə
// (seasons note, DELETE ?farmId), then the land readers of the same data (f2k4 «Sortlar», the Şamaxı list). Prints
// every planting write (method, path, query keys, body keys, the ranges), the preview / delete-check reads, every /v1
// answer >= 400 (the intended refusals among them), every console error, the texts read, overflow.
// Usage: node scripts/parity/s3-bw/bw8f2-app.mjs [width] > scripts/parity/s3-bw/out/bw8f2-app-<width>.txt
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
const panelText = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main section[aria-label]')]
      .filter((s) => s.offsetParent !== null && s.querySelector('h2'))
      .map((s) => s.innerText.split('\n').filter(Boolean)),
  );
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]')].map((t) => t.innerText.replace(/\s+/g, ' ').trim()),
  );
const alerts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[role=dialog] [role=alert]')].map((t) => t.innerText.replace(/\s+/g, ' ').trim()),
  );

/** Logs the planting writes, the preview / delete-check reads, /v1 answers >= 400 and console errors of a page. */
function watch(p) {
  const log = { bad: [], calls: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!/^\/v1\/plantings(\/|$)/.test(url.pathname)) return;
    const method = r.method();
    const keys = [...new Set(url.searchParams.keys())].join(',');
    if (method === 'GET' && !/delete-check$/.test(url.pathname)) return;
    if (/\/preview$/.test(url.pathname)) {
      log.calls.push(`POST ${url.pathname}`);
      return;
    }
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) {
        body = ` body {${Object.keys(json).toSorted().join(',')}}`;
        if (json.rowRanges) body += ` rowRanges ${JSON.stringify(json.rowRanges)}`;
        for (const key of ['sectionIndex', 'lifespanYears', 'mode']) {
          if (key in json) body += ` ${key}=${JSON.stringify(json[key])}`;
        }
      }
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

const drawer = () => page.getByRole('dialog');
const fillRange = async (from, to, perRow = '') => {
  await drawer().getByLabel('başlanğıc').first().fill(from);
  await drawer().getByLabel('son', { exact: true }).first().fill(to);
  await drawer().getByLabel('ağac/cərgə').first().fill(perRow);
};
const pickOption = async (label, option) => {
  await drawer().getByLabel(label, { exact: true }).click();
  await drawer().getByRole('option', { name: option, exact: true }).click();
};
const saveDrawer = async (name) => {
  const button = drawer().getByRole('button', { name, exact: true });
  await button.waitFor();
  for (let i = 0; i < 20 && (await button.isDisabled()); i += 1) await wait(page, 300);
  await button.click();
  await wait(page, 1500);
};
const openHeaderDrawer = async () => {
  await page.getByRole('button', { name: 'Yeni əkmə', exact: true }).first().click();
  await wait(page, 1200);
};

console.log(`== width ${width} ==`);
page = await openApp(browser, '/plantings', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 1200);
if (!new URL(page.url()).pathname.startsWith('/plantings')) await go(page, '/plantings');
await pickFarm(page, 'Quba Bağı');

await step('F2-1 whole-row create, Şamaxı f2k4 rows 1-10', async () => {
  await openHeaderDrawer();
  await drawer().getByLabel('Bağ', { exact: true }).selectOption({ label: 'Şamaxı Bağı' });
  await wait(page, 1200);
  await pickOption('Parsel', 'Alma bağı · 2-ci parsel');
  await fillRange('1', '10');
  await wait(page, 1200);
  show('F2-1 calc', await drawer().getByRole('region', { name: /Canlı hesablama/ }).innerText().then((t) => t.split('\n')));
  show('overflow drawer', await overflow(page));
  await saveDrawer('Əkməni yarat');
  show('F2-1 toasts', await toasts(page));
});
flush(log, 'F2-1');

await step('F2-2 block 1 with 30 a row and lifespan 20, f2k4 rows 11-12', async () => {
  await openHeaderDrawer();
  if ((await drawer().getByLabel('Bağ', { exact: true }).inputValue()) !== 'f2') {
    await drawer().getByLabel('Bağ', { exact: true }).selectOption({ label: 'Şamaxı Bağı' });
    await wait(page, 1200);
    await pickOption('Parsel', 'Alma bağı · 2-ci parsel');
  }
  await drawer().getByLabel('Hara əkilib').selectOption('1');
  await fillRange('11', '12', '30');
  await drawer().getByLabel(/Məhsuldar ömür/).fill('20');
  await wait(page, 1200);
  await saveDrawer('Əkməni yarat');
  show('F2-2 toasts', await toasts(page));
});
flush(log, 'F2-2');

await step('F2-9 f1k1 seksiya 2 Rozblov rows 60-62 over Fuji (loss there): refused split', async () => {
  await go(page, '/plantings');
  await pickFarm(page, 'Quba Bağı');
  await openHeaderDrawer();
  if ((await drawer().getByLabel('Bağ', { exact: true }).inputValue()) !== 'f1') {
    await drawer().getByLabel('Bağ', { exact: true }).selectOption({ label: 'Quba Bağı' });
    await wait(page, 1200);
  }
  await pickOption('Kvartal', 'Alma bağı · 1-ci kvartal');
  await drawer().getByLabel('Hara əkilib').selectOption('2');
  await pickOption('Sort', 'Rozblov');
  await fillRange('60', '62');
  await wait(page, 1500);
  show('F2-9 banners', await drawer().locator('[role=note], [role=status]').allInnerTexts().catch(() => []));
  await saveDrawer('Əkməni yarat');
  show('F2-9 drawer alerts', await alerts(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});
flush(log, 'F2-9');

await step('F2-14 f1k2 Gala edit, lifespan cleared', async () => {
  await go(page, '/plantings?parcel=f1k2');
  const panel = page.getByRole('region', { name: 'Alma · 2-ci kvartal' });
  await panel.getByRole('button', { name: /^Gala/ }).click();
  await panel.getByRole('button', { name: 'Redaktə', exact: true }).click();
  await wait(page, 1200);
  await drawer().getByLabel(/Məhsuldar ömür/).fill('');
  await wait(page, 1200);
  await saveDrawer('Yadda saxla');
  show('F2-14 toasts', await toasts(page));
  show('F2-14 panel', await panelText(page));
});
flush(log, 'F2-14');

await step('F2-15 f1k1 Fuji edit to rows 63-75 (its loss stands on 60-62)', async () => {
  await go(page, '/plantings?parcel=f1k1');
  const panel = page.getByRole('region', { name: 'Alma · 1-ci kvartal' });
  await panel.getByRole('button', { name: /^Fuji/ }).click();
  await panel.getByRole('button', { name: 'Redaktə', exact: true }).click();
  await wait(page, 1200);
  await fillRange('63', '75');
  await wait(page, 1200);
  await saveDrawer('Yadda saxla');
  show('F2-15 toasts', await toasts(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});
flush(log, 'F2-15');

await step('F2-16, F2-18 Şamaxı Bayanşirə delete', async () => {
  await go(page, '/plantings?parcel=f2k2');
  await pickFarm(page, 'Şamaxı Bağı');
  await go(page, '/plantings?parcel=f2k2');
  const panel = page.getByRole('region', { name: 'Üzüm · 2-ci parsel' });
  await panel.getByRole('button', { name: /^Bayanşirə/ }).first().click();
  await panel.getByRole('button', { name: 'Sil', exact: true }).click();
  await wait(page, 1200);
  show('F2-16 dialog', (await page.getByRole('dialog').innerText()).split('\n').filter(Boolean));
  show('overflow dialog', await overflow(page));
  await page.getByRole('dialog').getByRole('button', { name: 'Sil', exact: true }).click();
  await wait(page, 1500);
  show('F2-18 toasts', await toasts(page));
  show('F2-18 panel', await panelText(page));
});
flush(log, 'F2-18');

await step('land readers: f2k4 «Sortlar», the Şamaxı list', async () => {
  await go(page, '/orchards/f2k4');
  await wait(page, 1000);
  show(
    'f2k4 Sortlar',
    await page.evaluate(() =>
      [...document.querySelectorAll('main dt')]
        .filter((dt) => dt.textContent === 'Sortlar')
        .map((dt) => dt.nextElementSibling?.textContent),
    ),
  );
  await go(page, '/plantings');
  await wait(page, 800);
  show(
    'Şamaxı rows',
    await page.evaluate(() =>
      [...document.querySelectorAll('main li')]
        .filter((e) => e.offsetParent !== null)
        .map((e) => e.innerText.replace(/\s+/g, ' ').trim())
        .filter((r) => /parsel/.test(r))
        .slice(0, 6),
    ),
  );
  show('overflow list', await overflow(page));
});
flush(log, 'land');

await page.close();
await browser.close();
