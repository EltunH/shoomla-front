// Gate FX5 round 1, checker B: FX5d (docs/inventory/drafts/fx5d-owner-defaults.md) live on the app
// (http://localhost:5173, MSW mock). The prototype side is P:1179 / P:2153 / P:2123 (source) and the inventory's own
// prototype run `scripts/parity/fx5/out/fx5-proto.txt`; the «Bütün bağlar» files are the app's own exports.
// Usage: timeout 280 node scripts/parity/gates/fx5/B-d.mjs [width] [step regex] > <scratch>/B-d-<width>.txt
import { readFile } from 'node:fs/promises';
import { dialog, go, open, overflow, pickFarm, show, toastAfter, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP, clearLog, logOf, setStubs } from '../ff/wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const browser = await launch();
const step = async (tag, fn) => {
  if (only && !only.test(tag)) return;
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const page = async (email, path, farm, lang) => {
  const { page: p, log } = await open(browser, { email, width, init: WRAP });
  await setStubs(p, []);
  if (farm && lang) await pickFarm(p, farm);
  if (lang) {
    await p.evaluate((l) => localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: l }, version: 1 })), lang);
    await p.reload();
    await p.waitForLoadState('networkidle');
    await wait(p, 800);
  }
  if (farm && !lang) await pickFarm(p, farm);
  await go(p, path);
  await wait(p, 900);
  return { p, log };
};
const preview = async (p) => {
  const d = dialog(p);
  await wait(p, 1500);
  const counts = await d.locator('span.tnum').first().innerText().catch(() => null);
  const rows = await d
    .locator('ul[aria-label="Önizləmə"] > li')
    .evaluateAll((list) => list.map((li) => [...li.children].map((c) => c.textContent.trim()).join(' ')));
  const save = d.getByRole('button', { name: /^Yaz — / });
  return { counts, rows, save: `${await save.innerText().catch(() => '?')} disabled=${await save.isDisabled().catch(() => '?')}` };
};
const openImport = async (p, text) => {
  await p.getByRole('button', { name: 'İmport' }).click();
  await wait(p, 500);
  await dialog(p).getByRole('textbox').fill(text);
  return preview(p);
};
const exportText = async (p) => {
  const [download] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'İxrac' }).click()]);
  return (await readFile(await download.path(), 'utf8')).replace(/^﻿/, '');
};
const print = (tag, r) => {
  show(`${tag} counts`, r.counts);
  show(`${tag} save`, r.save);
  show(`${tag} rows (${r.rows.length})`, r.rows.slice(0, 8));
  show(`${tag} «başqa bağ» rows`, r.rows.filter((row) => row.includes('başqa bağ')).length);
};
const marginCards = (p) =>
  p.locator('div.rounded-\\[10px\\].border-hairline').evaluateAll((list) =>
    list.map((card) => {
      const spans = [...card.querySelectorAll('p:last-child span')];
      const value = spans[1];
      return `${card.querySelector('span')?.textContent} ${spans[0]?.textContent}=${value?.textContent} ${value ? getComputedStyle(value).color : ''} w=${value ? Math.round(value.getBoundingClientRect().right) : ''}`;
    }),
  );

try {
  await step('M1 FX5d-1 Şamaxı f2k2 Tarixçə, Menecer and Viewer', async () => {
    for (const email of ['menecer@shoomla.az', 'baxis@shoomla.az']) {
      const { p, log } = await page(email, '/plantings?parcel=f2k2&tab=history', 'Şamaxı Bağı');
      await wait(p, 800);
      show(`M1 ${email} cards`, await marginCards(p));
      show(`M1 ${email} overflow`, await overflow(p));
      show(`M1 ${email} console errors`, log.errors.slice(0, 3));
      await p.context().close();
    }
  });

  await step('M2 FX5d-1 English UI, Sahib', async () => {
    const { p } = await page('sahib@shoomla.az', '/plantings?parcel=f2k2&tab=history', 'Şamaxı Bağı', 'en');
    await wait(p, 800);
    show('M2 en cards', await marginCards(p));
    await p.context().close();
  });

  for (const [tag, email, farm, lang] of [
    ['K1 Mühasib Quba', 'muhasib@shoomla.az', null, null],
    ['K2 Mühasib Bütün bağlar', 'muhasib@shoomla.az', 'Bütün bağlar', null],
    ['K3 Sahib en', 'sahib@shoomla.az', null, 'en'],
  ]) {
    await step(`${tag} Kassa payables`, async () => {
      const { p, log } = await page(email, '/finance?tab=cash', farm, lang);
      const head = lang === 'en' ? /^Payable — external/ : /^Verəcək — kənar/;
      const btn = p.getByRole('button', { name: head }).first();
      show(`${tag} section button`, await btn.innerText().catch(() => 'not found'));
      await btn.click().catch(() => {});
      await wait(p, 1200);
      const lines = await p
        .locator('main span')
        .evaluateAll((list) => list.map((s) => s.textContent.trim()).filter((t) => /son (hərəkət|ödəniş)|last (movement|payment)/.test(t) && t.length < 90));
      show(`${tag} texts`, [...new Set(lines)]);
      show(`${tag} overflow`, await overflow(p));
      show(`${tag} console errors`, log.errors.slice(0, 3));
      await p.context().close();
    });
  }

  await step('R1 roles: «İmport» button on Günəmuzd (Menecer Quba, Viewer, Bütün bağlar Sahib)', async () => {
    for (const [email, farm] of [['menecer@shoomla.az', null], ['baxis@shoomla.az', null], ['muhasib@shoomla.az', null], ['sahib@shoomla.az', 'Bütün bağlar']]) {
      const { p } = await page(email, '/registry/workers', farm);
      show(`R1 ${email} ${farm ?? 'Quba'} İmport buttons`, await p.getByRole('button', { name: 'İmport' }).count());
      show(`R1 ${email} ${farm ?? 'Quba'} İxrac buttons`, await p.getByRole('button', { name: 'İxrac' }).count());
      await p.context().close();
    }
  });

  await step('I1 FX5d-10/11 Menecer: Bütün bağlar export of Sortlar (Sahib) into Şamaxı', async () => {
    const all = await page('sahib@shoomla.az', '/registry/varieties', 'Bütün bağlar');
    const file = await exportText(all.p);
    show('I1 export header', file.split(/\r?\n/)[0]);
    await all.p.context().close();
    const { p, log } = await page('menecer@shoomla.az', '/registry/varieties', 'Şamaxı Bağı');
    const r = await openImport(p, file);
    print('I1', r);
    show('I1 overflow', await overflow(p));
    show('I1 console errors', log.errors.slice(0, 3));
    await p.context().close();
  });

  await step('W1 Materiallar round trip + new Quba row: «Yaz» double click, one write', async () => {
    const all = await page('sahib@shoomla.az', '/registry/materials', 'Bütün bağlar');
    const file = await exportText(all.p);
    const header = file.split(/\r?\n/)[0];
    show('W1 export header', header);
    await all.p.context().close();
    const cols = header.split(';').length;
    const extra = (name, farm) => [`"${name}"`, ...Array(cols - 2).fill('""'), `"${farm}"`].join(';');
    const { p, log } = await page('sahib@shoomla.az', '/registry/materials');
    const r = await openImport(p, `${file.trimEnd()}\r\n${extra('Gate B mat', 'Quba Bağı')}\r\n${extra('Gate B other', 'Şamaxı Bağı')}`);
    print('W1', r);
    await clearLog(p);
    await dialog(p).getByRole('button', { name: /^Yaz — / }).dblclick().catch((e) => show('W1 dblclick', String(e).split('\n')[0]));
    show('W1 toast', await toastAfter(p));
    await wait(p, 800);
    const writes = await logOf(p, '^POST /v1/imports/materials');
    show('W1 write POSTs (dryRun false)', writes.filter((w) => w.includes('"dryRun":false')).length);
    show('W1 Gate B mat listed', await p.getByText('Gate B mat').count());
    show('W1 Gate B other listed', await p.getByText('Gate B other').count());
    show('W1 /v1>=400', log.bad);
    show('W1 console errors', log.errors.slice(0, 3));
    await p.context().close();
  });

  await step('F1 failed dry run 500 and Escape', async () => {
    const all = await page('sahib@shoomla.az', '/registry/tasks', 'Bütün bağlar');
    const file = await exportText(all.p);
    await all.p.context().close();
    const { p } = await page('sahib@shoomla.az', '/registry/tasks');
    await setStubs(p, [{ method: 'POST', re: '/v1/imports/task-types', status: 500, body: { error: { code: 'INTERNAL', message: 'x' } } }]);
    const r = await openImport(p, file);
    show('F1 counts', r.counts);
    show('F1 save', r.save);
    show('F1 dialog text', (await dialog(p).innerText()).split('\n').filter((t) => /Yoxlama|xəta|alınmadı/i.test(t)).slice(0, 4));
    await p.keyboard.press('Escape');
    await wait(p, 500);
    show('F1 dialogs after Escape', await p.locator('[role="dialog"]').count());
    await p.context().close();
  });

  await step('S1 other organisation: teskilat Bütün bağlar Günəmuzd export into Sezon Bağı (sezon@)', async () => {
    const all = await page('teskilat@shoomla.az', '/registry/workers', 'Bütün bağlar');
    const file = await exportText(all.p).catch((e) => `ERR ${String(e).split('\n')[0]}`);
    show('S1 export lines', file.split(/\r?\n/).filter(Boolean).length);
    show('S1 export header', file.split(/\r?\n/)[0]);
    await all.p.context().close();
    const { p, log } = await page('sezon@shoomla.az', '/registry/workers');
    const r = await openImport(p, file);
    print('S1', r);
    show('S1 console errors', log.errors.slice(0, 3));
    await p.context().close();
  });

  await step('E1 edges: «Bağ» with quotes / spaces, a row with only «Bağ», in-file repeat across orchards', async () => {
    const { p, log } = await page('sahib@shoomla.az', '/registry/workers');
    const r = await openImport(
      p,
      ['Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün;Bağ', 'Eyni FX;30;;Quba Bağı', 'Eyni FX;31;;Şamaxı Bağı', 'Boşluq FX;30;;  Quba Bağı  ', ';;;Quba Bağı', 'Qəbələ FX;30;;Qəbələ Bağı'].join('\n'),
    );
    print('E1', r);
    show('E1 all rows', r.rows);
    show('E1 console errors', log.errors.slice(0, 3));
    await p.context().close();
  });
} finally {
  await browser.close();
}
