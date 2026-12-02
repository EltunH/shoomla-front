// Gate BF1x round 1 (checker): app edge set for the catalogue imports / exports of «Günəmuzd kateqoriyaları»
// (workers), «Sortlar» (varieties), «Əməliyyatlar» (tasks). Read only: writes go only to the page's own MSW mock.
// Usage: timeout 280 node scripts/parity/gates/bf1x/G-app.mjs <workers|varieties|tasks> [width] [step regex]
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { box, dialog, go, open, overflow, pickFarm, show, toastAfter, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP, logOf, setStubs, clearLog } from '../ff/wrap.mjs';

const tab = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const only = process.argv[4] ? new RegExp(process.argv[4]) : null;
const ROUTE = { workers: 'worker-categories', varieties: 'varieties', tasks: 'task-types' }[tab];
if (!ROUTE) throw new Error('tab must be workers | varieties | tasks');
const EXPORT_RE = `/v1/${ROUTE}/export`;
const IMPORT_RE = `/v1/imports/${ROUTE}`;

const EDGE = {
  workers: [
    'Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün',
    'Dəqiq BF;22,555;',
    'Böyük BF;1000001;',
    'Sıfır BF;0;',
    'Qadın kəsr BF;10;0,5',
    'Qadın hərf BF;10;abc',
    '  Boşluq BF  ;10;',
    '=Formula BF;10;',
    `${'U'.repeat(120)};10;`,
    `${'V'.repeat(121)};10;`,
    'HƏMYƏLİDƏN GƏLƏNLƏR;10;',
    'İşçi BF;10;',
    'işçi bf;12;',
    'Qadın böyük BF;10;1000001',
    'Mənfi sıfır BF;-0;',
    'Boşluqlu rəqəm BF; 12 ;',
  ],
  varieties: [
    'Sort adı;Məhsul;Yetişmə;Saxlama',
    'Ay BF;Alma;İYUN;5 AY',
    'Yay sonu BF;alma;yay sonu;4 - 6',
    'Sıfır saxlama BF;Alma;;0',
    'Kəsr saxlama BF;Alma;;5.5',
    'Çox saxlama BF;Alma;;40000',
    'Heyva BF;Heyva;;',
    'Golden Delicious;Nar;;',
    'GOLDEN DELICIOUS;Alma;;',
    'Qala BF;Alma;;',
    'Qala BF;Nar;;',
    'Dekabr BF;Alma;Dekabr;',
    'Mart BF;Alma;Mart;',
    'Aralıq ay BF;Alma;;4-6 ay',
  ],
  tasks: [
    'Ad;Vahid;Norma (adambaşı/gün)',
    'Hərf vahid BF;LİTR;2',
    'Böyük cərgə BF;CƏRGƏ;2',
    'Müşahidə norma BF;müşahidə (kəmiyyətsiz);5',
    'Çox kəsr BF;cərgə;1,2345',
    'Çox böyük BF;cərgə;99999999',
    'Ədəd BF;əd;',
    'Ədəd tam BF;ədəd;',
    'Spraying;cərgə;',
    'DƏRMANLAMA;cərgə;',
    'Scouting;;',
    'Söndürülmüş vahid BF;Bağlama;',
    'Qısa ad vahid BF;ağ;',
  ],
}[tab];

const browser = await launch();
const step = async (tag, fn) => {
  if (only && !only.test(tag)) return;
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const page = async (email, farm) => {
  const { page: p, log } = await open(browser, { email, width, init: WRAP });
  if (farm) await pickFarm(p, farm);
  await go(p, `/registry/${tab}`);
  await wait(p, 700);
  return { p, log };
};
const header = (p) =>
  p.locator('main button:visible').evaluateAll((list) =>
    list.slice(0, 3).map((b) => `${b.innerText.trim()}|${b.title}`),
  );
const farmName = (p) =>
  p.locator('header button').first().innerText().catch(() => '?');
const preview = async (p, ms = 1300) => {
  const d = dialog(p);
  await wait(p, ms);
  const counts = await d.locator('span.tnum').first().innerText().catch(() => null);
  const rows = await d
    .locator('ul[aria-label="Önizləmə"] > li')
    .evaluateAll((list) => list.map((li) => [...li.children].map((c) => c.textContent.trim()).join(' ')));
  const save = d.getByRole('button', { name: /^Yaz — / });
  const alert = counts ? [] : [(await d.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(-420)];
  return { counts, rows, alert, save: `${await save.innerText()} disabled=${await save.isDisabled()}` };
};
const openImport = async (p) => {
  await p.getByRole('button', { name: 'İmport' }).click();
  await wait(p, 500);
};
const paste = (p, text) => dialog(p).getByRole('textbox').first().fill(text);
const printPreview = (tag, r) => {
  show(`${tag} counts`, r.counts);
  r.rows.forEach((row) => show(`${tag} row`, row));
  show(`${tag} save`, r.save);
  if (r.alert.length) show(`${tag} alert`, r.alert);
};
const exportText = async (p) => {
  const [download] = await Promise.all([
    p.waitForEvent('download', { timeout: 8000 }),
    p.getByRole('button', { name: 'İxrac' }).click(),
  ]);
  const text = await readFile(await download.path(), 'utf8');
  return { name: download.suggestedFilename(), text };
};

try {
  await step('ROLES', async () => {
    for (const email of [
      'menecer@shoomla.az',
      'aqronom@shoomla.az',
      'operator@shoomla.az',
      'teskilat@shoomla.az',
      'sezonbaxis@shoomla.az',
      'yeni@shoomla.az',
      'bos@shoomla.az',
    ]) {
      const { p } = await page(email);
      show(`ROLES ${email} farm`, await farmName(p));
      show(`ROLES ${email} url`, p.url());
      show(`ROLES ${email} buttons`, await header(p));
      try {
        const { name, text } = await exportText(p);
        const lines = text.split('\r\n').filter(Boolean);
        show(`ROLES ${email} file`, `${name} lines=${lines.length}`);
        lines.slice(0, 3).forEach((line) => show(`ROLES ${email} line`, line));
      } catch (e) {
        show(`ROLES ${email} export`, String(e).split('\n')[0]);
      }
      show(`ROLES ${email} toast`, await toastAfter(p));
      await p.context().close();
    }
  });

  await step('TESK one farm', async () => {
    const { p } = await page('teskilat@shoomla.az', 'Sezon Bağı');
    show('TESK farm', await farmName(p));
    show('TESK buttons', await header(p));
    await p.context().close();
  });

  await step('EDGE paste', async () => {
    const { p } = await page('sahib@shoomla.az');
    await openImport(p);
    await paste(p, EDGE.join('\n'));
    printPreview('EDGE', await preview(p, 1800));
    await p.context().close();
  });

  await step('EMPTY header only / blank / header switch / remap / outside click', async () => {
    const { p } = await page('sahib@shoomla.az');
    await openImport(p);
    await paste(p, EDGE[0]);
    printPreview('HDRONLY', await preview(p));
    await paste(p, '   \n\n');
    printPreview('BLANK', await preview(p));
    await paste(p, EDGE.slice(0, 3).join('\n'));
    await dialog(p).getByRole('switch').click();
    await wait(p, 300);
    show(
      'HDROFF mapping',
      await dialog(p)
        .locator('select')
        .evaluateAll((list) => list.map((s) => `${s.labels[0]?.textContent}=${s.selectedOptions[0]?.textContent}`)),
    );
    printPreview('HDROFF', await preview(p));
    await dialog(p).getByRole('switch').click();
    await wait(p, 300);
    // Remap: the name to column 2.
    await dialog(p).locator('select').first().selectOption({ index: 2 });
    printPreview('REMAP', await preview(p));
    show('REMAP box', await box(dialog(p)));
    await p.mouse.click(5, 5);
    await wait(p, 500);
    show('OUTSIDE dialogs', await p.locator('[role="dialog"]').count());
    // Tab separated (an Excel paste).
    await openImport(p);
    await paste(p, EDGE.slice(0, 3).map((l) => l.replaceAll(';', '\t')).join('\n'));
    printPreview('TSV', await preview(p));
    await p.keyboard.press('Escape');
    await wait(p, 400);
    // A file pick: the owner template file.
    await openImport(p);
    const file = {
      workers: '3-gunemuzd-kateqoriyalari.csv',
      varieties: '5-sortlar.csv',
      tasks: '6-emeliyyat-novleri.csv',
    }[tab];
    await dialog(p)
      .locator('input[type="file"]')
      .setInputFiles(fileURLToPath(new URL(`../../../../sources/import-sablonlar/${file}`, import.meta.url)));
    printPreview('FILE', await preview(p, 1800));
    await p.context().close();
  });

  await step('FAIL dry run 500 / save 500 / save 409 / 422 IM-format / double click', async () => {
    const { p } = await page('sahib@shoomla.az');
    await openImport(p);
    await setStubs(p, [{ method: 'POST', re: IMPORT_RE, status: 500, body: { error: { code: 'INTERNAL', message: 'x' } } }]);
    await paste(p, EDGE.slice(0, 2).join('\n'));
    printPreview('DRY500', await preview(p));
    await setStubs(p, [
      {
        method: 'POST',
        re: IMPORT_RE,
        status: 422,
        body: { error: { code: 'VALIDATION', message: 'x', rule: 'IM-format', details: { errors: [{ line: 3, message: 'x' }] } } },
      },
    ]);
    await paste(p, `${EDGE.slice(0, 2).join('\n')}\n`);
    printPreview('DRY422F', await preview(p));
    await setStubs(p, []);
    const ok = { workers: 'Yaxşı BF;10;', varieties: 'Yaxşı BF;Alma;;', tasks: 'Yaxşı BF;cərgə;' }[tab];
    await paste(p, `${EDGE[0]}\n${ok}`);
    printPreview('OK', await preview(p));
    for (const [tag, status] of [
      ['SAVE500', 500],
      ['SAVE409', 409],
    ]) {
      await setStubs(p, [{ method: 'POST', re: IMPORT_RE, status, body: { error: { code: status === 409 ? 'CONFLICT' : 'INTERNAL', message: 'x' } } }]);
      await dialog(p).getByRole('button', { name: /^Yaz — / }).click();
      show(`${tag} toast`, await toastAfter(p));
      await wait(p, 500);
      show(`${tag} dialogs`, await p.locator('[role="dialog"]').count());
      await setStubs(p, []);
      await paste(p, `${EDGE[0]}
${ok}
`);
      printPreview(`${tag} after`, await preview(p, 1800));
    }
    await clearLog(p);
    await dialog(p).getByRole('button', { name: /^Yaz — / }).dblclick();
    show('DBL busy right after', await dialog(p).getByRole('button', { name: /^Yaz — / }).getAttribute('aria-busy').catch(() => 'gone'));
    show('DBL toast', await toastAfter(p));
    await wait(p, 900);
    show('DBL writes', (await logOf(p, `POST ${IMPORT_RE}`)).filter((c) => c.includes('"dryRun":false')).length);
    // Export: double click = one request; 500 = toast, no file.
    await clearLog(p);
    const downloads = [];
    p.on('download', (d) => downloads.push(d.suggestedFilename()));
    await p.getByRole('button', { name: 'İxrac' }).dblclick();
    await wait(p, 1200);
    show('EXPDBL requests', (await logOf(p, `GET ${EXPORT_RE}`)).length);
    show('EXPDBL downloads', downloads.length);
    await setStubs(p, [{ method: 'GET', re: EXPORT_RE, status: 500, body: { error: { code: 'INTERNAL', message: 'x' } } }]);
    downloads.length = 0;
    await p.getByRole('button', { name: 'İxrac' }).click();
    show('EXP500 toast', await toastAfter(p));
    await wait(p, 600);
    show('EXP500 downloads', downloads.length);
    await p.context().close();
  });

  await step('MANY rows', async () => {
    const { p } = await page('sahib@shoomla.az');
    await openImport(p);
    const row = {
      workers: (i) => `Çox BF ${i};${10 + (i % 5)};`,
      varieties: (i) => `Çox BF ${i};Alma;Payız;3`,
      tasks: (i) => `Çox BF ${i};cərgə;${1 + (i % 3)}`,
    }[tab];
    const lines = [EDGE[0], ...Array.from({ length: 300 }, (_, i) => row(i + 1))];
    lines.splice(150, 0, { workers: 'X;10;', varieties: 'X;Alma;;', tasks: 'X;cərgə;' }[tab]);
    await paste(p, lines.join('\n'));
    const r = await preview(p, 2500);
    show('MANY counts', r.counts);
    show('MANY listed', r.rows.length);
    show('MANY first/last', [r.rows[0], r.rows.at(-1)]);
    show('MANY save', r.save);
    show('MANY box', await box(dialog(p)));
    show('MANY overflow', await overflow(p));
    await p.context().close();
  });

  await step('RT export read back', async () => {
    const { p } = await page('sahib@shoomla.az');
    const { text } = await exportText(p);
    await wait(p, 600);
    await openImport(p);
    await paste(p, text.replace(/^﻿/, '').replaceAll('"', ''));
    printPreview('RT', await preview(p, 1800));
    await p.context().close();
    const { p: q } = await page('sahib@shoomla.az', 'Şamaxı Bağı');
    const back = await exportText(q);
    await wait(q, 600);
    await openImport(q);
    await paste(q, back.text.replace(/^﻿/, '').replaceAll('"', ''));
    printPreview('RT2 Şamaxı', await preview(q, 1800));
    await q.context().close();
  });
} finally {
  await browser.close();
}
