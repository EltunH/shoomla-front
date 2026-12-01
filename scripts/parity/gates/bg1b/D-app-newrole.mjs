// Gate BG1b round 1, checker D: «Yeni rol», the created role's modal, used note, «Rolu sil» (RE3, RS3b J-13 .. J-19).
// sahib@, /registry/users, Quba Bağı; one page (the mock store lives in the page).
// Usage: node scripts/parity/gates/bg1b/D-app-newrole.mjs [width]
import { openApp } from '../../proto.mjs';
import { start, show, wait, pickFarm, watch, toastsOf, topDialog, overflow } from './D-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await start();
const page = await openApp(browser, '/registry/users', width);
const bad = []; const reqs = [];
watch(page, bad, reqs);
const th = () => page.evaluate(() => [...document.querySelectorAll('table[aria-label="Rol – icazə matrisi"] thead th')].map((t) => t.innerText.trim()));
const col = (name) => page.evaluate((name) => {
  const t = document.querySelector('table[aria-label="Rol – icazə matrisi"]');
  const i = [...t.querySelectorAll('thead th')].findIndex((h) => h.innerText.trim().toLowerCase() === name.toLowerCase());
  return i < 0 ? null : [...t.querySelectorAll('tbody tr')].map((r) => r.children[i].innerText.trim()).join('');
}, name);
try {
  await pickFarm(page, 'Quba Bağı');
  await page.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor({ timeout: 10000 });
  await page.getByRole('button', { name: 'Yeni rol', exact: true }).click();
  await wait(page, 500);
  show('N1 form', await topDialog(page));
  const input = page.getByLabel(/^Rol adı/);
  const add = page.getByRole('dialog').getByRole('button', { name: 'Əlavə et' });
  for (const v of ['', 'a', ' ', ' a ', 'ab', ' ab ']) {
    await input.fill(v);
    show(`N2 «${v}» Əlavə et`, await add.evaluate((b) => `disabled=${b.disabled} ${getComputedStyle(b).backgroundColor} ${getComputedStyle(b).cursor}`));
  }
  await input.fill('x'.repeat(130));
  show('N3 130 typed -> length', (await input.inputValue()).length);
  for (const v of ['aqronom', 'SAHIB', 'Operator-(briqadir)', 'Operator (briqadir)', 'mühasib', 'Menecer', 'baxis', 'MENECER ']) {
    await input.fill(v);
    const n = reqs.length;
    await add.click();
    await wait(page, 800);
    const d = await topDialog(page);
    show(`N4 «${v}»`, { open: !!d && d.name !== null, errors: d?.errors, text: d?.text?.filter((t) => /artıq|xəta|icazə/i.test(t)), posts: reqs.slice(n), toasts: await toastsOf(page) });
  }
  await page.keyboard.press('Escape'); await wait(page, 300);
  show('N5 after Escape open', (await page.getByRole('dialog').count()) > 0);
  await page.mouse.click(3, 3); await wait(page, 300);
  show('N5 after outside open', (await page.getByRole('dialog').count()) > 0);
  await input.fill(' QA D Rol ');
  let n = reqs.length;
  await add.dblclick();
  await wait(page, 1200);
  show('N6 create posts', reqs.slice(n));
  show('N6 toasts / dialog open', [await toastsOf(page), await page.getByRole('dialog').count()]);
  show('N6 columns', await th());
  show('N6 new column', await col('QA D Rol'));
  show('N6 overflow', await overflow(page));
  // the new role's modal
  await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: QA D Rol' }).click();
  await wait(page, 600);
  const m = page.getByRole('dialog', { name: 'Rol icazələri — QA D Rol' });
  show('N7 modal levels', await m.evaluate((d) => [...d.querySelectorAll('[role="group"]')].map((g) => `${g.getAttribute('aria-label')}=${g.querySelector('[aria-pressed="true"]')?.innerText}`)));
  show('N7 switches', await m.evaluate((d) => [...d.querySelectorAll('[role="switch"]')].map((s) => `${s.getAttribute('aria-label')}=${s.getAttribute('aria-checked')}${s.disabled ? ' locked' : ''}`)));
  const del = m.getByRole('button', { name: 'Rolu sil' });
  show('N7 Rolu sil', await del.evaluate((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); const d = b.closest('[role="dialog"]').getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} ${c.fontSize}/${c.fontWeight} ${c.color} ${c.borderTopColor} ${c.borderRadius} ${c.padding} bottomGap=${Math.round(d.bottom - r.bottom)} rightGap=${Math.round(d.right - r.right)}`; }));
  // pick to test audit-free UI path then delete flow
  await del.click(); await wait(page, 500);
  show('N8 confirm', await topDialog(page));
  await page.keyboard.press('Escape'); await wait(page, 300);
  show('N8 after Escape: dialogs', await page.getByRole('dialog').count() + await page.getByRole('alertdialog').count());
  // reopen confirm then İmtina
  if (await del.isVisible().catch(() => false)) { await del.click(); await wait(page, 400); }
  await page.getByRole('button', { name: 'İmtina' }).click(); await wait(page, 300);
  show('N8 after İmtina: role modal open / Rolu sil', [await m.count(), await del.count()]);
  await m.getByRole('button', { name: 'Bağla', exact: true }).click(); await wait(page, 300);
  // give the role to Nigar (Baxış)
  await page.getByRole('button', { name: 'Redaktə et: Nigar Həsənova' }).click(); await wait(page, 500);
  const ed = page.getByRole('dialog', { name: 'Redaktə — istifadəçi' });
  show('N9 role options', await ed.getByLabel(/^Rol/).first().evaluate((s) => [...s.options].map((o) => o.text)));
  await ed.getByLabel(/^Rol/).first().selectOption({ label: 'QA D Rol' });
  n = reqs.length;
  await ed.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(page, 1200);
  show('N9 user PATCH', reqs.slice(n));
  show('N9 Nigar row role', await page.evaluate(() => [...document.querySelectorAll('table')][0].innerText.split('\n').filter((t) => /Nigar/.test(t)).slice(0, 1)));
  await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: QA D Rol' }).click(); await wait(page, 600);
  show('N10 used: note / Rolu sil', [await m.evaluate((d) => [...d.querySelectorAll('p')].map((e) => e.innerText).find((t) => /istifadəçi var/.test(t)) ?? null), await m.getByRole('button', { name: 'Rolu sil' }).count()]);
  show('N10 note style', await m.evaluate((d) => { const e = [...d.querySelectorAll('p')].find((x) => /istifadəçi var/.test(x.innerText)); if (!e) return null; const c = getComputedStyle(e); return `${c.fontSize} ${c.color} ${c.lineHeight}`; }));
  await m.getByRole('button', { name: 'Bağla', exact: true }).click(); await wait(page, 300);
  // move Nigar back to Baxış
  await page.getByRole('button', { name: 'Redaktə et: Nigar Həsənova' }).click(); await wait(page, 500);
  await ed.getByLabel(/^Rol/).first().selectOption({ label: 'Baxış' });
  await ed.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(page, 1200);
  await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: QA D Rol' }).click(); await wait(page, 600);
  show('N11 after move back: Rolu sil', await m.getByRole('button', { name: 'Rolu sil' }).count());
  await m.getByRole('button', { name: 'Rolu sil' }).click(); await wait(page, 400);
  n = reqs.length;
  const yes = page.getByRole('button', { name: 'Bəli, sil' });
  await yes.dblclick(); await wait(page, 1500);
  show('N12 delete requests', reqs.slice(n));
  show('N12 toasts / dialogs', [await toastsOf(page), await page.getByRole('dialog').count()]);
  show('N12 columns', await th());
  await page.getByRole('button', { name: 'Redaktə et: Nigar Həsənova' }).click(); await wait(page, 500);
  show('N13 role options after delete', await ed.getByLabel(/^Rol/).first().evaluate((s) => [...s.options].map((o) => o.text)));
  await ed.getByRole('button', { name: 'Ləğv et' }).click(); await wait(page, 300);
  // system roles: no Rolu sil, no note
  for (const r of ['Baxış', 'Mühasib', 'Menecer']) {
    await page.getByRole('button', { name: `Rolun icazələrini redaktə et: ${r}` }).click(); await wait(page, 500);
    const d = page.getByRole('dialog', { name: `Rol icazələri — ${r}` });
    show(`N14 ${r}: Rolu sil / note`, [await d.getByRole('button', { name: 'Rolu sil' }).count(), await d.evaluate((x) => /istifadəçi var/.test(x.innerText))]);
    await d.getByRole('button', { name: 'Bağla', exact: true }).click(); await wait(page, 300);
  }
  show('N15 bad', bad);
} finally {
  await browser.close();
}
