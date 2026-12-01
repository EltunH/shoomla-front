// BG1b round 1 fixes G-1 (the staff delete warning counts every record kind, Q350 b) and G-2 (a seeded open balance
// blocks): the delete dialog of each Quba person and Nərmin (Şamaxı). Usage: node …/staff-delete-fix.mjs [width=1280]
import { dlg, launchLocked, pickFarm, show, start, wait } from './lib.mjs';
import { cardByName } from '../../../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launchLocked();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

async function deleteDialog(p, name) {
  if (width < 768) await cardByName(p, name).locator('button').first().click();
  else await p.locator('main').getByRole('button', { name, exact: true }).first().click();
  await wait(p, 600);
  await dlg(p).getByRole('button', { name: 'Sil', exact: true }).click(); await wait(p, 900);
  const d = p.getByRole('dialog', { name: 'Silinsin?' });
  const text = (await d.innerText()).split('\n').map((t) => t.trim()).filter((t) => /qeyd|balans|sərbəst/i.test(t));
  const confirm = d.getByRole('button', { name: 'Sil', exact: true });
  show(`${name} @${width}`, { text, confirmDisabled: await confirm.isDisabled() });
  await d.getByRole('button', { name: /Ləğv et|Bağla/ }).first().click(); await wait(p, 300);
  await p.keyboard.press('Escape'); await wait(p, 300);
  if (await p.locator('[role=dialog]:visible').count()) await dlg(p).getByRole('button', { name: /Bağla/ }).first().click().catch(() => {});
  await wait(p, 300);
}

try {
  const p = await start(browser, '/registry/staff', width, 'sahib@shoomla.az');
  for (const name of ['Kamran Əliyev', 'Elşən Quliyev', 'Rauf Hüseynov', 'Elnur Məmmədov']) await step(name, () => deleteDialog(p, name));
  await step('Şamaxı', async () => { await pickFarm(p, 'Şamaxı Bağı'); await wait(p, 800); await deleteDialog(p, 'Nərmin Testova'); });
  show('no side scroll', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
} finally {
  await browser.close();
}
