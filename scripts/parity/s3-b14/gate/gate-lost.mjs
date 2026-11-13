// Gate S3 B14a round 1: Q112 at parcel level. teskilat@ Sezon Bağı: f4k1 Fuji rows 13-16 all lost; a «Fuji» pick
// (set in the session store from the page) must list no hit; Golden lists f4k1 rows 1-12. Read-only.
// Usage: node gate-lost.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const pause = (p, ms = 500) => p.waitForTimeout(ms);
const state = (p) => p.evaluate(() => {
  const s = document.querySelector('#land-sort-finder');
  const f = [...document.querySelectorAll('main button')].find((e) => e.offsetParent && /^Filtr/.test(e.innerText.trim()));
  return { filtr: f?.innerText.trim(), orchard: document.querySelector('header')?.innerText.replace(/\n+/g, ' | ').slice(0, 80), chips: s ? [...s.querySelectorAll('button[aria-pressed]')].map((b) => b.innerText.trim()) : null, hits: s ? [...s.querySelectorAll('li')].map((li) => li.innerText.replace(/\n+/g, ' | ')) : null, noHit: s ? /tapılmadı/.test(s.innerText) : null };
});

try {
  const p = await openApp(browser, '/orchards', width, 900, 'teskilat@shoomla.az');
  await pause(p, 2000);
  const item = p.locator('[role=menuitemradio]').filter({ hasText: 'Sezon Bağı' }).first();
  for (let i = 0; i < 4 && !(await item.isVisible()); i += 1) { await p.locator('header button[aria-label*=":"]').first().click(); await pause(p, 600); }
  await item.click(); await pause(p, 1500);
  await p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first().click(); await pause(p, 800);
  show('Sezon Bağı open', await state(p));
  await p.locator('#land-sort-finder button[aria-pressed]').first().click(); await pause(p, 800);
  show('first chip picked', await state(p));
  await p.evaluate(async () => { const m = await import('/src/features/land/store/useSortFinderStore.ts'); m.useSortFinderStore.setState({ variety: 'Fuji' }); });
  await pause(p, 1000);
  show('Fuji (store set)', await state(p));
} finally {
  await browser.close();
}
