// Group BF slice BF1: the builder's own live run of the Materiallar «İmport» / «İxrac» on the app (http://localhost:5173,
// MSW mock), row by row against the prototype run `bf1-materials-import-proto-*.txt` (same paste). Each step in a fresh
// context; nothing here edits a repo file. Usage: node scripts/parity/bf/bf1-materials-import-app.mjs [width] [step regex]
import { readFile } from 'node:fs/promises';
import { box, dialog, go, open, overflow, pickFarm, show, toastAfter, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { WRAP, logOf } from '../gates/ff/wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const browser = await launch();
const step = async (tag, fn) => {
  if (only && !only.test(tag)) return;
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const PASTE = [
  'Ad;Vahid;Min qalıq;PHI (gün);Doza norması;Doza vahidi',
  'Bordo qarışığı;litr;20;14;300;ml/100L',
  'Damcı borusu 16mm;metr;500;;;',
  'X;ədəd;;;;',
  'Bordo qarışığı;litr;5;;;',
  'Yeni Dərman BF;qutu;abc;;;',
  'Mənfi BF;ədəd;-3;;;',
  'Onluq BF;kq;2,5;7;1,5;g/100L',
  'Vahidsiz BF;;;;;',
  `${'U'.repeat(91)};ədəd;;;;`,
  'karbamid;kq;10;;;',
].join('\n');
const TEMPLATE = (await readFile(new URL('../../../sources/import-sablonlar/4-materiallar.csv', import.meta.url), 'utf8'));

const page = async (email, farm) => {
  const { page: p } = await open(browser, { email, width, init: WRAP });
  if (farm) await pickFarm(p, farm);
  await go(p, '/registry/materials');
  await wait(p, 700);
  return p;
};
const header = (p) =>
  p.locator('main button:visible').evaluateAll((list) =>
    list.slice(0, 4).map((b) => `${b.innerText.trim()}|${b.title}`),
  );
const preview = async (p) => {
  const d = dialog(p);
  await wait(p, 1200);
  const counts = await d.locator('span.tnum').first().innerText().catch(() => null);
  const rows = await d
    .locator('ul[aria-label="Önizləmə"] > li')
    .evaluateAll((list) => list.map((li) => [...li.children].map((c) => c.textContent.trim()).join(' ')));
  const save = await d.getByRole('button', { name: /^Yaz — / });
  return { counts, rows, save: `${await save.innerText()} disabled=${await save.isDisabled()}` };
};

try {
  await step('H Sahib header', async () => {
    const p = await page('sahib@shoomla.az');
    show('H buttons', await header(p));
    show('H overflow', await overflow(p));
    await p.context().close();
  });

  await step('R read roles', async () => {
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az']) {
      const p = await page(email);
      show(`R ${email}`, await header(p));
      await p.context().close();
    }
  });

  await step('A Bütün bağlar', async () => {
    const p = await page('sahib@shoomla.az', 'Bütün bağlar');
    show('A buttons', await header(p));
    await p.context().close();
  });

  await step('I import edge paste', async () => {
    const p = await page('sahib@shoomla.az');
    await p.getByRole('button', { name: 'İmport' }).click();
    await wait(p, 500);
    show('I empty box', await box(dialog(p)));
    show('I empty save', (await preview(p)).save);
    await dialog(p).getByRole('textbox').fill(PASTE);
    const mapping = await dialog(p)
      .locator('select')
      .evaluateAll((list) => list.map((s) => `${s.labels[0]?.textContent}=${s.selectedOptions[0]?.textContent}`));
    show('I mapping', mapping);
    const result = await preview(p);
    show('I counts', result.counts);
    result.rows.forEach((row) => show('I row', row));
    show('I save', result.save);
    show('I box', await box(dialog(p)));
    show('I overflow', await overflow(p));
    await p.keyboard.press('Escape');
    await wait(p, 400);
    show('I after Escape dialogs', await p.locator('[role="dialog"]').count());
    await p.context().close();
  });

  await step('W write the owner template', async () => {
    const p = await page('sahib@shoomla.az');
    await p.getByRole('button', { name: 'İmport' }).click();
    await wait(p, 500);
    await dialog(p).getByRole('textbox').fill(TEMPLATE.replace(/^﻿/, ''));
    const result = await preview(p);
    show('W counts', result.counts);
    result.rows.forEach((row) => show('W row', row));
    show('W save', result.save);
    await dialog(p).getByRole('button', { name: /^Yaz — / }).dblclick();
    show('W toast', await toastAfter(p));
    await wait(p, 900);
    show('W dialogs', await p.locator('[role="dialog"]').count());
    show('W writes', (await logOf(p, 'POST /v1/imports/materials')).filter((c) => c.includes('"dryRun":false')).length);
    show('W list has row', await p.getByText('Damcı borusu 16mm').count());
    await p.context().close();
  });

  await step('E export', async () => {
    const p = await page('sahib@shoomla.az');
    const [download] = await Promise.all([
      p.waitForEvent('download'),
      p.getByRole('button', { name: 'İxrac' }).click(),
    ]);
    show('E file', download.suggestedFilename());
    const path = await download.path();
    const text = await readFile(path, 'utf8');
    text.split('\r\n').forEach((line) => show('E line', line));
    show('E toast', await toastAfter(p));
    await p.context().close();
  });

  await step('X export «Bütün bağlar»', async () => {
    const p = await page('sahib@shoomla.az', 'Bütün bağlar');
    const [download] = await Promise.all([
      p.waitForEvent('download'),
      p.getByRole('button', { name: 'İxrac' }).click(),
    ]);
    show('X file', download.suggestedFilename());
    show('X lines', (await readFile(await download.path(), 'utf8')).split('\r\n').length);
    await p.context().close();
  });
} finally {
  await browser.close();
}
