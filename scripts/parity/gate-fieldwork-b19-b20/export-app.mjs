// Group gate B19 + B20, app side of B20a / B20b / B20c: the header «İxrac» on a screen, the export drawer (preset,
// options, hint per type), Escape, outside click, keyboard open, double click, the downloaded file, a failed file and a
// failed preview (routes aborted), and the request query of every type. MSW memory only.
// Usage: node scripts/parity/gate-fieldwork-b19-b20/export-app.mjs <width> <email> <path> [farm label|-] [tabel|-] [month|-] [types csv]
//   path: /field-work, /orchards, /orchards/f1k3, /finance/write-offs ...; tabel: open the «Davamiyyət tabeli» tab first;
//   month: set the sheet month (YYYY-MM) or «empty» to clear it; types: drawer types to read the hint of, then download.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [widthArg, email, path, farm, tab, month, typesArg] = process.argv.slice(2);
const width = Number(widthArg ?? 1280);
const show = (t, v) => console.log(`${t}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
await context.addInitScript(() => {
  window.__hits = [];
  const original = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    if (url.includes('/exports')) window.__hits.push(url.replace(/^.*\/v1/, ''));
    if (window.__failFile && /\/exports\?/.test(url)) throw new TypeError('gate: file read fails');
    if (window.__failPreview && /\/exports\/preview/.test(url)) throw new TypeError('gate: preview read fails');
    return original(input, init);
  };
});
const p = await context.newPage();
await p.goto('http://localhost:5173' + path);
await p.getByLabel('E-poçt').fill(email);
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
if (farm && farm !== '-') {
  await p.locator('header button').filter({ hasText: /Bağı|Bağ\b|Bütün bağlar/ }).first().click();
  await p.waitForTimeout(400);
  await p.getByText(farm, { exact: true }).last().click();
  await p.waitForTimeout(1200);
}
await p.goto('http://localhost:5173' + path);
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
show('url', new URL(p.url()).pathname + new URL(p.url()).search);
if (tab === 'tabel') {
  await p.getByRole('tab', { name: /Davamiyyət tabeli/ }).first().click().catch(async () => p.getByText('Davamiyyət tabeli', { exact: true }).first().click());
  await p.waitForTimeout(1000);
}
if (month && month !== '-') {
  const input = p.locator('input[type="month"]').first();
  if (month === 'empty') await input.fill('');
  else await input.fill(month);
  await p.waitForTimeout(900);
  show('month input', await input.inputValue().catch(() => null));
}
const hits = () => p.evaluate(() => window.__hits.splice(0));
const drawer = () => p.getByRole('dialog', { name: 'Hesabat ixracı' });
const toasts = () => p.locator('[data-toast]').allInnerTexts().then((a) => a.map((t) => t.replace(/\s+/g, ' ').trim())).catch(() => []);
const btn = p.getByRole('button', { name: 'İxrac', exact: true });
show('header buttons', await p.evaluate(() => [...document.querySelectorAll('main button, header ~ * button')].filter((b) => b.offsetParent && b.getBoundingClientRect().y < 260 && b.getBoundingClientRect().y > 60).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}${b.title ? ' title=' + b.title : ''}${b.disabled || b.getAttribute('aria-disabled') === 'true' ? ' disabled' : ''}`; })));
if (!(await btn.count())) { show('İxrac', 'absent'); await browser.close(); process.exit(0); }
show('İxrac style', await btn.first().evaluate((b) => { const c = getComputedStyle(b); return `${c.fontSize}/${c.fontWeight} ${c.color} bg ${c.backgroundColor} border ${c.borderTopColor} r${c.borderRadius} pad ${c.padding} cursor ${c.cursor}`; }));
await btn.first().hover();
await p.waitForTimeout(400);
show('İxrac hover', await btn.first().evaluate((b) => { const c = getComputedStyle(b); return `bg ${c.backgroundColor} border ${c.borderTopColor} filter ${c.filter}`; }));
// Keyboard: focus and Enter.
await btn.first().focus();
await p.keyboard.press('Enter');
await drawer().getByText(/ sətir\. /).waitFor({ timeout: 5000 }).catch(() => {});
await p.waitForTimeout(700);
const read = () => drawer().evaluate((d) => { const r = d.getBoundingClientRect(); const s = d.querySelector('select'); const ps = [...d.querySelectorAll('p,[role="alert"]')].map((x) => x.innerText.trim()).filter(Boolean); return { value: s?.value, label: s?.options[s.selectedIndex]?.text, options: s ? [...s.options].map((o) => `${o.value}=${o.text}`) : null, texts: ps, export: [...d.querySelectorAll('button')].filter((b) => /İxrac et/.test(b.innerText)).map((b) => `${b.disabled ? 'disabled' : 'enabled'}`), box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}` }; }).catch((e) => 'no drawer ' + e.message.split('\n')[0]);
show('keyboard Enter opens drawer', await read());
show('requests', await hits());
await p.keyboard.press('Escape');
await p.waitForTimeout(300);
show('Escape keeps drawer', (await drawer().count()) > 0);
const types = (typesArg ?? '').split(',').filter(Boolean);
const downloads = [];
p.on('download', (d) => downloads.push(d));
const fileOf = async (dl) => {
  const raw = readFileSync(await dl.path());
  const text = raw.toString('utf8');
  const lines = text.replace(/^﻿/, '').split('\r\n');
  const cells = (l) => l.slice(1, -1).split('";"');
  return { name: dl.suggestedFilename(), bom: raw[0] === 0xef, crlf: text.includes('\r\n'), endsCrlf: text.endsWith('\r\n'), rows: lines.length - 1, header: lines[0], cols: [...new Set(lines.map((l) => cells(l).length))], first: lines.slice(1, 5), last: lines.slice(-2) };
};
for (const type of types) {
  if (!(await drawer().count())) { await btn.first().click(); await p.waitForTimeout(700); }
  const sel = drawer().locator('select');
  const has = await sel.locator(`option[value="${type}"]`).count();
  if (!has) { show(`${type}`, 'not offered'); continue; }
  await sel.selectOption(type);
  await p.waitForTimeout(900);
  show(`${type} drawer`, await read());
  show(`${type} preview requests`, await hits());
  const before = downloads.length;
  await drawer().getByRole('button', { name: 'İxrac et' }).dblclick();
  await p.waitForTimeout(1500);
  show(`${type} toasts / drawer open`, [await toasts(), (await drawer().count()) > 0]);
  show(`${type} downloads / file requests`, [downloads.length - before, await hits()]);
  if (downloads[before]) show(`${type} file`, await fileOf(downloads[before]));
}
// Failed file: toast, drawer stays.
if (!(await drawer().count())) { await btn.first().click(); await p.waitForTimeout(700); }
await p.evaluate(() => { window.__failFile = true; });
await drawer().getByRole('button', { name: 'İxrac et' }).click();
await p.waitForTimeout(1200);
show('failed file: toasts / drawer open', [await toasts(), (await drawer().count()) > 0]);
await p.evaluate(() => { window.__failFile = false; });
// Outside click.
await p.mouse.click(5, 450);
await p.waitForTimeout(500);
show('outside click keeps drawer', (await drawer().count()) > 0);
// Failed preview: reopen.
if (await drawer().count()) await drawer().getByRole('button', { name: 'Ləğv et' }).click();
await p.evaluate(() => { window.__failPreview = true; });
await btn.first().click();
await p.waitForTimeout(Number(process.env.PREVIEW_WAIT ?? 9000));
show('failed preview', await read());
await browser.close();
