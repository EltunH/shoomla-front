// Group BW8e sub-slice BW8e2 (docs/inventory/drafts/bw8e-land-tenure.md E2-1 .. E2-16): the tenure card, the lease
// schedule and the tenure write on the backend contract, measured on http://localhost:5173 (dev server: npx vite). The
// Sahib: the detail of an owned (f1k1), a leased (f1k2), an ending lease (f1k3), a contract-area lease (f2k1, the amber
// box) and a pai (f2k2); the edit of f1k2's fee, the first edit of the owned f1k1 to a lease with a contract area of
// 2,5 ha, a pai without a fee (f2k2), a create with a lease (step 1 → «Kvartal yarat»); the list's tenure badges. Then
// muhasib@ and aqronom@ (the tenure cell named without a `/parties` read). Prints every /v1/parcels*/tenure,
// /lease-schedule, /v1/parcels POST and /v1/parties request (path + query keys + body keys, the nested tenure keys),
// every /v1 answer >= 400, every console error, the cells read, overflow.
// Usage: node scripts/parity/s3-bw/bw8e2-app.mjs [width] > scripts/parity/s3-bw/out/bw8e2-app-<width>.txt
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
/** The detail cells (dt → dd) and the notices under them. */
const cells = (p) =>
  p.evaluate(() => [
    ...[...document.querySelectorAll('main dt')].map(
      (dt) => `${dt.textContent} → ${dt.nextElementSibling?.textContent.replace(/\s+/g, ' ')}`,
    ),
    ...[...document.querySelectorAll('[data-lease-notice]')].map((e) => `notice → ${e.textContent}`),
  ]);
const tenureCells = async (p) =>
  (await cells(p)).filter((line) => /^(Mülkiyyət|İcarə şərtləri|notice) →/.test(line));

/** Logs the tenure reads / writes, the parcel create, the party reads, /v1 answers >= 400 and console errors. */
function watch(p) {
  const log = { bad: [], seen: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    const isTenure = /^\/v1\/parcels\/[^/]+\/(tenure|lease-schedule)$/.test(url.pathname);
    const isCreate = r.method() === 'POST' && url.pathname === '/v1/parcels';
    const isParties = url.pathname.startsWith('/v1/parties');
    if (!isTenure && !isCreate && !isParties) return;
    const keys = [...new Set(url.searchParams.keys())].join(',');
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) {
        body = ` body=${Object.keys(json).toSorted().join(',')}`;
        if (isCreate && json.tenure) body += ` tenure=${JSON.stringify(json.tenure)}`;
        if (isTenure) body += ` ${JSON.stringify(json)}`;
      }
    } catch {}
    log.seen.push(`${r.method()} ${url.pathname} ?${keys}${body}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 200);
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
  show(`${tag} requests`, [...new Set(log.seen)]);
  show(`${tag} bad`, log.bad);
  log.seen.length = 0;
  log.bad.length = 0;
};

const dialog = () => page.getByRole('dialog').last();
const field = (label) => dialog().getByLabel(label, { exact: false }).first();
/** The wizard's primary after its preview and its 400 ms lock. */
const primary = async (name) => {
  const button = dialog().getByRole('button', { name, exact: true });
  await button.waitFor();
  await wait(page, 700);
  await button.click();
  await wait(page, 900);
};
const openEdit = async (path) => {
  await go(page, path);
  await page.getByRole('button', { name: 'Redaktə' }).first().click();
  await wait(page, 1200);
};
const saveEdit = async () => {
  for (let i = 0; i < 3; i += 1) await primary('Növbəti');
  await primary('Yadda saxla');
  await wait(page, 1500);
};
const errorsOf = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[role=dialog] [role=alert], [role=dialog] [id$=-error], [data-sonner-toast]')].map(
      (e) => e.textContent,
    ),
  );

console.log(`== width ${width} ==`);
page = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 1200);
if (!new URL(page.url()).pathname.startsWith('/orchards')) await go(page, '/orchards');

await step('list tenure badges (Quba)', async () => {
  await pickFarm(page, 'Quba Bağı');
  show(
    'Quba rows',
    (await page.evaluate(() =>
      [...document.querySelectorAll('[role=row]')]
        .filter((e) => e.offsetParent !== null)
        .map((e) => e.innerText.replace(/\s+/g, ' ').trim()),
    )).filter((r) => /kvartal/.test(r)),
  );
});
flush(log, 'list');

for (const [farm, id, tag] of [
  ['Quba Bağı', 'f1k1', 'E2-3 owned'],
  ['Quba Bağı', 'f1k2', 'E2-2, E2-4 lease'],
  ['Quba Bağı', 'f1k3', 'E2-7 ending lease'],
  ['Şamaxı Bağı', 'f2k1', 'E2-4, E2-5 contract area'],
  ['Şamaxı Bağı', 'f2k2', 'E2-6 pai'],
]) {
  await step(`${tag} ${id}`, async () => {
    await pickFarm(page, farm);
    await go(page, `/orchards/${id}`);
    show(`${id} cells`, await tenureCells(page));
    show(`overflow ${id}`, await overflow(page));
  });
  flush(log, id);
}

await step('E2-8 edit f1k2 fee 130', async () => {
  await pickFarm(page, 'Quba Bağı');
  await openEdit('/orchards/f1k2');
  await field('Haqq (₼/ha/il)').fill('130');
  show('overflow wizard step 1', await overflow(page));
  await saveEdit();
  show('f1k2 after', await tenureCells(page));
});
flush(log, 'edit f1k2');

await step('E2-9, E2-11 first edit of owned f1k1 → İcarə, 2,5 ha', async () => {
  await openEdit('/orchards/f1k1');
  await field('Mülkiyyət').selectOption('LEASE');
  await field('Torpaq sahibi').selectOption({ label: 'Quba Bələdiyyəsi' });
  await field('Haqq (₼/ha/il)').fill('100');
  await field('Müqavilə sahəsi (ha)').fill('2,5');
  await saveEdit();
  show('f1k1 after', await tenureCells(page));
});
flush(log, 'edit f1k1');

await step('E2-14 fee 450 001 ₼ refused under the fee', async () => {
  await openEdit('/orchards/f1k2');
  await field('Haqq (₼/ha/il)').fill('450001');
  await saveEdit();
  show('errors', await errorsOf());
  show('overflow wizard error', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 300);
  const close = dialog().getByRole('button', { name: /Bağla|Ləğv et/ }).first();
  if (await close.count()) await close.click();
  await wait(page, 600);
});
flush(log, 'fee too high');

await step('E2-15 pai f2k2 without a fee', async () => {
  await pickFarm(page, 'Şamaxı Bağı');
  await openEdit('/orchards/f2k2');
  await field('Müqavilə sahəsi (ha)').fill('0');
  await saveEdit();
  show('f2k2 after', await tenureCells(page));
});
flush(log, 'edit f2k2');

await step('E2-10 create with İcarə', async () => {
  await pickFarm(page, 'Quba Bağı');
  await go(page, '/orchards');
  await page.getByRole('button', { name: 'Kvartal əlavə et' }).first().click();
  await wait(page, 1000);
  await field('Meyvə').click();
  await page.getByRole('option', { name: 'Alma' }).click();
  await field('Mülkiyyət').selectOption('LEASE');
  await field('Torpaq sahibi').selectOption({ label: 'Quba Bələdiyyəsi' });
  await field('Haqq (₼/ha/il)').fill('100');
  await primary('Növbəti');
  await field('Cərgə sayı').fill('10');
  await field('Uzunluq (m)').fill('100');
  await primary('Növbəti');
  await primary('Növbəti');
  await primary('Kvartal yarat');
  await wait(page, 1500);
  show('created at', new URL(page.url()).pathname);
  show('created cells', await tenureCells(page));
});
flush(log, 'create');

await page.context().close();

for (const email of ['muhasib@shoomla.az', 'aqronom@shoomla.az']) {
  page = await openApp(browser, '/orchards', width, 900, email);
  const roleLog = watch(page);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 1200);
  await step(`${email} f1k2`, async () => {
    await pickFarm(page, 'Quba Bağı');
    await go(page, '/orchards/f1k2');
    show(`${email} cells`, await tenureCells(page));
    show(`${email} edit buttons`, await page.getByRole('button', { name: 'Redaktə' }).count());
    show(`${email} overflow`, await overflow(page));
  });
  flush(roleLog, email);
  await page.context().close();
}
await browser.close();
