// S3 group FC, slice FC3: the app's finance export files `fin`, `maya`, `mayaiz` (and `audit`) on http://localhost:5173
// (docs/inventory/drafts/finance-exports-fc3.md behaviour table B-1 .. B-16). MSW state lives per page load.
// Usage: node scripts/parity/s3-fc/fc3-app.mjs [width] [files|allfarms|roles]
//   files     B-1 .. B-6, B-15: initial type per tab, hints, the three files, audit need text, Escape, drawer size
//   allfarms  B-7, B-8: «Bütün bağlar» hints and files (Bağ column)
//   roles     B-9 .. B-12: Mühasib, Baxış, Operator types, yeni@ (Test Bağı) zero rows
import { readFileSync } from 'node:fs';
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'files';
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const drawer = (p) => p.getByRole('dialog', { name: 'Hesabat ixracı' });
const typeSel = (p) => drawer(p).getByRole('combobox', { name: 'Hesabat tipi' });
const hint = (p) =>
  drawer(p)
    .innerText()
    .then((t) => t.split('\n').find((x) => / sətir\. «İxrac et»/.test(x) || /gözlənilir/.test(x)) ?? null);
const toasts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
const openExport = async (p) => {
  await p.getByRole('button', { name: 'İxrac', exact: true }).first().click();
  await wait(p, 900);
};
const farmSwitch = async (p, name) => {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 900);
};
async function download(p) {
  const [dl] = await Promise.all([
    p.waitForEvent('download', { timeout: 5000 }).catch(() => null),
    drawer(p).getByRole('button', { name: 'İxrac et', exact: true }).click(),
  ]);
  await wait(p, 300);
  const t = await toasts(p);
  if (!dl) return { file: null, toasts: t };
  const text = readFileSync(await dl.path(), 'utf8');
  const lines = text.split('\r\n');
  return {
    name: dl.suggestedFilename(),
    bom: text.charCodeAt(0) === 0xfeff,
    rows: lines.length - 1,
    head: lines[0].replace('﻿', ''),
    first: lines.slice(1, 4),
    toasts: t,
    drawerOpen: await drawer(p).isVisible(),
  };
}

try {
  if (part === 'files') {
    for (const [tab, label] of [
      ['', 'Gəlir'],
      ['opex', 'Məsrəf'],
      ['cash', 'Kassa'],
      ['capex', 'Sərmayə'],
      ['cost-price', 'Maya'],
      ['shipments', 'Göndərmələr'],
      ['storage-lots', 'Saxlama lotları'],
    ]) {
      await step(`B-1 ${label}`, async () => {
        const p = await openApp(browser, `/finance${tab ? `?tab=${tab}` : ''}`, width);
        await wait(p, 900);
        await openExport(p);
        show(`B-1 ${label} initial`, { value: await typeSel(p).inputValue(), hint: await hint(p) });
        if (label === 'Gəlir') {
          const box = await drawer(p).boundingBox();
          show('B-15 drawer', { box: `${Math.round(box.width)}x${Math.round(box.height)}`, scrollWidth: await p.evaluate(() => document.documentElement.scrollWidth) });
          await p.keyboard.press('Escape');
          await wait(p);
          show('B-15 Escape keeps it', await drawer(p).isVisible());
          for (const v of ['maya', 'mayaiz', 'audit', 'fin']) {
            await typeSel(p).selectOption(v);
            await wait(p, 700);
            show(`B-3 hint ${v}`, {
              hint: await hint(p),
              disabled: await drawer(p).getByRole('button', { name: 'İxrac et', exact: true }).isDisabled(),
            });
          }
          show('B-4 fin file', await download(p));
        }
        if (label === 'Maya') {
          show('B-5 maya file', await download(p));
          await openExport(p);
          await typeSel(p).selectOption('mayaiz');
          await wait(p, 700);
          show('B-5 mayaiz file', await download(p));
        }
        await p.context().close();
      });
    }
  }

  if (part === 'allfarms') {
    const p = await openApp(browser, '/finance', width);
    await wait(p, 900);
    await farmSwitch(p, 'Bütün bağlar');
    for (const v of ['fin', 'maya', 'mayaiz']) {
      await step(`B-7/8 ${v}`, async () => {
        await openExport(p);
        await typeSel(p).selectOption(v);
        await wait(p, 700);
        show(`B-7/8 ${v} hint`, await hint(p));
        const f = await download(p);
        show(`B-7/8 ${v} file`, { ...f, first: f.first?.slice(0, 2) });
      });
    }
    await p.context().close();
  }

  if (part === 'roles') {
    for (const [who, email] of [
      ['Mühasib', 'muhasib@shoomla.az'],
      ['Baxış', 'baxis@shoomla.az'],
      ['yeni', 'yeni@shoomla.az'],
    ]) {
      await step(`B-9 ${who}`, async () => {
        const p = await openApp(browser, '/finance', width, 900, email);
        await wait(p, 900);
        await openExport(p);
        show(`B-9 ${who} options`, await typeSel(p).locator('option').evaluateAll((o) => o.map((x) => x.value)));
        show(`B-9 ${who} hint`, await hint(p));
        const f = await download(p);
        show(`B-9 ${who} file`, { name: f.name, rows: f.rows, head: f.head, toasts: f.toasts });
        await p.context().close();
      });
    }
    await step('B-11 Operator', async () => {
      const p = await openApp(browser, '/field-work', width, 900, 'operator@shoomla.az');
      await wait(p, 900);
      await openExport(p);
      show('B-11 Operator options', await typeSel(p).locator('option').evaluateAll((o) => o.map((x) => x.value)));
      await p.context().close();
    });
  }
} finally {
  await browser.close();
}
