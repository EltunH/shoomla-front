// Gate IM round 1: the period lock in the journal and stock imports, live, with in-app navigation (a page load resets
// the MSW data): Quba Bağı locked through 2026-06-30 from the finance lock dialog (the app refuses a lock on today or
// later), then an `fwj` paste (a closed, the lock day, an open date) and an `anb` paste.
// Usage: node scripts/parity/gate-im/lock-app.mjs [width]
import { appModal, chromium, flush, nav, openApp, show, toasts } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const p = await openApp(browser, '/finance', width, 900, 'sahib@shoomla.az');
await p.waitForTimeout(1500);
const dlg = () => p.locator('[role="dialog"]').last();
try {
  await p.locator('main button', { hasText: /Dövr kilidi|kilid/i }).first().click();
  await p.waitForTimeout(800);
  await dlg().locator('input[type=date]').first().fill('2026-06-30');
  await p.waitForTimeout(1200);
  await dlg().getByRole('button', { name: 'Saxla', exact: true }).click();
  await p.waitForTimeout(1500);
  show('K1 lock saved', { open: (await p.locator('[role="dialog"]').count()) > 0, toast: await toasts(p) });
  for (const [module, text] of [
    ['Sahə işləri', 'Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd\n15.06.2026;Ot biçini;;;;;\n30.06.2026;Ot biçini;;;;;\n01.07.2026;Ot biçini;;;;;'],
    ['Materiallar & Anbar', 'Material;Miqdar;Qiymət (₼/vahid);Qeyd\nParsinka (stolba);10;7;\nYoxdur;abc;;'],
  ]) {
    await nav(p, module);
    await p.getByRole('button', { name: 'İmport', exact: true }).click();
    await p.waitForTimeout(400);
    await dlg().locator('textarea').fill(text);
    await p.waitForTimeout(1200);
    const m = await appModal(p);
    show(`L ${module}`, { counts: m.counts, rows: m.rows, save: m.save?.text });
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
  }
} catch (error) {
  show('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  flush(`lock-app-${width}.txt`);
}
