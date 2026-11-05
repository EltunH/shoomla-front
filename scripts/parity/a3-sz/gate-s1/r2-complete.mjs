// Gate A3-SZ S1 round 2 (G-6 rest): from «İlk qeydi aç» on Əkmələr, the detail's «Tamamla» (prototype P:4635,
// detailConfirm P:15378): what opens and where the user is.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s1/r2-complete.mjs [proto|app] [width]
import { chromium, open, openClose, pendingWork, show } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await open(browser, side, width, { mutate: pendingWork });
  await openClose(p);
  await p.getByRole('button', { name: 'İlk qeydi aç' }).click();
  await p.waitForTimeout(700);
  const btn = p.getByRole('button', { name: /^Tamamla$/ });
  show('«Tamamla» in the detail', await btn.count());
  if (await btn.count()) {
    await btn.last().click();
    await p.waitForTimeout(800);
    show('after «Tamamla»: top dialog', await p.evaluate(() => {
      const vis = (e) => e.getClientRects().length > 0;
      const all = [...document.querySelectorAll('[role="dialog"], div')].filter((e) => vis(e) && (e.getAttribute('role') === 'dialog' || (getComputedStyle(e).position === 'fixed' && /rgba\(15, 23, 42/.test(getComputedStyle(e).backgroundColor))));
      return all.at(-1)?.innerText.trim().split('\n').slice(0, 4).join(' | ').slice(0, 160) ?? null;
    }));
    show('page', await p.evaluate(() => [...document.querySelectorAll('h1, [data-screen-label]')].filter((e) => e.getClientRects().length).map((e) => (e.getAttribute('data-screen-label') || e.innerText).trim().slice(0, 30)).slice(0, 3)));
  }
} finally {
  await browser.close();
}
