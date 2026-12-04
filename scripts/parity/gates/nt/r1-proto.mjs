// Gate NT round 1 (checker): prototype (owner data) Reyestr › Tənzimləmələr as a Baxış and a Mühasib user: is the
// P:285-287 read-only banner shown there, and any other note at the top of the tab.
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/gates/nt/r1-proto.mjs <width> > scripts/parity/gates/nt/out/r1-proto-<width>.txt
import { launch } from '../bg5/lock.mjs';
import { LOGINS, openAs, nav, show, wait } from '../../s3-lf/lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
try {
  for (const who of ['qaBaxis', 'qaMuhasib']) {
    await step(who, async () => {
      const p = await openAs(browser, width, LOGINS[who]);
      await nav(p, width, 'Reyestr');
      if (width < 820) await p.locator('main select').first().selectOption('config');
      else await p.locator('main').getByText('Tənzimləmələr', { exact: true }).first().click();
      await wait(p, 800);
      const r = await p.evaluate(() => {
        const main = document.querySelector('main') ?? document.body;
        const lines = main.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 14);
        const span = [...document.querySelectorAll('span')].find((e) => e.offsetParent && e.innerText.trim().startsWith('Bu modulda rolunuz yalnız baxışdır'));
        const b = span?.parentElement;
        const c = b && getComputedStyle(b), rb = b?.getBoundingClientRect();
        return { lines, banner: b ? { box: `${Math.round(rb.x)},${Math.round(rb.y)} ${Math.round(rb.width)}x${Math.round(rb.height)}`, pad: c.padding, border: c.borderTopColor, col: c.color, ai: c.alignItems } : null };
      });
      show(`${who} config`, r);
      await p.context().close();
    });
  }
} finally {
  await browser.close();
}
