// Gate BF round 1, checker C: the prototype row click for a role without the target module (qa-aqronom: no
// Materiallar / Texnika, P:7866). One row per category, each from a fresh sign-in; prints the first lines of main and
// the nav list. (qa-muhasib / test@ have no «Xəbərdarlıqlar» nav item in the owner data, bf0 R rows.)
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bf/C-4-proto-roles.mjs [width] > <scratch>/C-4.txt
import { LOGINS, openAs, show, wait, step, mainLines } from '../../s3-au/au-lib.mjs';
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  for (const cat of ['SUVARMA', 'TORPAQ', 'ANBAR', 'TEXNIKA']) {
    await step(cat, async () => {
      const p = await openAs(browser, width, LOGINS.qaAqronom);
      await p.locator('.agri-nav', { hasText: 'Xəbərdarlıqlar' }).first().click();
      await wait(p, 1000);
      const rows = p.locator('main div.agri-row', { hasText: cat });
      if (!(await rows.count())) { show(`qa-aqronom ${cat}`, 'no row'); await p.context().close(); return; }
      const title = (await rows.first().innerText()).split('\n')[0];
      await rows.first().click({ timeout: 8000 });
      await wait(p, 1000);
      show(`qa-aqronom ${cat} «${title}»`, (await mainLines(p, 4)).map((t) => t.slice(0, 90)));
      await p.context().close();
    });
  }
} finally {
  await browser.close();
}
