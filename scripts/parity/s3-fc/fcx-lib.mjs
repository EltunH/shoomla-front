// Group FC pre-gate reader checks (fcx-*.mjs): helpers on top of the RS / RC ones (scripts/parity/s3-rs/rsx-lib.mjs:
// start, navTo, financeTab, pickFarm, dlg, lines, toasts, ...). A «RELOAD» line voids a run (the reload resets the MSW
// data): write the output outside the repo while a script runs, copy it into out/ afterwards.
// Usage (library): import { search, openRecord, fixDate, ... } from './fcx-lib.mjs'
import { readFileSync } from 'node:fs';
import { dlg, toasts, wait } from '../s3-rs/rsx-lib.mjs';

export * from '../s3-rs/rsx-lib.mjs';

/** One-line text of a locator. */
export const flat = (s) => s.replace(/\s+/g, ' ').trim();
/** Runs a step; a failure prints one line and the script goes on. */
export async function step(tag, fn) {
  try {
    await fn();
  } catch (e) {
    console.log(`${tag} FAILED: ${String(e).split('\n')[0]}`);
  }
}
/** The list search box of the current finance tab. */
export async function search(p, text) {
  await p.locator('main input[placeholder^="axtar"]').first().fill(text, { timeout: 8000 });
  await wait(p, 1000);
}
/** Rows of `main` (table rows or list items) that contain `text`, flattened. */
export const rowsWith = (p, text, max = 200) =>
  p.locator('main tr, main li').filter({ hasText: text }).evaluateAll((r, m) => r.map((x) => x.innerText.replace(/\s+/g, ' ').trim().slice(0, m)), max);
/** Opens the record detail «{doc} — ətraflı bax» (searches first when a search box is there). */
export async function openRecord(p, docNo, { find = true } = {}) {
  if (find && (await p.locator('main input[placeholder^="axtar"]').count())) await search(p, docNo);
  await p.getByRole('button', { name: `${docNo} — ətraflı bax` }).first().click();
  await wait(p, 900);
}
/** In the open record detail: types the date, «Tarixi saxla», returns the toasts; closes the detail. */
export async function fixDate(p, value) {
  await dlg(p).locator('input[type=date]').fill(value);
  await wait(p, 400);
  const save = dlg(p).getByRole('button', { name: 'Tarixi saxla' });
  if (!(await save.count()) || (await save.isDisabled())) {
    const err = await dlg(p).innerText();
    await dlg(p).getByRole('button', { name: 'Bağla' }).last().click();
    await wait(p, 400);
    return { refused: err.split('\n').filter((x) => /Dövr|gec ola/.test(x)) };
  }
  await save.click();
  await wait(p, 1300);
  const t = await toasts(p);
  await dlg(p).getByRole('button', { name: 'Bağla' }).last().click();
  await wait(p, 500);
  return t;
}
/** The export drawer from the page header: picks `type`, reads the hint, downloads, returns the rows. */
export async function exportRows(p, type) {
  await p.getByRole('button', { name: 'İxrac', exact: true }).first().click();
  await wait(p, 900);
  const drawer = p.getByRole('dialog', { name: 'Hesabat ixracı' });
  const sel = drawer.getByRole('combobox', { name: 'Hesabat tipi' });
  const options = await sel.locator('option').evaluateAll((o) => o.map((x) => x.value));
  if (!options.includes(type)) {
    await p.keyboard.press('Escape');
    await wait(p, 300);
    await p.getByRole('button', { name: /Bağla|Ləğv/ }).last().click().catch(() => {});
    return { options, missing: type };
  }
  await sel.selectOption(type);
  await wait(p, 900);
  const hint = (await drawer.innerText()).split('\n').find((x) => / sətir\. «İxrac et»/.test(x)) ?? null;
  const [dl] = await Promise.all([
    p.waitForEvent('download', { timeout: 6000 }).catch(() => null),
    drawer.getByRole('button', { name: 'İxrac et', exact: true }).click(),
  ]);
  await wait(p, 400);
  if (!dl) return { options, hint, file: null };
  const lines = readFileSync(await dl.path(), 'utf8').replace('﻿', '').split('\r\n');
  return { options, hint, head: lines[0], rows: lines.slice(1) };
}
