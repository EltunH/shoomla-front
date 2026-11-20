// Group BW8e sub-slice BW8e1 (docs/inventory/drafts/bw8e-land-tenure.md E1-1 .. E1-18): the parcel list (one read per
// orchard, no `status`, split by the row's status), the parcel detail, the farm KPI row and the no-route reads that stay
// called (pending), measured on http://localhost:5173 (dev server: npx vite). The Sahib: «Bağlar & Torpaq» on Quba,
// Şamaxı and «Bütün bağlar» (KPI row, group totals, the orchard summaries, the sort finder «Golden»), the detail of an
// owned (f1k1) and a leased (f1k2) kvartal with the rows card, a row card and the timeline, Əkinlər and the new
// planting drawer geometry, the field-work plan drawer's kvartal picker. Then sezon@ (the seeded archive row f5k44 and
// its restore button) and aqronom@ (list and detail, view only). Prints every /v1/parcels* and /v1/farms* request (path
// + query keys), every /v1 answer >= 400, every console error, the texts read, overflow.
// Usage: node scripts/parity/s3-bw/bw8e1-app.mjs [width] > scripts/parity/s3-bw/out/bw8e1-app-<width>.txt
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
/** The KPI row: each card's label and value. */
const kpis = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main .grid')]
      .filter((g) => g.innerText.includes('Ümumi sahə'))
      .flatMap((g) => [...g.children].map((c) => c.innerText.replace(/\s+/g, ' ').trim())),
  );
/** The detail cells (dt → dd). */
const cells = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main dt')].map(
      (dt) => `${dt.textContent} → ${dt.nextElementSibling?.textContent.replace(/\s+/g, ' ')}`,
    ),
  );

/** Logs the land and farm reads (path + query keys), /v1 answers >= 400 and console errors of a page. */
function watch(p) {
  const log = { bad: [], land: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!/^\/v1\/(parcels|farms)(\/|$)/.test(url.pathname)) return;
    const keys = [...new Set(url.searchParams.keys())].join(',');
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) body = ` body=${Object.keys(json).join(',')}`;
    } catch {}
    log.land.push(`${r.method()} ${url.pathname} ?${keys}${url.searchParams.has('status') ? ' STATUS!' : ''}${body}`);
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
  // Each distinct request once, in order.
  show(`${tag} land/farm requests`, [...new Set(log.land)]);
  show(`${tag} bad`, log.bad);
  log.land.length = 0;
  log.bad.length = 0;
};

console.log(`== width ${width} ==`);
page = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 1200);
if (!new URL(page.url()).pathname.startsWith('/orchards')) await go(page, '/orchards');

await step('E1-1 .. E1-5, E1-9, E1-12 Quba list', async () => {
  await pickFarm(page, 'Quba Bağı');
  show('Quba KPI', await kpis(page));
  show('Quba group headers', await visibleText(page, '[role=columnheader][aria-colspan], main h3'));
  show('Quba rows', (await visibleText(page, '[role=row]')).filter((r) => /kvartal/.test(r)).slice(0, 8));
  show('Quba cards', (await visibleText(page, 'main ul a')).slice(0, 6));
  show('overflow Quba', await overflow(page));
});
flush(log, 'Quba');

await step('E1-13 sort finder Golden', async () => {
  await page.getByRole('button', { name: 'Filtr' }).click();
  await wait(page, 900);
  const region = page.getByRole('region', { name: 'Sort tapıcı' });
  await region.getByRole('button', { name: 'Golden' }).click();
  await wait(page, 1200);
  show('finder hits', (await region.innerText()).split('\n').filter(Boolean).slice(0, 10));
  await page.getByRole('button', { name: /Filtr/ }).first().click();
  await wait(page, 500);
});
flush(log, 'finder');

await step('Şamaxı list', async () => {
  await pickFarm(page, 'Şamaxı Bağı');
  show('Şamaxı KPI', await kpis(page));
  show('Şamaxı group headers', await visibleText(page, '[role=columnheader][aria-colspan], main h3'));
});
flush(log, 'Şamaxı');

await step('E1-10, E1-11 «Bütün bağlar»', async () => {
  await pickFarm(page, 'Bütün bağlar');
  show('all KPI', await kpis(page));
  show('all headers', await visibleText(page, '[role=columnheader], main h3'));
  show('overflow all', await overflow(page));
});
flush(log, 'all');

await step('E1-16 kvartal URL under «Bütün bağlar»', async () => {
  await go(page, '/orchards/f2k1');
  show('f2k1 (all) cells', await cells(page));
});
flush(log, 'all detail');

await step('E1-6 .. E1-8, E1-14, E1-15 detail f1k1 (owned) with row 3', async () => {
  await pickFarm(page, 'Quba Bağı');
  await go(page, '/orchards/f1k1?row=3');
  await wait(page, 800);
  show('f1k1 cells', await cells(page));
  show('f1k1 headings', await visibleText(page, 'main h2, main h3'));
  show('overflow f1k1', await overflow(page));
});
flush(log, 'f1k1');

await step('detail f1k2 (leased)', async () => {
  await go(page, '/orchards/f1k2');
  show('f1k2 cells', await cells(page));
});
flush(log, 'f1k2');

await step('E1-3 field-work plan drawer kvartal picker', async () => {
  await go(page, '/field-work');
  show('field-work at', {
    url: new URL(page.url()).pathname,
    dialogs: await page.getByRole('dialog').count(),
    heading: await page.locator('h1').first().innerText(),
    plan: await page.evaluate(() =>
      [...document.querySelectorAll('main button')]
        .filter((b) => b.innerText.includes('Yeni iş qeydi'))
        .map((b) => `${b.disabled ? 'disabled' : 'enabled'} ${b.getAttribute('aria-disabled')} ${b.offsetParent ? 'shown' : 'hidden'} ${b.title}`),
    ),
  });
  await page.locator('main').getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
  await wait(page, 1500);
  // Every select of the drawer whose options name a kvartal (the picker reads the active parcels, E1-3).
  show(
    'field-work kvartal options',
    await page.evaluate(() =>
      [...[...document.querySelectorAll('[role=dialog]')].at(-1).querySelectorAll('select')]
        .map((select) => [...select.options].map((option) => option.textContent))
        .filter((options) => options.some((text) => /kvartal/.test(text))),
    ),
  );
  show(
    'field-work drawer kvartal lines',
    (await page.getByRole('dialog').last().innerText())
      .split(/\n/)
      .filter((line) => /kvartal/i.test(line)),
  );
  await page.getByRole('button', { name: 'Kvartal əlavə et' }).last().click();
  await wait(page, 600);
  show(
    'field-work kvartal picker',
    await page.evaluate(() =>
      [...document.querySelectorAll('select')]
        .map((select) => [...select.options].map((option) => option.textContent))
        .filter((options) => options.some((text) => /kvartal/i.test(text))),
    ),
  );
  show('overflow field-work drawer', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 500);
});
flush(log, 'field-work');
await step('E1-3, E1-6 Əkinlər and the planting drawer geometry', async () => {
  await go(page, '/plantings');
  show('plantings headings', (await visibleText(page, 'main h2, main h3')).slice(0, 6));
  await page.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await wait(page, 1200);
  const d = page.getByRole('dialog').last();
  show('drawer geometry', await d.getByText(/qeydindən — həndəsə/).locator('xpath=following-sibling::*[1]').innerText());
  const parcel = d.getByLabel(/^Kvartal/).first();
  await parcel.click();
  await wait(page, 500);
  show('drawer kvartal options', (await page.getByRole('option').allInnerTexts()).slice(0, 8));
  await page.keyboard.press('Escape');
  show('overflow drawer', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 500);
});
flush(log, 'plantings');

await page.context().close();

for (const [email, farm, detail] of [
  ['sezon@shoomla.az', 'Böyük Bağ', '/orchards/f5k1'],
  ['aqronom@shoomla.az', 'Quba Bağı', '/orchards/f1k2'],
]) {
  page = await openApp(browser, '/orchards', width, 900, email);
  const roleLog = watch(page);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 1200);
  if (!new URL(page.url()).pathname.startsWith('/orchards')) await go(page, '/orchards');
  await step(`${email} list and archive`, async () => {
    await pickFarm(page, farm);
    show(`${email} KPI`, await kpis(page));
    const summary = page.locator('main details summary');
    if (await summary.count()) {
      await summary.first().click();
      await wait(page, 500);
      show(`${email} archive rows`, await visibleText(page, '[data-testid=archived-row]'));
    } else show(`${email} archive rows`, 'no archive section');
    show(`${email} write buttons`, await page.getByRole('button', { name: /Kvartal əlavə et|Parsel əlavə et/ }).count());
    show(`${email} overflow list`, await overflow(page));
  });
  await step(`${email} detail`, async () => {
    await go(page, detail);
    show(`${email} detail cells`, (await cells(page)).slice(0, 8));
  });
  flush(roleLog, email);
  await page.context().close();
}
await browser.close();
