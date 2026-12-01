// Gate BG1b round 1, checker D: «Başqa bağdan köçür» (RE4-3 .. RE4-7), the user form's per-farm roles (RE4-9 .. RE4-12),
// the «Yeni rol» gate colour after the transition, and the users card footer text (Q352 / Q458 b).
// Usage: node scripts/parity/gates/bg1b/D-app-copy.mjs [width]
import { openApp } from '../../proto.mjs';
import { start, show, wait, pickFarm, watch, toastsOf, topDialog, overflow } from './D-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await start();
const page = await openApp(browser, '/registry/users', width);
const bad = []; const reqs = [];
watch(page, bad, reqs);
const cellOf = (c, module) => page.evaluate(({ c, module }) => {
  const t = document.querySelector('table[aria-label="Rol – icazə matrisi"]');
  if (!t) return null;
  const i = [...t.querySelectorAll('thead th')].findIndex((h) => h.innerText.trim().toLowerCase() === c.toLowerCase());
  const tr = [...t.querySelectorAll('tbody tr')].find((r) => r.children[0].innerText.trim() === module);
  return tr?.children[i]?.innerText.trim() ?? null;
}, { c, module });
try {
  await pickFarm(page, 'Quba Bağı');
  await page.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor({ timeout: 10000 });
  show('C0 users footer', await page.evaluate(() => document.querySelector('main').innerText.split('\n').find((t) => /Rollar|Rol icazələri hər bağda/.test(t)) ?? null));
  // «Yeni rol» gate colour after the transition
  await page.getByRole('button', { name: 'Yeni rol', exact: true }).click(); await wait(page, 400);
  const add = page.getByRole('dialog').getByRole('button', { name: 'Əlavə et' });
  for (const v of ['a', 'ab']) {
    await page.getByLabel(/^Rol adı/).fill(v); await wait(page, 600);
    await page.mouse.move(2, 2); await wait(page, 400);
    show(`C1 «${v}» Əlavə et settled`, await add.evaluate((b) => `disabled=${b.disabled} ${getComputedStyle(b).backgroundColor} ${getComputedStyle(b).cursor}`));
  }
  await page.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click(); await wait(page, 300);

  // Copy: Şamaxı Operator · Texnika Tam first, then copy Şamaxı -> Quba
  show('C2 Quba Operator · Texnika before', await cellOf('Operator', 'Texnika'));
  await pickFarm(page, 'Şamaxı Bağı');
  await page.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor({ timeout: 8000 });
  await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }).click(); await wait(page, 500);
  const dlg = page.getByRole('dialog', { name: 'Rol icazələri — Operator' });
  await dlg.getByRole('button', { name: 'Texnika: Tam' }).click(); await wait(page, 1200);
  await dlg.getByRole('button', { name: 'Bağla', exact: true }).click(); await wait(page, 300);
  show('C2 Şamaxı Operator · Texnika', await cellOf('Operator', 'Texnika'));
  await pickFarm(page, 'Quba Bağı');
  await page.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor({ timeout: 8000 });
  show('C2 Quba Operator · Texnika after Şamaxı change', await cellOf('Operator', 'Texnika'));
  await page.getByRole('button', { name: 'Başqa bağdan köçür' }).click(); await wait(page, 500);
  show('C3 copy dialog', await topDialog(page));
  const sel = page.getByLabel(/^Hansı bağdan/);
  await sel.selectOption({ label: 'Şamaxı Bağı' }); await wait(page, 300);
  show('C3 copy dialog after pick', await topDialog(page));
  await page.keyboard.press('Escape'); await wait(page, 300);
  show('C4 after Escape open', await page.getByRole('dialog').count() + await page.getByRole('alertdialog').count());
  await page.getByRole('button', { name: 'Başqa bağdan köçür' }).click(); await wait(page, 400);
  await page.getByLabel(/^Hansı bağdan/).selectOption({ label: 'Şamaxı Bağı' }); await wait(page, 200);
  const n = reqs.length;
  await page.getByRole('button', { name: 'Köçür', exact: true }).dblclick(); await wait(page, 1500);
  show('C5 copy requests', reqs.slice(n));
  show('C5 toasts / dialogs', [await toastsOf(page), await page.getByRole('dialog').count() + await page.getByRole('alertdialog').count()]);
  show('C5 Quba Operator · Texnika after copy', await cellOf('Operator', 'Texnika'));

  // User form per-farm roles
  await page.getByRole('button', { name: 'Yeni istifadəçi' }).first().click(); await wait(page, 500);
  show('U1 new user form', await topDialog(page));
  const f = page.getByRole('dialog', { name: 'Yeni istifadəçi' });
  await f.getByRole('checkbox', { name: 'Bütün bağlar' }).click(); await wait(page, 200);
  await f.getByRole('checkbox', { name: 'Quba Bağı' }).click();
  await f.getByRole('checkbox', { name: 'Şamaxı Bağı' }).click(); await wait(page, 300);
  show('U2 per-farm rows', await topDialog(page));
  await f.getByLabel(/^Quba Bağı — rol/).selectOption({ label: 'Sahib' }); await wait(page, 300);
  show('U3 Sahib picked on Quba', await topDialog(page));
  await f.getByRole('button', { name: 'Ləğv et' }).click(); await wait(page, 300);
  show('U4 overflow', await overflow(page));
  // Bütün bağlar: users «Rol» column
  await pickFarm(page, 'Bütün bağlar');
  show('U5 Bütün bağlar card', await page.evaluate(() => { const h = [...document.querySelectorAll('main h2')].find((e) => e.textContent.trim() === 'Rol – icazə matrisi'); const box = h?.parentElement?.parentElement; return box ? box.innerText.replace(/\n+/g, ' | ') : null; }));
  show('U5 Bütün bağlar buttons', await page.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => /Yeni rol|köçür/.test(b.innerText)).map((b) => `${b.innerText.trim()} disabled=${b.disabled}`)));
  show('U6 bad', bad);
} finally {
  await browser.close();
}
