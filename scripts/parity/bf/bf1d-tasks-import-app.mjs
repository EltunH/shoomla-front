// Group BF1x slice BF1d: the builder's own live run of the Əməliyyatlar «İmport» / «İxrac» on the app
// (http://localhost:5173, MSW mock), row by row against the prototype run `out/bf1b-tasks-proto-1280.txt` (same paste,
// then the app's own rows: a norm of 0, the export's observation text). Each step in a fresh context; nothing here edits
// a repo file.
// Usage: node scripts/parity/bf/bf1d-tasks-import-app.mjs [width] [step regex]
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
// The prototype run's paste (bf1b-tasks-proto-1280.txt «I preview» textarea), plus the app's own checks (Q236 a,
// Q644 a).
const PASTE = [
  'Ad;Vahid;Norma (adambaşı/gün)',
  'Köklərin açılması;cərgə;8',
  'Qış budaması;ağac;40',
  'X;cərgə;',
  'Qış budaması;ağac;5',
  'Hərf BF;ağac;abc',
  'Mənfi BF;ağac;-2',
  'Vahidsiz BF;;3',
  'Qutu BF;qutu;1,5',
  'Normasız BF;ağac;',
  ';;',
  `${'U'.repeat(91)};ağac;`,
  'Dərmanlama;ağac;9',
  'Sıfır BF;cərgə;0',
  'Müşahidə BF;müşahidə (kəmiyyətsiz);',
].join('\n');
const TEMPLATE = await readFile(
  new URL('../../../sources/import-sablonlar/6-emeliyyat-novleri.csv', import.meta.url),
  'utf8',
);

const page = async (email, farm) => {
  const { page: p } = await open(browser, { email, width, init: WRAP });
  if (farm) await pickFarm(p, farm);
  await go(p, '/registry/tasks');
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
const paste = async (p, text) => {
  await p.getByRole('button', { name: 'İmport' }).click();
  await wait(p, 500);
  await dialog(p).getByRole('textbox').fill(text);
  return preview(p);
};
const exportFile = async (tag, p) => {
  const [download] = await Promise.all([
    p.waitForEvent('download'),
    p.getByRole('button', { name: 'İxrac' }).click(),
  ]);
  show(`${tag} file`, download.suggestedFilename());
  const text = await readFile(await download.path(), 'utf8');
  show(`${tag} bom`, text.startsWith('﻿'));
  text.split('\r\n').forEach((line) => show(`${tag} line`, line));
  show(`${tag} toast`, await toastAfter(p));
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
      await exportFile(`R ${email} E`, p);
      await p.context().close();
    }
  });

  await step('A Bütün bağlar', async () => {
    const p = await page('sahib@shoomla.az', 'Bütün bağlar');
    show('A buttons', await header(p));
    await exportFile('AE', p);
    await p.context().close();
  });

  await step('T template', async () => {
    const p = await page('sahib@shoomla.az');
    await p.getByRole('button', { name: 'İmport' }).click();
    await wait(p, 500);
    show('T empty box', await box(dialog(p)));
    show('T empty save', (await preview(p)).save);
    const [download] = await Promise.all([
      p.waitForEvent('download'),
      dialog(p).getByRole('button', { name: 'Nümunə şablon (CSV)' }).click(),
    ]);
    show('T file', download.suggestedFilename());
    show('T same as owner file', (await readFile(await download.path(), 'utf8')) === TEMPLATE);
    await p.context().close();
  });

  await step('I import edge paste', async () => {
    const p = await page('sahib@shoomla.az');
    const result = await paste(p, PASTE);
    const mapping = await dialog(p)
      .locator('select')
      .evaluateAll((list) => list.map((s) => `${s.labels[0]?.textContent}=${s.selectedOptions[0]?.textContent}`));
    show('I mapping', mapping);
    show('I counts', result.counts);
    result.rows.forEach((row) => show('I row', row));
    show('I save', result.save);
    show('I info', await dialog(p).locator('p').last().innerText());
    show('I box', await box(dialog(p)));
    show('I overflow', await overflow(p));
    await p.keyboard.press('Escape');
    await wait(p, 400);
    show('I after Escape dialogs', await p.locator('[role="dialog"]').count());
    await p.context().close();
  });

  await step('W write the template «cərgə» row + the prototype YENİ rows, then U the held one again', async () => {
    const p = await page('sahib@shoomla.az');
    const result = await paste(
      p,
      'Ad;Vahid;Norma (adambaşı/gün)\nKöklərin açılması;cərgə;8\nVahidsiz BF;;3\nKəsr BF;metr;1,5\nNormasız BF;cərgə;\nMüşahidə BF;müşahidə (kəmiyyətsiz);',
    );
    show('W counts', result.counts);
    result.rows.forEach((row) => show('W row', row));
    show('W save', result.save);
    await dialog(p).getByRole('button', { name: /^Yaz — / }).dblclick();
    show('W toast', await toastAfter(p));
    await wait(p, 900);
    show('W dialogs', await p.locator('[role="dialog"]').count());
    show(
      'W writes',
      (await logOf(p, 'POST /v1/imports/task-types')).filter((c) => c.includes('"dryRun":false')).length,
    );
    for (const name of ['Köklərin açılması', 'Vahidsiz BF', 'Kəsr BF', 'Normasız BF', 'Müşahidə BF']) {
      const row = p.locator('main tr, main li').filter({ hasText: name }).first();
      const text = (await row.innerText().catch(() => 'absent')).replace(/\s+/g, ' ');
      const norm = await row.locator('input').first().inputValue().catch(() => '-');
      show(`W list ${name}`, `${text} | norm input [${norm}]`);
    }
    // The prototype's U step: a held user task with its norm now filled (Q160 b: DƏYİŞİKSİZ, never filled).
    const again = await paste(p, 'Ad;Vahid;Norma (adambaşı/gün)\nNormasız BF;cərgə;12\nKöklərin açılması;cərgə;8');
    show('U counts', again.counts);
    again.rows.forEach((row) => show('U row', row));
    show('U save', again.save);
    await p.keyboard.press('Escape');
    await wait(p, 400);
    await exportFile('E after write', p);
    await p.context().close();
  });
} finally {
  await browser.close();
}
