// Gate FF round 1, FF-g-5: the app's Ziyan row of the LT-001 remainder next to a record by hand written the same day
// (the time «HH:MM» the prototype shows for every userZiyan row, P:13734 `timeStr`; the × P:13760 `canDel:(!r.isTree)`).
// Usage: node scripts/parity/gates/ff/g5-row.mjs [width]
import { dialog, go, open, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
try {
  const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width });
  await go(p, '/finance?tab=storage-lots');
  await p.getByRole('button', { name: /LT-001/ }).first().click();
  await dialog(p).getByRole('button', { name: 'Yekunlaşdır' }).first().click();
  await dialog(p).getByRole('button', { name: 'Yekunlaşdır' }).last().click();
  await wait(p, 1200);
  await p.keyboard.press('Escape');
  await go(p, '/finance?tab=write-offs');
  await p.getByText(/^Lot qalığı — LT-001/).first().waitFor({ timeout: 8000 });
  // Each row = the nearest ancestor of its «… — ətraflı» button holding exactly one such button.
  const rows = await p.evaluate(() =>
    [...document.querySelectorAll('button[aria-label$="— ətraflı"]')]
      .filter((b) => b.offsetParent !== null)
      .map((b) => {
        let e = b;
        while (e.parentElement && e.parentElement.querySelectorAll('button[aria-label$="— ətraflı"]').length === 1)
          e = e.parentElement;
        return {
          text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 150),
          buttons: [...e.querySelectorAll('button')].map((x) => x.getAttribute('aria-label') ?? x.innerText.trim()),
        };
      })
      .slice(0, 5),
  );
  for (const row of rows) show('row', row);
  await p.context().close();
} finally {
  await browser.close();
}
