// Gate BG6 checker C: the prototype's export drawer with the owner's data (P:4976 overlay, P:5732-5737 body,
// P:14229-14284 exOpts / _exRows / exHint / exDownload, P:17127-17129 header). Sahib on Quba: options, Escape, outside
// click, the fin / maya / mayaiz files (format facts) and the audit hint; Operator (kamran@, no Maliyyə = no money,
// P:7871): drawer from Sahə işləri, options, the Ziyan file head (₼ column drop, P:14234). 390: drawer box.
// Usage: SHOOMLA_OWNER_DATA=… node scripts/parity/gates/bg6/C/C-proto.mjs [width] > <scratch>/C-proto-<width>.txt
import { readFileSync, writeFileSync } from 'node:fs';
import { LOGINS, modal, openFin, show, toasts } from '../../../fin-a/lib.mjs';
import { launch } from '../lock.mjs';
import { OUT, parse, step, width } from './c-lib.mjs';

const browser = await launch();
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const openExport = async (p) => { await p.locator('button', { hasText: /^İxrac$/ }).first().click(); await wait(p, 600); };
const sel = (p) => p.locator('select').filter({ has: p.locator('option[value="fw"], option[value="ziyan"]') }).last();
const hint = async (p) => (await modal(p))?.text?.find((t) => /sətir\. «İxrac et» faylı yükləyir\./.test(t)) ?? null;
async function download(p, tag) {
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 6000 }).catch(() => null), p.getByRole('button', { name: 'İxrac et', exact: true }).last().click()]);
  await wait(p, 200);
  const t = await toasts(p);
  if (!dl) return { file: null, toasts: t };
  const raw = readFileSync(await dl.path(), 'utf8');
  writeFileSync(`${OUT}/${tag}-${dl.suggestedFilename()}`, raw, 'utf8');
  const f = parse(raw);
  return { name: dl.suggestedFilename(), bom: f.bom, allQuoted: f.allQuoted, trailingNewline: f.trailingNewline, rows: f.rows.length - 1, head: f.rows[0].join(';'), first: f.rows.slice(1, 3).map((r) => r.join(';')), parsed: f.rows, toasts: t };
}
const col = (f, name) => { const i = f.parsed[0].indexOf(name); return i < 0 ? `(no ${name})` : [...new Set(f.parsed.slice(1).map((r) => r[i]))].slice(0, 20); };

try {
  await step('sahib', async () => {
    const p = await openFin(browser, width, { tab: 'Gəlir', farm: 'Quba Bağı' });
    await openExport(p);
    const m = await modal(p);
    show('P drawer', { box: m?.box, overlay: m?.overlay });
    show('P options', await sel(p).locator('option').evaluateAll((o) => o.map((x) => x.value)));
    show('P initial', { value: await sel(p).inputValue(), hint: await hint(p) });
    await p.keyboard.press('Escape'); await wait(p);
    show('P Escape keeps it', !!(await modal(p)));
    if (width >= 820) { await p.mouse.click(60, 450); await wait(p); show('P outside click keeps it', !!(await modal(p))); }
    if (width < 820) { await p.context().close(); return; }
    await sel(p).selectOption('audit'); await wait(p, 300);
    show('P audit hint', await hint(p));
    for (const v of ['fin', 'maya', 'mayaiz']) {
      if (!(await modal(p))) await openExport(p);
      await sel(p).selectOption(v); await wait(p, 300);
      const h = await hint(p);
      const f = await download(p, `proto${width}`);
      show(`P ${v}`, { hint: h, name: f.name, bom: f.bom, allQuoted: f.allQuoted, trailingNewline: f.trailingNewline, rows: f.rows, head: f.head, first: f.first, toasts: f.toasts, drawerAfter: !!(await modal(p)) });
      if (v === 'fin' && f.parsed) {
        show('P fin Növ', col(f, 'Növ'));
        show('P fin Ödəniş', col(f, 'Ödəniş'));
        show('P fin Status', col(f, 'Status'));
        const mi = f.parsed[0].indexOf('Məbləğ (₼)');
        show('P fin amounts sample', f.parsed.slice(1, 13).map((r) => r[mi]));
        show('P fin cells starting with = + - @', f.parsed.slice(1).flat().filter((c) => /^[=+\-@]/.test(c)).slice(0, 8));
      }
      if (v === 'mayaiz' && f.parsed) show('P mayaiz Tip', col(f, 'Tip'));
    }
    await p.context().close();
  });
  await step('operator', async () => {
    const p = await openFin(browser, width, { email: LOGINS.operator, noNav: true });
    show('P operator Maliyyə nav', await p.locator('.agri-nav', { hasText: 'Maliyyə' }).count());
    if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 500); }
    await p.locator('.agri-nav', { hasText: 'Sahə işləri' }).click(); await wait(p, 900);
    await openExport(p);
    show('P operator options', await sel(p).locator('option').evaluateAll((o) => o.map((x) => x.value)));
    show('P operator initial', await sel(p).inputValue());
    if (width >= 820) {
      await sel(p).selectOption('ziyan'); await wait(p, 300);
      show('P operator ziyan hint', await hint(p));
      const f = await download(p, `proto${width}-operator`);
      show('P operator ziyan file', { name: f.name, rows: f.rows, head: f.head, first: f.first, toasts: f.toasts });
      if (!(await modal(p))) await openExport(p);
      await sel(p).selectOption('anbar'); await wait(p, 300);
      const a = await download(p, `proto${width}-operator`);
      show('P operator anbar file', { name: a.name, rows: a.rows, head: a.head });
    }
    await p.context().close();
  });
} finally {
  await browser.close();
}
