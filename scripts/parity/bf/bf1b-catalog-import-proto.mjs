// Group BF slices BF1b / BF1c / BF1d: the registry «İmport» / «İxrac» of «Günəmuzd kateqoriyaları» (workers),
// «Sortlar» (varieties) and «Əməliyyatlar» (tasks) in the prototype, live (map `wiki/prototype/Registry Import Logic.md`
// §2-§4; P:9413-9416, P:9498-9519, P:9530-9546, P:14298-14316). One tab per run: the list, the template download, a
// paste of the owner's template plus edge rows, the preview, a save, a second paste that fills an empty field
// (YENİLƏMƏ), the export, «Bütün bağlar», then Mühasib test and the Viewer. Writes stay in the throw-away context.
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/bf/bf1b-catalog-import-proto.mjs <workers|varieties|tasks> [width]
import { readFile } from 'node:fs/promises';
import { LOGINS, openAs, show, wait, step, goReg, dialog, toasts } from '../s3-au/au-lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';

const tab = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const SUB = { workers: 'Günəmuzd kateqoriyaları', varieties: 'Sortlar', tasks: 'Əməliyyatlar' }[tab];
if (!SUB) throw new Error('tab must be workers | varieties | tasks');

// The owner's template rows (sources/import-sablonlar/3-, 5-, 6-*.csv) first, then edge rows; `{held}` = the first
// name the list shows (a base or held row).
const PASTE = {
  workers: [
    'Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün',
    'Budama ustası;35;30',
    'Yığım fəhləsi;25;25',
    'X;10;',
    'Budama ustası;40;',
    'Mənfi BF;-5;',
    'Hərf BF;abc;',
    'Onluq BF;22,5;0',
    'Tarifsiz BF;;',
    'Yalnız qadın BF;;18',
    ';;',
    `${'U'.repeat(91)};10;`,
    '{held};30;',
  ],
  varieties: [
    'Sort adı;Məhsul;Yetişmə;Saxlama',
    'Qala alması;Alma;Sentyabr;5 ay',
    'Nar Göyçay;Nar;Oktyabr;3 ay',
    'X;Alma;;',
    'Qala alması;Alma;;',
    'Məhsulsuz BF;;Yay;',
    'Naməlum BF;Banan;;',
    'Kiçik hərf BF;alma;Payız;4-6',
    'Yetişməsiz BF;Alma;;',
    ';;;',
    `${'U'.repeat(91)};Alma;;`,
    '{held};Alma;;',
  ],
  tasks: [
    'Ad;Vahid;Norma (adambaşı/gün)',
    'Köklərin açılması;cərgə;8',
    'Qış budaması;ağac;40',
    'X;cərgə;',
    'Qış budaması;ağac;5',
    'Hərf BF;ağac;abc',
    'Mənfi BF;ağac;-2',
    'Vahidsiz BF;;3',
    'Qutu BF;qutu;1,5',
    'Normasız BF;ağac;',
    ';;',
    `${'U'.repeat(91)};ağac;`,
    '{held};ağac;9',
  ],
}[tab];
// The second paste: an empty field of a row the first save wrote, now filled (P:9499, P:9507, P:9517).
const REFILL = {
  workers: 'Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün\nTarifsiz BF;20;15\nBudama ustası;35;30',
  varieties: 'Sort adı;Məhsul;Yetişmə;Saxlama\nYetişməsiz BF;Alma;Avqust;4 ay\nKiçik hərf BF;Alma;Payız;4-6',
  tasks: 'Ad;Vahid;Norma (adambaşı/gün)\nNormasız BF;ağac;12\nKöklərin açılması;cərgə;8',
}[tab];

const listNames = (p) => p.evaluate(() => [...document.querySelectorAll('main table tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
const openImport = async (p) => { await p.locator('main button', { hasText: /^İmport$/ }).first().click(); await wait(p, 500); };
const paste = async (p, text) => { await p.locator('textarea').first().fill(text); await wait(p, 800); };
const download = async (p, button) => {
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), button.click()]);
  const path = await dl.path();
  return { name: dl.suggestedFilename(), text: path ? await readFile(path, 'utf8') : '' };
};
const exportFile = async (p, tag) => {
  const { name, text } = await download(p, p.locator('main button', { hasText: /^İxrac$/ }).first());
  show(`${tag} file`, name);
  show(`${tag} bom`, text.charCodeAt(0) === 0xfeff);
  const lines = text.replace(/^﻿/, '').split('\r\n');
  show(`${tag} rows`, lines.length - 1);
  show(`${tag} head + first`, lines.slice(0, 5));
  show(`${tag} BF / template lines`, lines.filter((l) => /BF|Budama ustası|Yığım|Qala alması|Nar Göyçay|Köklərin|Qış budaması/.test(l)));
  show(`${tag} toasts`, await toasts(p));
};

const browser = await launch();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  await goReg(p, width, SUB);
  show('H head', (await p.locator('main').innerText()).split('\n').slice(0, 4));
  show('H buttons', await p.locator('main button:visible').evaluateAll((bs) => bs.slice(0, 6).map((b) => `${b.innerText.trim()}|${b.title}`)));
  const names = await listNames(p);
  show('H list', [names.length, ...names.slice(0, 8)]);
  const held = await p.evaluate(() => document.querySelector('main table tbody tr td')?.innerText.split('\n')[0].trim() ?? 'Yoxdur');

  await step('T template', async () => {
    await openImport(p);
    show('T empty dialog', await dialog(p));
    const { name, text } = await download(p, p.locator('button', { hasText: /Nümunə şablon/ }).first());
    show('T file', name);
    show('T content', JSON.stringify(text));
  });

  await step('I import preview', async () => {
    show('I held name used', held);
    await paste(p, PASTE.join('\n').replace('{held}', held));
    show('I preview', await dialog(p));
    await p.locator('label, div', { hasText: /^İlk sətir başlıqdır$/ }).last().click().catch(() => {});
    await wait(p, 500);
    show('I header off', (await dialog(p))?.inputs);
    await p.locator('label, div', { hasText: /^İlk sətir başlıqdır$/ }).last().click().catch(() => {});
    await wait(p, 500);
    const save = p.locator('button', { hasText: /^Yaz — \d+ qeyd$/ });
    show('I save label', await save.innerText());
    await save.click(); await wait(p, 900);
    show('I after save toasts', await toasts(p));
    show('I after save dialog', await dialog(p));
    show('L list after save', (await listNames(p)).filter((l) => /BF|Budama ustası|Yığım|Qala alması|Nar Göyçay|Köklərin|Qış budaması/.test(l)));
  });

  await step('U refill (YENİLƏMƏ)', async () => {
    await openImport(p);
    await paste(p, REFILL);
    show('U preview', (await dialog(p))?.text);
    const save = p.locator('button', { hasText: /^Yaz — \d+ qeyd$/ });
    show('U save label', await save.innerText());
    await save.click(); await wait(p, 900);
    show('U toasts', await toasts(p));
    show('U list', (await listNames(p)).filter((l) => /Tarifsiz BF|Yetişməsiz BF|Normasız BF|Kiçik hərf BF/.test(l)));
  });

  await step('E export', async () => { await exportFile(p, 'E'); });

  await step('A Bütün bağlar', async () => {
    await p.locator('header button').nth(1).click(); await wait(p, 400);
    await p.locator('header div.agri-row').filter({ hasText: 'Bütün bağlar' }).first().click(); await wait(p, 900);
    show('A buttons', await p.locator('main button:visible').evaluateAll((bs) => bs.slice(0, 6).map((b) => b.innerText.trim())));
    await exportFile(p, 'AE');
    await openImport(p);
    await paste(p, `${PASTE[0]}\nBütün Test BF${tab === 'varieties' ? ';Alma' : ''}`);
    show('A preview', (await dialog(p))?.text);
    await p.locator('button', { hasText: /^Yaz — \d+ qeyd$/ }).click(); await wait(p, 700);
    show('A toasts', await toasts(p));
    show('A dialog still open', !!(await dialog(p)));
  });
  await p.context().close();

  for (const [tag, login] of [['R Mühasib test', LOGINS.muhasib], ['V Viewer qa-baxis', LOGINS.qaBaxis]]) {
    await step(tag, async () => {
      const q = await openAs(browser, width, login);
      if (!(await q.locator('.agri-nav', { hasText: 'Reyestr' }).count())) { show(tag, 'no Reyestr nav'); await q.context().close(); return; }
      await goReg(q, width, SUB);
      show(`${tag} buttons`, await q.locator('main button:visible').evaluateAll((bs) => bs.slice(0, 6).map((b) => b.innerText.trim())));
      await exportFile(q, `${tag} E`);
      await q.context().close();
    });
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
