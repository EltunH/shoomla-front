// S3 B3 part 2 gate round 1 (prototype side, owner data): the same edge set as gate-export-app.mjs — every Ziyan
// filter with the hint count and the file compared row by row to the journal on screen, empty result, «Bütün bağlar»,
// double click, Escape / outside click / ×, type switch and back, the header «İxrac» on Ziyan, the audit line, roles.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b3/gate-export-proto.mjs [width] [part: all|filters|ui|roles]
import { readFileSync } from 'node:fs';
import { chromium, openFin, finFarm, show, toasts, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();

const open = async (email = LOGINS.sahib, farm = 'Quba Bağı') => {
  const p = await openFin(browser, width, { tab: 'Ziyan', farm, email });
  return p;
};
const csv = (p) => p.locator('button[title^="Ziyan jurnalını CSV"]').first();
const sel = (p) => p.locator('select').filter({ has: p.locator('option[value="ziyan"]') }).first();
const isOpen = (p) => sel(p).isVisible().catch(() => false);
const hint = (p) =>
  p.evaluate(() => [...document.querySelectorAll('div')].filter((x) => x.offsetParent && /sətir\. «İxrac et» faylı yükləyir\.$/.test(x.innerText.trim())).at(-1)?.innerText.trim() ?? null);
const journal = (p) =>
  p.evaluate(() => [...document.querySelectorAll('div.agri-row[title^="Ətraflı bax"]')].filter((x) => x.offsetParent).map((r) => r.innerText.split('\n').map((t) => t.trim()).filter(Boolean)));
const exportBtn = (p) => p.getByRole('button', { name: /^İxrac et$/ }).last();

async function download(p, dbl = false) {
  const [dl] = await Promise.all([
    p.waitForEvent('download', { timeout: 5000 }).catch(() => null),
    dbl ? exportBtn(p).dblclick() : exportBtn(p).click(),
  ]);
  if (!dl) return null;
  const raw = readFileSync(await dl.path());
  const text = raw.toString('utf8').replace(/^﻿/, '');
  return { name: dl.suggestedFilename(), rows: text.split('\r\n').map((l) => l.slice(1, -1).split('";"')) };
}
async function check(p, tag) {
  await p.waitForTimeout(500);
  const shown = await journal(p);
  await csv(p).click();
  await p.waitForTimeout(500);
  const h = await hint(p);
  const file = await download(p);
  await p.waitForTimeout(300);
  const fileRows = file ? file.rows.slice(1) : [];
  const diffs = [];
  fileRows.forEach((r, i) => {
    const sj = (shown[i] ?? []).join(' | ');
    for (const [k, v] of [['date', r[0]], ['cat', r[1]], ['obj', r[2]], ['qty', r[4]]]) if (v && !sj.includes(v)) diffs.push(`${i}:${k}=${v} not in [${sj}]`);
  });
  show(tag, { journal: shown.length, hint: h, fileRows: fileRows.length, open: await isOpen(p), diffs: diffs.slice(0, 6) });
  return { shown, file };
}
const search = (p) => p.locator('input[placeholder="axtar: obyekt, səbəb, kim…"]');
async function setDates(p, from, to) {
  await p.locator('input[title="Başlanğıc tarix"]').fill(from);
  await p.locator('input[title="Son tarix"]').fill(to);
  await p.waitForTimeout(300);
}
async function clear(p) {
  const b = p.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await b.count()) await b.first().click();
  await p.waitForTimeout(400);
}

if (part === 'all' || part === 'filters') {
  const p = await open();
  const first = await check(p, 'F0 no filter (Quba)');
  show('F0 file rows', first.file?.rows.slice(1));
  show('F0 journal rows', first.shown);
  await p.getByRole('button', { name: /^Material · / }).first().click();
  await check(p, 'F1 chip Material');
  await p.getByRole('button', { name: /^Material · / }).first().click();
  await p.getByRole('button', { name: /^Ağac itkisi · / }).first().click();
  await check(p, 'F2 chip Ağac itkisi');
  await clear(p);
  await search(p).fill('PARSINKA');
  await check(p, 'F3 search PARSINKA');
  await search(p).fill('test');
  await check(p, 'F4 search test');
  await clear(p);
  await setDates(p, '2026-08-04', '2026-08-04');
  await check(p, 'F5 dates 04.08');
  await setDates(p, '2026-09-01', '2026-08-01');
  show('F6 reversed badge', await p.getByText('Aralıq tərsdir').count());
  await check(p, 'F6 reversed range');
  await clear(p);
  await search(p).fill('zzzz-yox');
  const empty = await check(p, 'F7 empty result');
  show('F7 empty file', empty.file?.rows);
  await clear(p);
  await finFarm(p, 'Bütün bağlar');
  const all = await check(p, 'F9 Bütün bağlar');
  show('F9 file rows', all.file?.rows.slice(1));
  // Audit line of the export (P:14283): open Audit.
  const audit = p.locator('.agri-nav', { hasText: 'Audit' });
  if (await audit.count()) {
    await audit.first().click();
    await p.waitForTimeout(900);
    show('F10 audit lines with ixrac', (await p.locator('body').innerText()).split('\n').filter((l) => /agri-ziyan|ixrac/.test(l)).slice(0, 4));
  }
  await p.context().close();
}

if (part === 'all' || part === 'ui') {
  const p = await open();
  await csv(p).click();
  await p.waitForTimeout(500);
  const geo = await sel(p).evaluate((s) => {
    let d = s;
    while (d && getComputedStyle(d).position !== 'fixed') d = d.parentElement;
    const panel = d.firstElementChild;
    const r = panel.getBoundingClientRect();
    const sc = getComputedStyle(s);
    const lab = s.parentElement.querySelector('label');
    const lc = getComputedStyle(lab);
    const btns = [...panel.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => { const c = getComputedStyle(b); const br = b.getBoundingClientRect(); return `${b.innerText.trim() || 'x'} ${Math.round(br.width)}x${Math.round(br.height)} ${c.fontSize}/${c.fontWeight} pad ${c.padding} r ${c.borderRadius}`; });
    return {
      box: [Math.round(r.x), Math.round(r.width), Math.round(r.height)],
      select: `${Math.round(s.getBoundingClientRect().width)}x${Math.round(s.getBoundingClientRect().height)} ${sc.fontSize} pad ${sc.padding} r ${sc.borderRadius} border ${sc.borderTopColor}`,
      label: `${lc.fontSize}/${lc.fontWeight} ${lc.color} mb ${lc.marginBottom}`,
      btns,
    };
  });
  show('U1 geometry', geo);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('U2 open after Escape', await isOpen(p));
  await sel(p).selectOption('fin');
  await p.waitForTimeout(300);
  show('U3 fin hint', await hint(p));
  await sel(p).selectOption('ziyan');
  await p.waitForTimeout(300);
  show('U4 back to ziyan hint', await hint(p));
  await p.mouse.click(10, 450);
  await p.waitForTimeout(400);
  show('U8 open after outside click', await isOpen(p));
  // × in the head.
  await p.evaluate(() => {
    const s = [...document.querySelectorAll('select')].find((x) => [...x.options].some((o) => o.value === 'ziyan'));
    let d = s; while (d && getComputedStyle(d).position !== 'fixed') d = d.parentElement;
    d.querySelector('.agri-drawer-head button').click();
  });
  await p.waitForTimeout(400);
  show('U5 × closes', !(await isOpen(p)));
  // Reopen after leaving fin.
  await csv(p).click();
  await p.waitForTimeout(400);
  await sel(p).selectOption('fin');
  await p.getByRole('button', { name: 'Ləğv et', exact: true }).last().click();
  await p.waitForTimeout(300);
  await csv(p).click();
  await p.waitForTimeout(400);
  show('U7 reopened after leaving fin', await sel(p).inputValue());
  // Double click on «İxrac et».
  const dls = [];
  p.on('download', (d) => dls.push(d.suggestedFilename()));
  await exportBtn(p).dblclick();
  await p.waitForTimeout(1200);
  show('U11 double click: downloads / open / toasts', [dls, await isOpen(p), await toasts(p)]);
  // Header «İxrac» on the Ziyan tab.
  const hdr = p.locator('button[title="Bu tabın hesabatını CSV kimi çıxar"]');
  show('U9 header İxrac count', await hdr.count());
  if (await hdr.count()) {
    await hdr.first().click();
    await p.waitForTimeout(500);
    show('U9 header İxrac → type / hint', [await sel(p).inputValue(), await hint(p)]);
  }
  await p.context().close();
}

if (part === 'all' || part === 'roles') {
  for (const who of ['muhasib', 'baxis', 'operator', 'aqronom']) {
    const p = await open(LOGINS[who], null);
    const btn = await csv(p).count();
    let out = { csv: btn };
    if (btn) {
      await csv(p).click();
      await p.waitForTimeout(500);
      out = { ...out, options: await sel(p).evaluate((s) => s.options.length), hint: await hint(p) };
      const file = await download(p);
      out.file = file ? [file.name, file.rows[0].length, file.rows.length - 1] : null;
      out.toasts = await toasts(p);
    }
    show(`R ${who}`, out);
    await p.context().close();
  }
}
await browser.close();
