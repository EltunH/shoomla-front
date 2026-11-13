// Gate S3 B14a round 1: a focused chip keeps its node and focus when the ledger list arrives after it (ParcelList
// `kpis` slot keyed, I-4). Read-only. Usage: node gate-focus.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const pause = (p, ms = 500) => p.waitForTimeout(ms);

try {
  const p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
  await pause(p, 1500);
  await p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first().click(); await pause(p);
  // Delay the ACTIVE parcel list read of Şamaxı (f2) by 3 s; everything else passes.
  await p.evaluate(() => {
    const real = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (/\/parcels\?/.test(url) && /farmId=f2/.test(url) && /status=ACTIVE/.test(url)) await new Promise((r) => setTimeout(r, 3000));
      return real(input, init);
    };
  });
  const item = p.locator('[role=menuitemradio]').filter({ hasText: 'Şamaxı' }).first();
  for (let i = 0; i < 4 && !(await item.isVisible()); i += 1) { await p.locator('header button[aria-label*=":"]').first().click(); await pause(p, 600); }
  await item.click(); await pause(p, 800);
  const chip = p.locator('#land-sort-finder button[aria-pressed]').filter({ hasText: /^Mədrəsə$/ });
  await chip.focus();
  await p.evaluate(() => { window.__chip = document.activeElement; });
  show('while the list loads: skeleton?', await p.evaluate(() => !!document.querySelector('main [aria-busy="true"], main .animate-pulse')));
  show('focus before', await p.evaluate(() => document.activeElement?.innerText.trim()));
  await pause(p, 3500);
  show('list arrived: ledger rows', await p.evaluate(() => /1-ci parsel/.test(document.querySelector('main').innerText)));
  show('focus after', await p.evaluate(() => document.activeElement?.innerText.trim()));
  show('same node', await p.evaluate(() => window.__chip === document.activeElement && document.contains(window.__chip)));
} finally {
  await browser.close();
}
