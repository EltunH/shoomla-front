// Gate BF round 1, checker A: BF1 Materiallar «İmport» / «İxrac» live in the app. Roles (Sahib, Mühasib, Viewer,
// Menecer, Aqronom, «Bütün bağlar», teskilat@, archived farm), the template file, paste edge set, header switch off, write
// (double click, 500), Escape / outside click, export (file, Q640 a names, double click, 500).
// Usage: node scripts/parity/gates/bf/A-bf1-app.mjs [width=1280] [step regex]
import { readFile } from 'node:fs/promises';
import { box, dialog, go, open, overflow, pickFarm, show, toastAfter, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP, clearLog, logOf, setStubs } from '../ff/wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const step = async (tag, fn) => {
  if (only && !only.test(tag)) return;
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n').slice(0, 2).join(' | '));
  }
};
const PASTE = [
  'Ad;Vahid;Min qalıq;PHI (gün);Doza norması;Doza vahidi',
  'Yeni Dərman A;litr;0;14;300;ml/100L',
  'Yeni Dərman A2;LİTR;;;5;',
  'ab;ədəd;;;;',
  'a;ədəd;;;;',
  ';ədəd;;;;',
  'Doza XYZ;litr;;;5;xyz',
  'Min boşluq;kq; 7 ;;;',
  'Parsinka (stolba);ədəd;;;;',
  'Trellis post;ədəd;;;;',
  `${'U'.repeat(120)};ədəd;;;;`,
  `${'V'.repeat(121)};ədəd;;;;`,
].join('\n');

const browser = await launch();
const page = async (email, farm) => {
  const { page: p } = await open(browser, { email, width, init: WRAP });
  if (farm) await pickFarm(p, farm);
  await go(p, '/registry/materials');
  await wait(p, 700);
  return p;
};
const header = (p) =>
  p.locator('main header button:visible, main button:visible').evaluateAll((list) =>
    list.slice(0, 4).map((b) => {
      const r = b.getBoundingClientRect();
      return `${b.innerText.trim()}|${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.x)},${Math.round(r.y)}`;
    }),
  );
const preview = async (p) => {
  const d = dialog(p);
  await wait(p, 1200);
  const counts = await d.locator('span.tnum').first().innerText().catch(() => null);
  const rows = await d
    .locator('ul[aria-label="Önizləmə"] > li')
    .evaluateAll((list) => list.map((li) => [...li.children].map((c) => c.textContent.trim()).join(' ')));
  const save = d.getByRole('button', { name: /^Yaz — / });
  return { counts, rows, save: `${await save.innerText()} disabled=${await save.isDisabled()}` };
};
const download = async (p, name) => {
  const [file] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), p.getByRole('button', { name }).click()]);
  return { name: file.suggestedFilename(), text: await readFile(await file.path(), 'utf8') };
};

try {
  await step('H roles header', async () => {
    for (const [email, farm] of [
      ['sahib@shoomla.az'],
      ['muhasib@shoomla.az'],
      ['baxis@shoomla.az'],
      ['menecer@shoomla.az'],
      ['aqronom@shoomla.az'],
      ['sahib@shoomla.az', 'Bütün bağlar'],
      ['teskilat@shoomla.az'],
      ['sezonbaxis@shoomla.az'],
    ]) {
      const p = await page(email, farm);
      show(`H ${email}${farm ? ' ' + farm : ''}`, await header(p));
      show(`H overflow ${email}`, await overflow(p));
      await p.context().close();
    }
  });

  await step('Z archived farm', async () => {
    const p = await page('sahib@shoomla.az');
    await p.evaluate(async () => {
      const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/src/mocks/fixtures.ts'));
      const mod = await import(urls.at(-1) ?? '/src/mocks/fixtures.ts');
      mod.FARMS.find((farm) => farm.id === 'f1').status = 'ARCHIVED';
    });
    await pickFarm(p, 'Şamaxı');
    await pickFarm(p, 'Quba');
    await go(p, '/registry/materials');
    show('Z archived header', await header(p));
    await p.context().close();
  });

  await step('T template, paste edges, header switch', async () => {
    const p = await page('sahib@shoomla.az');
    await p.getByRole('button', { name: 'İmport' }).click();
    await wait(p, 500);
    const d = dialog(p);
    show('T dialog lines', (await d.innerText()).split('\n').map((t) => t.trim()).filter(Boolean));
    const tpl = await download(p, /Nümunə şablon/);
    show('T template', [tpl.name, JSON.stringify(tpl.text)]);
    await d.getByRole('textbox').fill(PASTE);
    const r = await preview(p);
    show('T counts', r.counts);
    r.rows.forEach((row) => show('T row', row));
    show('T save', r.save);
    show('T box / overflow', [await box(d), await overflow(p)]);
    const sw = d.getByRole('checkbox').first();
    show('T switch', [await sw.count(), await sw.isChecked().catch(() => 'n/a')]);
    if (await sw.count()) {
      await sw.click();
      const r2 = await preview(p);
      show('T switch off counts', r2.counts);
      show('T switch off first rows', r2.rows.slice(0, 3));
    }
    // Same text again: preview stable.
    await d.getByRole('textbox').fill('');
    const r3 = await preview(p);
    show('T empty again', [r3.counts, r3.save]);
    await p.mouse.click(5, 5);
    await wait(p, 500);
    show('T dialogs after outside click', await p.locator('[role="dialog"]').count());
    await p.context().close();
  });

  await step('W write dblclick, then 500', async () => {
    const p = await page('sahib@shoomla.az');
    await p.getByRole('button', { name: 'İmport' }).click();
    await wait(p, 500);
    await dialog(p).getByRole('textbox').fill('Ad;Vahid;Min qalıq;PHI (gün);Doza norması;Doza vahidi\nGate A Mat;litr;3;14;300;ml/100L');
    show('W preview', await preview(p));
    await clearLog(p);
    const save = dialog(p).getByRole('button', { name: /^Yaz — / });
    await save.dblclick();
    show('W busy after dblclick', [await save.isDisabled().catch(() => 'gone'), await save.getAttribute('aria-busy').catch(() => 'gone')]);
    show('W toast', await toastAfter(p));
    await wait(p, 900);
    show('W writes', (await logOf(p, 'POST /v1/imports/materials')).map((c) => c.slice(0, 300)));
    show('W row in list', (await p.locator('main').innerText()).match(/Gate A Mat[^\n]*(\n[^\n]*){0,4}/)?.[0]?.replace(/\n/g, ' | ') ?? 'none');
    // 500 on the real write
    await p.getByRole('button', { name: 'İmport' }).click();
    await wait(p, 500);
    await dialog(p).getByRole('textbox').fill('Ad;Vahid\nGate B Mat;litr');
    await preview(p);
    await setStubs(p, [{ method: 'POST', re: '/imports/materials', status: 500, body: { error: { code: 'INTERNAL', message: 'x' } } }]);
    await dialog(p).getByRole('button', { name: /^Yaz — / }).click();
    show('W 500 toast', await toastAfter(p));
    await wait(p, 500);
    show('W 500 dialogs / save', [await p.locator('[role="dialog"]').count(), await dialog(p).getByRole('button', { name: /^Yaz — / }).isEnabled().catch(() => 'gone')]);
    await setStubs(p, []);
    await p.context().close();
  });

  await step('E export, dblclick, 500', async () => {
    const p = await page('sahib@shoomla.az');
    await clearLog(p);
    const f = await download(p, 'İxrac');
    show('E file', f.name);
    f.text.split('\r\n').forEach((line) => show('E line', line));
    show('E toast', await toastAfter(p));
    await wait(p, 3500);
    await clearLog(p);
    await p.getByRole('button', { name: 'İxrac' }).dblclick();
    await wait(p, 1500);
    show('E dblclick reads', await logOf(p, 'materials.*export|export.*materials'));
    await wait(p, 3500);
    await setStubs(p, [{ method: 'GET', re: 'export', status: 500, body: { error: { code: 'INTERNAL', message: 'x' } } }]);
    await p.getByRole('button', { name: 'İxrac' }).click();
    show('E 500 toast', await toastAfter(p));
    await setStubs(p, []);
    await p.context().close();
  });

  await step('X export «Bütün bağlar» and Viewer', async () => {
    const p = await page('sahib@shoomla.az', 'Bütün bağlar');
    await clearLog(p);
    const f = await download(p, 'İxrac');
    show('X file / lines', [f.name, f.text.split('\r\n').length]);
    show('X head', f.text.split('\r\n').slice(0, 3));
    show('X request', await logOf(p, 'export'));
    await p.context().close();
    const v = await page('baxis@shoomla.az');
    const g = await download(v, 'İxrac');
    show('X viewer file / lines', [g.name, g.text.split('\r\n').length]);
    await v.context().close();
  });
} finally {
  await browser.close();
}
