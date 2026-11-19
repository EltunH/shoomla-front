// S3 FC3 (group FC, audit F-16 / Y-10): the finance export types `fin`, `maya`, `mayaiz` (and `audit`) of the export
// drawer on the prototype with the owner's data: initial type per tab, option list, hint with the row count, the file
// (name, BOM, head, first rows, row count), toast, «Bütün bağlar», roles (Mühasib, QA-S Baxış), phone.
// Maps: wiki/prototype/Finance Tabs Logic.md §3 «Finance CSV», Finance Maya Explain Logic.md §6,
// Field Work Journal Logic.md §7 (drawer). Prototype P:274-276, P:5732-5737, P:14229-14284, P:17127-17129.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-fc/fc3-proto.mjs [width] [part]
//   part: types | files | allfarms | roles | all (default)
import { readFileSync } from 'node:fs';
import { chromium, openFin, finTab, modal, toasts, show, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const browser = await chromium.launch();
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const openExport = async (p) => { await p.locator('button', { hasText: /^İxrac$/ }).first().click(); await wait(p, 500); };
const drawerSel = (p) => p.locator('select').filter({ has: p.locator('option[value="fin"], option[value="ziyan"]') }).last();
const hint = async (p) => (await modal(p))?.text?.find((t) => /sətir\. «İxrac et» faylı yükləyir\./.test(t)) ?? null;
/** Click «İxrac et», catch the file: name, BOM, line count, head and the first rows. */
async function download(p) {
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.getByRole('button', { name: 'İxrac et', exact: true }).last().click()]);
  await p.waitForTimeout(150);
  const t = await toasts(p);
  if (!dl) return { file: null, toasts: t };
  const text = readFileSync(await dl.path(), 'utf8');
  const lines = text.split('\r\n');
  return { name: dl.suggestedFilename(), bom: text.charCodeAt(0) === 0xfeff, rows: lines.length - 1, head: lines[0].replace('﻿', ''), first: lines.slice(1, 4), toasts: t };
}

try {
  if (on('types')) {
    for (const tab of ['Gəlir', 'Məsrəf', 'Kassa', 'Sərmayə', 'Maya', 'Ziyan', 'Göndərmələr', 'Saxlama lotları']) {
      const p = await openFin(browser, width, { tab, farm: 'Quba Bağı' });
      await openExport(p);
      const sel = drawerSel(p);
      show(`T ${tab} initial`, { value: await sel.inputValue().catch(() => null), hint: await hint(p) });
      if (tab === 'Gəlir') {
        show('T options', await sel.locator('option').evaluateAll((o) => o.map((x) => `${x.value}=${x.textContent}`)));
        const m = await modal(p);
        show('T drawer', { box: m?.box, text: m?.text });
        for (const v of ['fin', 'maya', 'mayaiz', 'audit']) { await sel.selectOption(v); await wait(p, 300); show(`T hint ${v}`, await hint(p)); }
        await p.keyboard.press('Escape'); await wait(p);
        show('T Escape keeps the drawer', !!(await modal(p)));
      }
      await p.context().close();
    }
  }

  if (on('files')) {
    for (const v of ['fin', 'maya', 'mayaiz', 'audit']) {
      const p = await openFin(browser, width, { tab: v === 'fin' ? 'Gəlir' : 'Maya', farm: 'Quba Bağı' });
      await openExport(p);
      await drawerSel(p).selectOption(v); await wait(p, 300);
      show(`D ${v} hint`, await hint(p));
      show(`D ${v} file`, await download(p));
      show(`D ${v} drawer after download`, !!(await modal(p)));
      await p.context().close();
    }
  }

  if (on('allfarms')) {
    for (const v of ['fin', 'maya', 'mayaiz']) {
      const p = await openFin(browser, width, { tab: v === 'fin' ? 'Gəlir' : 'Maya', farm: 'Bütün bağlar' });
      await openExport(p);
      await drawerSel(p).selectOption(v); await wait(p, 300);
      show(`A ${v} hint`, await hint(p));
      const f = await download(p);
      show(`A ${v} file`, { ...f, first: f.first?.slice(0, 2) });
      await p.context().close();
    }
  }

  if (on('roles')) {
    for (const [who, email] of [['Mühasib', LOGINS.muhasib], ['QA-S Baxış', LOGINS.baxis], ['Operator', LOGINS.operator]]) {
      const p = await openFin(browser, width, { email, tab: 'Gəlir' });
      const hasFin = await p.locator('.agri-nav', { hasText: 'Maliyyə' }).count();
      show(`R ${who} Maliyyə nav`, hasFin);
      if (!hasFin) {
        // The drawer from another module (Sahə işləri) shows which types a role without money gets.
        await p.locator('.agri-nav', { hasText: 'Sahə işləri' }).click().catch(() => {}); await wait(p, 700);
      }
      if (await p.locator('button', { hasText: /^İxrac$/ }).count()) {
        await openExport(p);
        show(`R ${who} options`, await drawerSel(p).locator('option').evaluateAll((o) => o.map((x) => x.value)));
        if (hasFin) { await drawerSel(p).selectOption('fin'); await wait(p, 300); show(`R ${who} fin hint`, await hint(p)); const f = await download(p); show(`R ${who} fin file`, { name: f.name, rows: f.rows, toasts: f.toasts }); }
      }
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
