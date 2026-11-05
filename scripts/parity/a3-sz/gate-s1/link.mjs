// Gate A3-SZ S1: check 3 with pending work and its «İlk qeydi aç» link. The prototype gets four cancelled Quba Bağı
// Alma entries turned «gözləyir» in this browser session only (lib.mjs pendingWork); the app mock has nine.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s1/link.mjs [proto|app] [width]
import { chromium, open, openClose, pendingWork, read, show } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await open(browser, side, width, { mutate: pendingWork });
  await openClose(p);
  const d = await read(p);
  const row = d.rows.find((r) => /gözləyir/.test(r.text));
  show('check 3', row);
  show('reason shown', Boolean(d.reason));
  await p.getByRole('button', { name: 'İlk qeydi aç' }).click();
  await p.waitForTimeout(1200);
  show('after link: close dialog open', Boolean(await read(p)));
  show('url', p.url());
  show('visible dialogs / modals', await p.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0;
    const fixed = [...document.querySelectorAll('[role="dialog"], div')].filter((e) => vis(e) && (e.getAttribute('role') === 'dialog' || (getComputedStyle(e).position === 'fixed' && /rgba\(15, 23, 42/.test(getComputedStyle(e).backgroundColor))));
    return fixed.map((e) => e.innerText.trim().split('\n').slice(0, 6).join(' | ').slice(0, 300));
  }));
  show('page heading', await p.evaluate(() => [...document.querySelectorAll('h1, header h1, [data-screen-label]')].filter((e) => e.getClientRects().length).map((e) => (e.getAttribute('data-screen-label') || e.innerText).trim().slice(0, 40)).slice(0, 4)));
  await p.screenshot({ path: `scripts/parity/a3-sz/gate-s1/link-${side}-${width}.png` });
} finally {
  await browser.close();
}
