// Gate followups-f1 (F1a3 + F1b): field-work journal on one orchard («Bütün bağlar» too): land words, the head cell,
// the orchard filter options, the search box, the split notes, the BRİQADA cells, the grouped detail line, the complete
// and cancel dialog meta lines (closed without saving), and the `fw` file header + crew column from «İxrac».
// Usage: node scripts/parity/gate-followups-f1/fw-app.mjs <width> <email> <farm name|Bütün bağlar> > out/fw-<tag>.txt
import { readFileSync } from 'node:fs';
import { chromium, APP_URL, dump, log, pickFarm, overflow } from './sweep-lib.mjs';

const [width = '1280', email = 'sahib@shoomla.az', farm = 'Şamaxı Bağı'] = process.argv.slice(2);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: Number(width), height: 900 }, acceptDownloads: true });
const p = await context.newPage();
await p.goto(`${APP_URL}/field-work`);
await p.getByLabel('E-poçt').fill(email);
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await pickFarm(p, farm);
await p.goto(`${APP_URL}/field-work`);
await p.waitForTimeout(2000);
await dump(p, `journal ${farm}`, 'main');
const box = (e) => {
  const r = e.getBoundingClientRect();
  return `${Math.round(r.width)}x${Math.round(r.height)}`;
};
log('head cells', await p.evaluate(() => [...document.querySelectorAll('main thead th')].filter((e) => e.offsetParent).map((e) => {
  const r = e.getBoundingClientRect();
  return `${e.textContent.trim()} (${getComputedStyle(e).textTransform}) ${Math.round(r.width)}x${Math.round(r.height)}`;
})));
log('crew cells', await p.evaluate(() => [...document.querySelectorAll('main tbody tr')].filter((tr) => tr.offsetParent).map((tr) => {
  const cells = [...tr.querySelectorAll('td')];
  const doc = tr.textContent.match(/Sİ-\d+/)?.[0] ?? '?';
  const crew = cells.find((td) => /nəfər|Quliyev|Hüseynov/.test(td.textContent));
  if (!crew) return `${doc}: <no crew cell text>`;
  const r = crew.getBoundingClientRect();
  return `${doc}: ${crew.textContent.replace(/\s+/g, ' ').trim()} | ${Math.round(r.width)}x${Math.round(r.height)}`;
})));
log('cards (390)', await p.evaluate(() => [...document.querySelectorAll('main li, main article')].filter((e) => e.offsetParent && /Sİ-\d+/.test(e.textContent) && /nəfər/.test(e.textContent)).slice(0, 40).map((e) => e.textContent.replace(/\s+/g, ' ').trim().slice(0, 200))));
log('overflow', await overflow(p));

// Search by the «+» crew form.
const search = p.locator('main input[placeholder^="axtar"]').first();
if (await search.count()) {
  await search.fill('+ Göylərdən');
  await p.waitForTimeout(900);
  log('search «+ Göylərdən» rows', await p.evaluate(() => [...new Set([...document.querySelectorAll('main')].flatMap((m) => m.textContent.match(/Sİ-\d+/g) ?? []))]));
  await search.fill('');
  await p.waitForTimeout(700);
}

// The grouped detail line: open every split row's detail until one shows it.
const docs = await p.evaluate(() => [...document.querySelectorAll('main tbody tr, main li')].filter((tr) => tr.offsetParent && /÷/.test(tr.textContent)).map((tr) => tr.textContent.match(/Sİ-\d+/)?.[0]).filter(Boolean));
log('split rows', docs);
for (const doc of docs.slice(0, 2)) {
  await p.getByText(doc, { exact: true }).first().click();
  await p.waitForTimeout(1000);
  await dump(p, `detail ${doc}`, '[role=dialog]');
  log(`detail ${doc} grouped`, await p.evaluate(() => {
    const e = [...document.querySelectorAll('[role=dialog] span')].find((x) => /bölünüb|split over/.test(x.textContent));
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return `${e.textContent.trim()} | ${Math.round(r.width)}x${Math.round(r.height)}`;
  }));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(500);
}

// Complete / cancel meta lines of the first pending row that offers them.
for (const action of ['Tamamla', 'Səhər planını ləğv et']) {
  const btn =
    action === 'Tamamla'
      ? p.locator('main').getByRole('button', { name: /^Tamamla/ }).first()
      : p.locator(`main button[title^="${action}"]`).first();
  if (!(await btn.count())) {
    log(`${action}`, 'no button');
    continue;
  }
  await btn.click();
  await p.waitForTimeout(1000);
  log(`${action} meta`, await p.evaluate(() => {
    const dlg = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].at(-1);
    if (!dlg) return null;
    const e = [...dlg.querySelectorAll('*')].find((x) => x.children.length === 0 && /Sİ-\d+ · /.test(x.textContent));
    if (!e) return dlg.textContent.slice(0, 200);
    const r = e.getBoundingClientRect();
    return `${e.textContent.trim()} | ${Math.round(r.width)}x${Math.round(r.height)}`;
  }));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(600);
}

// The fw file from «İxrac».
const exp = p.getByRole('button', { name: 'İxrac', exact: true }).first();
if (await exp.count()) {
  await exp.click();
  await p.waitForTimeout(900);
  const d = p.getByRole('dialog', { name: 'Hesabat ixracı' });
  await d.locator('select').selectOption('fw');
  await p.waitForTimeout(800);
  const [dl] = await Promise.all([p.waitForEvent('download'), d.getByRole('button', { name: 'İxrac et' }).click()]);
  const lines = readFileSync(await dl.path(), 'utf8').replace(/^﻿/, '').split('\r\n');
  log('fw file rows', lines.length - 1);
  log('fw header', lines[0]);
  for (const l of lines.filter((x) => /Sİ-0(08|09|10|13|32)"/.test(x))) console.log(`  ${l}`);
} else log('İxrac', 'no button');
await browser.close();
