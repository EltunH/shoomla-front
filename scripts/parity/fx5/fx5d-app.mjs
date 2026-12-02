// Group FX5 slice FX5d: the builder's own live run on the app (http://localhost:5173, MSW mock) of the behaviour table
// in docs/inventory/drafts/fx5d-owner-defaults.md (D-1 .. D-16). The prototype has no negative margin live (owner data),
// no «son hərəkət» on the Verəcək rows and no «Bağ» column in its export (inventory «Prototype»), so the prototype side
// is the inventory's own run `out/fx5-proto.txt`. The «Bütün bağlar» files are the app's own exports, imported back
// into one orchard (the round trip of Q651 a). Nothing here edits a repo file.
// Usage: node scripts/parity/fx5/fx5d-app.mjs [width] [step regex]
import { readFile } from 'node:fs/promises';
import { dialog, go, open, overflow, pickFarm, show, toastAfter, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { WRAP } from '../gates/ff/wrap.mjs';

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
const page = async (email, path, farm) => {
  const { page: p, log } = await open(browser, { email, width, init: WRAP });
  if (farm) await pickFarm(p, farm);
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
  return { counts, rows, save: `${await save.innerText()} disabled=${await save.isDisabled()}` };
};
const mapping = (p) =>
  dialog(p)
    .locator('select')
    .evaluateAll((list) => list.map((s) => `${s.labels[0]?.textContent ?? ''}=${s.selectedOptions[0]?.textContent ?? ''}`));
const openImport = async (p, text) => {
  await p.getByRole('button', { name: 'İmport' }).click();
  await wait(p, 500);
  await dialog(p).getByRole('textbox').fill(text);
  return preview(p);
};
const exportText = async (p) => {
  const [download] = await Promise.all([
    p.waitForEvent('download'),
    p.getByRole('button', { name: 'İxrac' }).click(),
  ]);
  return (await readFile(await download.path(), 'utf8')).replace(/^﻿/, '');
};
const printPreview = (tag, result) => {
  show(`${tag} counts`, result.counts);
  show(`${tag} save`, result.save);
  show(`${tag} rows (${result.rows.length})`, result.rows.slice(0, 12));
  show(`${tag} «başqa bağ» rows`, result.rows.filter((row) => row.endsWith('— başqa bağ')).length);
};

try {
  await step('M1 D-1 Şamaxı f2k2 Tarixçə (mock e9 2024 margin −1 500 ₼)', async () => {
    const { p, log } = await page('sahib@shoomla.az', '/plantings?parcel=f2k2&tab=history', 'Şamaxı Bağı');
    await wait(p, 800);
    const cards = await p.locator('div.rounded-\\[10px\\].border-hairline').evaluateAll((list) =>
      list.map((card) => {
        const spans = [...card.querySelectorAll('p:last-child span')];
        const value = spans[1];
        return `${card.querySelector('span')?.textContent} ${spans[0]?.textContent}=${value?.textContent} ${value ? getComputedStyle(value).color : ''}`;
      }),
    );
    show('M1 season cards (year label=value colour)', cards);
    show('M1 overflow', await overflow(p));
    show('M1 console errors', log.errors);
    await p.context().close();
  });

  await step('M2 D-3 D-4 Quba f1k1 Tarixçə (positive, no cost, pending)', async () => {
    const { p, log } = await page('sahib@shoomla.az', '/plantings?parcel=f1k1&tab=history');
    await wait(p, 800);
    const cards = await p.locator('div.rounded-\\[10px\\].border-hairline').evaluateAll((list) =>
      list.map((card) => {
        const spans = [...card.querySelectorAll('p:last-child span')];
        const value = spans[1];
        return `${card.querySelector('span')?.textContent} ${spans[0]?.textContent}=${value?.textContent} ${value ? getComputedStyle(value).color : ''}`;
      }),
    );
    show('M2 season cards', cards);
    show('M2 console errors', log.errors);
    await p.context().close();
  });

  for (const [tag, farm] of [
    ['K1 D-5 Quba Bağı', null],
    ['K2 D-6 Bütün bağlar', 'Bütün bağlar'],
  ]) {
    await step(`${tag} Kassa «Verəcək — kənar»`, async () => {
      const { p, log } = await page('sahib@shoomla.az', '/finance?tab=cash', farm);
      await p.getByRole('button', { name: /^Verəcək — kənar/ }).first().click();
      await wait(p, 1200);
      const lines = await p
        .locator('main span')
        .evaluateAll((list) =>
          list.map((s) => s.textContent.trim()).filter((text) => /son (hərəkət|ödəniş)/.test(text) && text.length < 80),
        );
      show(`${tag.slice(0, 2)} row texts`, [...new Set(lines)]);
      show(`${tag.slice(0, 2)} «son ödəniş» count`, lines.filter((text) => text.includes('son ödəniş')).length);
      show(`${tag.slice(0, 2)} overflow`, await overflow(p));
      show(`${tag.slice(0, 2)} console errors`, log.errors);
      await p.context().close();
    });
  }

  for (const tab of ['workers', 'materials', 'varieties', 'tasks']) {
    await step(`I-${tab} D-8 D-9 D-10 «Bütün bağlar» export of ${tab} imported into each orchard`, async () => {
      const all = await page('sahib@shoomla.az', `/registry/${tab}`, 'Bütün bağlar');
      const file = await exportText(all.p);
      const lines = file.split('\r\n').filter(Boolean);
      show(`I-${tab} export header`, lines[0]);
      show(`I-${tab} export rows`, lines.length - 1);
      await all.p.context().close();
      for (const farm of ['Quba Bağı', 'Şamaxı Bağı']) {
        const { p, log } = await page('sahib@shoomla.az', `/registry/${tab}`, farm);
        const result = await openImport(p, file);
        show(`I-${tab} ${farm} mapping`, await mapping(p));
        printPreview(`I-${tab} ${farm}`, result);
        show(`I-${tab} ${farm} overflow`, await overflow(p));
        show(`I-${tab} ${farm} console errors`, log.errors);
        await p.context().close();
      }
    });
  }

  await step('W1 D-8 write: the workers round trip into Quba Bağı with a new Quba row', async () => {
    const all = await page('sahib@shoomla.az', '/registry/workers', 'Bütün bağlar');
    const file = await exportText(all.p);
    await all.p.context().close();
    const { p, log } = await page('sahib@shoomla.az', '/registry/workers');
    const result = await openImport(p, `${file.trimEnd()}\r\n"Budama FX";"35";"30";"əlavə";"aktiv";"Quba Bağı"\r\n"Şamaxı FX";"30";"";"əlavə";"aktiv";"Şamaxı Bağı"`);
    printPreview('W1', result);
    await dialog(p).getByRole('button', { name: /^Yaz — / }).click();
    show('W1 toast', await toastAfter(p));
    await wait(p, 800);
    show('W1 dialogs open', await p.locator('[role="dialog"]').count());
    show('W1 Budama FX listed', await p.getByText('Budama FX').count());
    show('W1 Şamaxı FX listed (Quba)', await p.getByText('Şamaxı FX').count());
    show('W1 console errors', log.errors);
    await p.context().close();
  });

  await step('E1 D-12 .. D-15 (Q658 a) edge paste into Quba Bağı', async () => {
    const { p, log } = await page('sahib@shoomla.az', '/registry/workers');
    const result = await openImport(
      p,
      ['Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün;Bağ', 'Boş FX;30;;', 'Kiçik FX;30;;QUBA BAĞI', 'Qəbələ FX;30;;Qəbələ Bağı', 'Boş FX;31;;Quba Bağı'].join('\n'),
    );
    show('E1 mapping', await mapping(p));
    printPreview('E1', result);
    show('E1 console errors', log.errors);
    await p.context().close();
  });

  await step('N1 D-11 D-16 no «Bağ» column; «Bağ» mapped to «— yoxdur»; header off', async () => {
    const all = await page('sahib@shoomla.az', '/registry/workers', 'Bütün bağlar');
    const file = await exportText(all.p);
    await all.p.context().close();
    const { p, log } = await page('sahib@shoomla.az', '/registry/workers');
    printPreview('N1 template', await openImport(p, 'Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün\nBudama ustası;35;30'));
    show('N1 template mapping', await mapping(p));
    await dialog(p).getByRole('textbox').fill(file);
    await wait(p, 600);
    await dialog(p).getByLabel('Bağ', { exact: true }).selectOption({ label: '— yoxdur' });
    printPreview('N1 Bağ unmapped', await preview(p));
    await dialog(p).getByRole('switch').click();
    await wait(p, 600);
    show('N1 header off mapping', await mapping(p));
    show('N1 console errors', log.errors);
    await p.context().close();
  });
} finally {
  await browser.close();
}
