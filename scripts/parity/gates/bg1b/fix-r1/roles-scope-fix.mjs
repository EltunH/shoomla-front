// BG1b round 1 fix G-30: the role matrix for a Sahib of part of the orchards (sezon@, yeni@) against one covering every
// orchard (teskilat@, sahib@): «Yeni rol», «Başqa bağdan köçür», the pencils, a level pick, «Rolu sil».
// Usage: node scripts/parity/gates/bg1b/fix-r1/roles-scope-fix.mjs [width=1280]
import { clearToasts, launchLocked, show, start, toastAfter, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launchLocked();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const card = (p) => p.locator('main').getByRole('table', { name: 'Rol – icazə matrisi' }).locator('xpath=ancestor::*[.//h2][1]');

try {
  for (const email of ['sezon@shoomla.az', 'yeni@shoomla.az', 'teskilat@shoomla.az', 'sahib@shoomla.az']) {
    await step(email, async () => {
      const p = await start(browser, '/registry/users', width, email);
      await p.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor({ timeout: 8000 });
      const c = card(p);
      const buttons = await c.locator('button').evaluateAll((bs) => bs.filter((b) => b.getClientRects().length).map((b) => `${(b.getAttribute('aria-label') || b.innerText).trim()}${b.disabled ? ' (disabled)' : ''}`));
      show(`${email} @${width} matrix buttons`, buttons);
      // A level pick on a system role still saves on the farm (the per-farm write).
      const pencil = c.getByRole('button', { name: 'Rolun icazələrini redaktə et: Baxış' });
      if (await pencil.count()) {
        await pencil.click(); await wait(p, 500);
        const modal = p.getByRole('dialog', { name: 'Rol icazələri — Baxış' });
        await clearToasts(p);
        await modal.getByRole('button', { name: 'Texnika: Görmür' }).click();
        show(`${email} level pick toast`, await toastAfter(p));
        show(`${email} «Rolu sil» in a system role`, await modal.getByRole('button', { name: 'Rolu sil' }).count());
        await modal.getByRole('button', { name: 'Bağla', exact: true }).click(); await wait(p, 300);
      }
      show('no side scroll', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      await p.context().close();
    });
  }
} finally {
  await browser.close();
}
