// S3 B10a gate round 1, prototype side (owner data): Materiallar header «İxrac» → «Anbar balansı». Button box and
// title, drawer box and type list, hint, Escape / outside click, double click on «İxrac et» (downloads counted), toast,
// the whole file (saved to GATE_OUT), the state / farm / column counts, and the Ziyan type picked from this drawer.
// Usage: SHOOMLA_OWNER_DATA=<file> GATE_OUT=<dir> node scripts/parity/s3-b10/gate-export-proto.mjs [width] [role]
//        [farm|-] [tag]   role = a LOGINS key of ../fin-a/lib.mjs; farm «-» keeps the login's default orchard.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium, openFin, show, toasts, LOGINS, finFarm } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const role = process.argv[3] ?? 'sahib';
const farm = process.argv[4] ?? 'Quba Bağı';
const tag = process.argv[5] ?? `proto-${role}-${width}`;
const out = process.env.GATE_OUT ?? '.';
const browser = await chromium.launch();
const p = await openFin(browser, width, { email: LOGINS[role], noNav: true });
if (farm !== '-') await finFarm(p, farm);
if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
const nav = p.locator('.agri-nav', { hasText: 'Materiallar' });
show('P0 nav items', await p.locator('.agri-nav').allInnerTexts().then((a) => a.map((t) => t.trim())));
if (!(await nav.count())) { show('P0 no Materiallar nav', role); await browser.close(); process.exit(0); }
await nav.click();
await p.waitForTimeout(900);

const header = await p.evaluate(() => {
  const bs = [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /^(İmport|İxrac|Alış|Yeni tara qəbzi)$/.test(b.innerText.trim()));
  return bs.map((b) => { const r = b.getBoundingClientRect(); const c = getComputedStyle(b); return [b.innerText.trim(), b.title, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.padding, c.backgroundColor, c.cursor]; });
});
show('P1 header buttons', header);
const farmLabel = await p.evaluate(() => [...document.querySelectorAll('button')].map((b) => b.innerText.trim()).find((t) => /Bağı|Bütün bağlar|QA-|Test/.test(t)));
show('P1 farm switch', farmLabel);
const states = await p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.offsetParent && /^(Sahədə işlək|Anbarda|Yararsız)\n/.test(d.innerText) && d.children.length < 6).slice(0, 6).map((d) => d.innerText.split('\n').join(' | ')));
show('P1 state cards / groups', states);

const btn = p.locator('button', { hasText: /^İxrac$/ }).first();
await btn.click();
await p.waitForTimeout(700);
const drawer = () =>
  p.evaluate(() => {
    const sel = [...document.querySelectorAll('select')].find((s) => s.offsetParent && [...s.options].some((o) => o.value === 'anbar' || o.value === 'ziyan'));
    if (!sel) return null;
    let panel = sel; while (panel && panel.parentElement && panel.getBoundingClientRect().height < 600) panel = panel.parentElement;
    const r = panel.getBoundingClientRect();
    const hint = [...document.querySelectorAll('div')].filter((x) => x.offsetParent && /sətir\. «İxrac et» faylı yükləyir\.$/.test(x.innerText.trim())).at(-1);
    return { box: [Math.round(r.x), Math.round(r.width), Math.round(r.height)], value: sel.value, options: [...sel.options].map((o) => `${o.value}=${o.text}`), hint: hint?.innerText.trim() };
  });
show('P2 drawer', await drawer());
await p.keyboard.press('Escape');
await p.waitForTimeout(300);
show('P3 open after Escape', Boolean(await drawer()));
if (width >= 960) { await p.mouse.click(40, 450); await p.waitForTimeout(300); show('P3 open after outside click', Boolean(await drawer())); }

const downloads = [];
p.on('download', (d) => downloads.push(d));
await p.getByRole('button', { name: /İxrac et/ }).last().dblclick().catch((e) => show('P4 dblclick error', String(e).slice(0, 120)));
await p.waitForTimeout(1500);
show('P4 after double click: downloads / toasts / open', [downloads.length, await toasts(p), Boolean(await drawer())]);
if (downloads[0]) {
  const raw = readFileSync(await downloads[0].path());
  writeFileSync(`${out}/${tag}.csv`, raw);
  const text = raw.toString('utf8');
  const lines = text.replace(/^﻿/, '').split('\r\n');
  show('P5 file', { name: downloads[0].suggestedFilename(), bom: raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf, crlf: text.includes('\r\n'), lfOnly: /[^\r]\n/.test(text), rows: lines.length - 1, trailingNewline: text.endsWith('\r\n') });
  show('P5 header', lines[0]);
  const cells = lines.slice(1).map((l) => l.slice(1, -1).split('";"'));
  show('P5 columns per row', [...new Set(cells.map((c) => c.length))]);
  show('P5 states', Object.entries(cells.reduce((m, c) => { m[c[1]] = (m[c[1]] ?? 0) + 1; return m; }, {})));
  show('P5 farms', Object.entries(cells.reduce((m, c) => { m[c[2]] = (m[c[2]] ?? 0) + 1; return m; }, {})));
  show('P5 orphan column values', [...new Set(cells.map((c) => c.at(-1)))]);
  show('P5 order of states (run-length)', cells.reduce((a, c) => { if (a.at(-1)?.[0] !== c[1]) a.push([c[1], 0]); a.at(-1)[1] += 1; return a; }, []));
}
// Ziyan picked from the Materiallar drawer (the shared drawer, P:14232).
await btn.click();
await p.waitForTimeout(600);
const sel = p.locator('select').filter({ has: p.locator('option[value="ziyan"]') }).last();
await sel.selectOption('ziyan');
await p.waitForTimeout(500);
show('P6 Ziyan from Materiallar: drawer', await drawer());
const before = downloads.length;
await p.getByRole('button', { name: /İxrac et/ }).last().click();
await p.waitForTimeout(1200);
const zd = downloads[before];
show('P6 Ziyan file / toasts', [downloads.length - before, zd?.suggestedFilename() ?? null, await toasts(p)]);
if (zd) {
  const lines = readFileSync(await zd.path()).toString('utf8').replace(/^﻿/, '').split('\r\n');
  show('P6 Ziyan head / rows', [lines[0], lines.length - 1]);
}
await browser.close();
