// S3 F1a3 own live run (docs/inventory/drafts/fieldwork-term-texts-f1a3.md): the field-work journal head cell, parcel
// filter, search input, the Sİ-010 split note and its grouped detail line (Quba), the same head / filter / search on
// Şamaxı Bağı («Parsel»), and the `fw` file header (Quba, Şamaxı): text + box of each element. Nothing is saved.
// Run before and after the change and diff the two outputs.
// Usage: node scripts/parity/s3-f1/term-fw-app.mjs [width] > out/term-fw-<tag>-<width>.txt
import { readFile } from 'node:fs/promises';
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const say = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const box = (p, selector) =>
  p.evaluate((selector) => {
    const e = [...document.querySelectorAll(selector)].find((x) => x.offsetParent);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    const text = e.placeholder || e.getAttribute('aria-label') || e.textContent.replace(/\s+/g, ' ').trim();
    return `${text.slice(0, 120)} | ${Math.round(r.width)}x${Math.round(r.height)}`;
  }, selector);
const head = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('th')].filter((x) => x.offsetParent).slice(0, 4).map((x) => {
      const r = x.getBoundingClientRect();
      return `${x.textContent.trim()} ${Math.round(r.width)}x${Math.round(r.height)}`;
    }),
  );
const file = async (p) => {
  await p.getByRole('button', { name: 'İxrac', exact: true }).click();
  const d = p.getByRole('dialog', { name: 'Hesabat ixracı' });
  await d.getByText(/ · \d+ sətir\./).waitFor();
  const [download] = await Promise.all([
    p.waitForEvent('download'),
    d.getByRole('button', { name: 'İxrac et' }).click(),
  ]);
  return (await readFile(await download.path(), 'utf8')).replace(/^﻿/, '').split('\r\n')[0];
};

const p = await openApp(browser, '/field-work', width, 900);
await p.waitForTimeout(1500);
const clear = p.getByRole('button', { name: 'Təmizlə' });
if (await clear.count()) await clear.first().click();
await p.waitForTimeout(1000);
say('Quba head', await head(p));
say('Quba filter', await box(p, 'main select'));
say('Quba search', await box(p, 'input[type=search][placeholder^="axtar:"]'));
say('Quba split note', await p.evaluate(() => {
  const row = [...document.querySelectorAll('tr')].find((x) => x.textContent.includes('Sİ-010'));
  const e = row && [...row.querySelectorAll('div')].find((x) => x.children.length === 0 && /÷/.test(x.textContent));
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return `${e.textContent.trim()} | ${Math.round(r.width)}x${Math.round(r.height)}`;
}));
await p.getByRole('button', { name: /Sİ-010/ }).first().click();
await p.getByRole('dialog').waitFor();
await p.waitForTimeout(600);
say('Quba grouped', await p.evaluate(() => {
  const e = [...document.querySelectorAll('[role=dialog] span')].find((x) => x.offsetParent && /bölünüb|split/.test(x.textContent));
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return `${e.textContent.trim()} | ${Math.round(r.width)}x${Math.round(r.height)}`;
}));
await p.keyboard.press('Escape');
await p.waitForTimeout(500);
say('Quba fw header', await file(p));
await p.waitForTimeout(800);
say('Quba overflowX', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));

await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
await p.getByText('Şamaxı Bağı', { exact: true }).last().click();
await p.waitForTimeout(1500);
say('Şamaxı head', await head(p));
say('Şamaxı filter', await box(p, 'main select'));
say('Şamaxı search', await box(p, 'input[type=search][placeholder^="axtar:"]'));
say('Şamaxı fw header', await file(p));
say('Şamaxı overflowX', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
await browser.close();
