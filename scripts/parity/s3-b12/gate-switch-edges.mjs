// Gate F-B12-3 edges on /orchards/f4k1 (sezon@): every 40 ms after a switch (error flash?), Escape and outside click
// on the open farm picker, double click on an option, sidebar active item, document.title, reload after a switch.
// Usage: node g-edges.mjs [width]
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const flat = (s) => s.replace(/\s+/g, ' ');
try {
  const p = await openApp(browser, '/orchards/f4k1', width, 900, 'sezon@shoomla.az');
  await p.waitForTimeout(1500);
  const btn = p.locator('header button').filter({ hasText: /Bağ|bağlar/ }).first();
  const opt = (name) => p.getByRole('option', { name }).or(p.getByRole('menuitemradio', { name })).first();
  const head = async () => flat(await p.locator('main').innerText()).slice(60, 150);
  console.log(`title on detail: ${await p.title()}`);
  // Escape
  await btn.click(); await p.waitForTimeout(300);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  console.log(`Escape: picker open ${await opt('Böyük Bağ').isVisible().catch(() => false)} | ${await head()}`);
  // outside click
  await btn.click(); await p.waitForTimeout(300);
  await p.mouse.click(width - 20, 880); await p.waitForTimeout(300);
  console.log(`outside click: picker open ${await opt('Böyük Bağ').isVisible().catch(() => false)} | ${await head()}`);
  // switch with sampling
  await btn.click(); await p.waitForTimeout(300);
  await p.evaluate(() => {
    window.__frames = [];
    const t0 = performance.now();
    const tick = () => {
      const m = document.querySelector('main');
      const s = m ? m.innerText.replace(/\s+/g, ' ') : '';
      const tag = /Məlumat yüklənmədi/.test(s) ? 'ERROR' : /Yüklənir/.test(s) ? 'loading' : /›/.test(s) ? 'detail' : /TERMİNOLOGİYA/.test(s) ? 'list' : 'other';
      if (window.__frames.at(-1)?.[1] !== tag) window.__frames.push([Math.round(performance.now() - t0), tag]);
      if (performance.now() - t0 < 3000) setTimeout(tick, 40);
    };
    tick();
  });
  await opt('Böyük Bağ').click();
  await p.waitForTimeout(3200);
  console.log(`frames after switch: ${JSON.stringify(await p.evaluate(() => window.__frames))}`);
  const active = await p.locator('nav a[aria-current="page"], aside a[aria-current="page"]').allInnerTexts();
  console.log(`sidebar active on list-at-detail-URL: ${JSON.stringify(active.map(flat))} | title ${await p.title()}`);
  // double click an option
  await btn.click(); await p.waitForTimeout(300);
  await opt('Sezon Bağı').dblclick().catch((e) => console.log('dblclick err ' + e.message.split('\n')[0]));
  await p.waitForTimeout(1500);
  console.log(`dblclick Sezon Bağı: picker open ${await opt('Böyük Bağ').isVisible().catch(() => false)} | ${new URL(p.url()).pathname} | ${await head()}`);
  // reload after a switch to Böyük Bağ
  await btn.click(); await p.waitForTimeout(300);
  await opt('Böyük Bağ').click(); await p.waitForTimeout(1500);
  await p.reload(); await p.waitForTimeout(2500);
  console.log(`reload on f4k1 with Böyük Bağ: ${new URL(p.url()).pathname} | header farm ${flat(await btn.innerText())} | ${await head()}`);
  // a ledger / card link of the list shown at the detail URL, then Back
  const link = p.locator('main a[href^="/orchards/"]:visible').first();
  const href = await link.getAttribute('href');
  await link.click(); await p.waitForTimeout(1500);
  console.log(`link ${href}: ${new URL(p.url()).pathname} | ${await head()}`);
  await p.goBack(); await p.waitForTimeout(1500);
  console.log(`back: ${new URL(p.url()).pathname} | ${await head()}`);
} finally {
  await browser.close();
}
