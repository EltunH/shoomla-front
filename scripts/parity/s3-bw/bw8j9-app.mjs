// Group BW8j sub-slice BW8j9 (docs/inventory/drafts/bw8j-finance-exports.md J9-1 .. J9-15): the export drawer on the
// backend contract. The kvartal list is the backend's CSV `GET /v1/parcels/export?farmId` (`text/csv`, the name in
// `Content-Disposition`); every other type stays on the pending `GET /v1/exports?type=` (BR-09), every row count on the
// pending `GET /v1/exports/preview`. Measured on http://localhost:5173 (dev server: npx vite). Per role (Sahib, Baxış,
// Mühasib, Menecer, Aqronom, Operator) every export button of every module: Maliyyə header, the Ziyan «CSV», Sahə işləri
// journal and tabel, Bağlar & Torpaq (kvartal list), Anbar, Reyestr parties. A button the role does not get is listed as
// «none» (owner Q131 b); a drawer prints its type list, its hint, the file name and the first line (BOM shown as
// «BOM+»). Then the Sahib's kvartal file under «Bütün bağlar». After every module: the export reads (path, query keys),
// the /v1 answers >= 400, the console errors and overflow. The app has no lease register screen (n-a).
// Usage: node scripts/parity/s3-bw/bw8j9-app.mjs [width] > scripts/parity/s3-bw/out/bw8j9-app-<width>.txt
import { readFile } from 'node:fs/promises';
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const overflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 2200);
};
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

/** openapi query keys of the backend export routes; the pending routes take `type` and the screen's filters. */
const READ_KEYS = [[/^\/v1\/parcels\/export$/, ['farmId']]];
const WATCHED = /^\/v1\/(parcels\/export|exports|attendance-days\/export|tenure\/lease-register\/export|parties\/export)/;
function watch(p) {
  const log = { bad: [], reads: [], undeclared: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    const path = url.pathname;
    if (!WATCHED.test(path)) return;
    const keys = [...url.searchParams.keys()].toSorted();
    log.reads.push(`${path}?${keys.map((key) => `${key}=${url.searchParams.get(key)}`).join('&')}`);
    const declared = READ_KEYS.find(([re]) => re.test(path))?.[1];
    if (declared) for (const key of keys) if (!declared.includes(key)) log.undeclared.push(`${key} on ${path}`);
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

/** Clicks and reads the saved file: its name and first line («BOM+» when it starts with a BOM). */
async function save(p, click) {
  const [download] = await Promise.all([p.waitForEvent('download', { timeout: 10_000 }), click()]);
  const bytes = await readFile(await download.path());
  const text = bytes.toString('utf8');
  const bom = text.startsWith('﻿');
  const first = (bom ? text.slice(1) : text).split('\r\n')[0];
  return { name: download.suggestedFilename(), first: `${bom ? 'BOM+' : ''}${first.slice(0, 160)}`, crlf: text.includes('\r\n') };
}

/** The drawer: its types, hint, then «İxrac et» and the file. */
async function drawer(p, opener) {
  await opener.click();
  const dialog = p.getByRole('dialog', { name: 'Hesabat ixracı' });
  await dialog.waitFor({ timeout: 5000 });
  const types = await dialog.locator('select option').evaluateAll((options) => options.map((o) => o.value));
  const selected = await dialog.locator('select').inputValue();
  await wait(p, 1200);
  const hints = dialog.getByText(/sətir\.|qurulmayıb/);
  const hint = (await hints.count()) ? clean(await hints.first().innerText()) : 'no hint';
  const button = dialog.getByRole('button', { name: 'İxrac et' });
  if (await button.isDisabled()) {
    show('drawer', { types, selected, hint, file: 'button disabled' });
    await dialog.getByRole('button', { name: 'Ləğv et' }).click();
    return;
  }
  const file = await save(p, () => button.click());
  await wait(p, 800);
  show('drawer', { types, selected, hint, file, open: await dialog.isVisible() });
}

const MODULES = [
  ['Maliyyə', '/finance', async (p) => p.getByRole('button', { name: 'İxrac', exact: true })],
  [
    'Ziyan CSV',
    '/finance?tab=write-offs',
    async (p) => p.getByTitle('Ziyan jurnalını CSV kimi yüklə — filtrə tabedir'),
  ],
  ['Sahə işləri jurnal', '/field-work', async (p) => p.getByRole('button', { name: 'İxrac', exact: true })],
  [
    'Sahə işləri tabel',
    '/field-work',
    async (p) => {
      const tab = p.getByRole('button', { name: /Davamiyyət/ }).first();
      if (await tab.count()) await tab.click();
      await wait(p, 1200);
      return p.getByRole('button', { name: 'İxrac', exact: true });
    },
  ],
  ['Bağlar & Torpaq', '/orchards', async (p) => p.getByRole('button', { name: 'İxrac', exact: true })],
  ['Anbar', '/materials', async (p) => p.getByRole('button', { name: 'İxrac', exact: true })],
  ['Reyestr müştərilər', '/registry/customers', async (p) => p.getByRole('button', { name: 'İxrac', exact: true })],
];

for (const email of [
  'sahib@shoomla.az',
  'baxis@shoomla.az',
  'muhasib@shoomla.az',
  'menecer@shoomla.az',
  'aqronom@shoomla.az',
  'operator@shoomla.az',
]) {
  console.log(`==== ${email} @ ${width}`);
  const page = await openApp(browser, '/', width, 900, email);
  const log = watch(page);
  for (const [name, path, find] of MODULES) {
    console.log(`-- ${name}`);
    try {
      await go(page, path);
      const at = new URL(page.url()).pathname;
      // A module the role does not read sends it elsewhere: no button of that module (owner Q131 b).
      if (at !== new URL(path, 'http://x').pathname) {
        show('button', { at, button: 'none (module not read)' });
        throw new Error('skip');
      }
      const opener = await find(page);
      const count = await opener.count();
      if (!count || !(await opener.first().isVisible())) {
        show('button', { at, button: 'none' });
      } else if (name.startsWith('Reyestr')) {
        // The parties file is saved at once (no drawer, AN-199, pending BR-09).
        show('direct', await save(page, () => opener.first().click()));
      } else {
        await drawer(page, opener.first());
      }
    } catch (e) {
      if (String(e) !== 'Error: skip') show(`${name} FAILED`, String(e).split('\n')[0]);
      await page.keyboard.press('Escape').catch(() => {});
      await page
        .getByRole('button', { name: 'Ləğv et' })
        .click({ timeout: 1000 })
        .catch(() => {});
    }
    show('reads', [...new Set(log.reads)]);
    show('undeclared', [...new Set(log.undeclared)]);
    show('bad', log.bad);
    show('overflow', await overflow(page));
    for (const key of ['reads', 'undeclared', 'bad']) log[key].length = 0;
  }
  if (email === 'sahib@shoomla.az') {
    console.log('-- Bütün bağlar kvartal');
    try {
      await go(page, '/orchards');
      await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
      await page.getByText('Bütün bağlar', { exact: true }).last().click();
      await wait(page, 3000);
      await drawer(page, page.getByRole('button', { name: 'İxrac', exact: true }));
    } catch (e) {
      show('Bütün bağlar FAILED', String(e).split('\n')[0]);
    }
    show('reads', [...new Set(log.reads)]);
    show('undeclared', [...new Set(log.undeclared)]);
    show('bad', log.bad);
    show('overflow', await overflow(page));
  }
  await page.context().close();
}
await browser.close();
