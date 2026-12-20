// LT1 live check: sidebar group heads and the active side bar at 1280 (aside, collapsed rail) and 390 (drawer).
// Usage: node scripts/parity/lt/nav-check.mjs   (app on http://localhost:5173, MSW). Writes PNGs to scripts/parity/lt/out.
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const browser = await chromium.launch();
const geo = (page, sel) =>
  page.evaluate((s) => {
    const r = document.querySelector(s)?.getBoundingClientRect();
    return r && { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
  }, sel);
try {
  const p = await openApp(browser, '/', 1280, 900);
  await p.goto('http://localhost:5173/finance');
  await p.waitForLoadState('networkidle');
  const aside = await geo(p, 'aside');
  const bar = await geo(p, 'aside [data-nav-bar]');
  const active = await p.evaluate(() => document.querySelector('aside [data-nav-bar]')?.closest('a')?.textContent);
  const heads = await p.$$eval('aside [data-nav-group]', (els) =>
    els.map((e) => ({ t: e.textContent, y: Math.round(e.getBoundingClientRect().y) })),
  );
  const rowH = await p.$$eval('aside nav > div a', (els) => [...new Set(els.map((e) => Math.round(e.getBoundingClientRect().height)))]);
  const barColor = await p.evaluate(() => getComputedStyle(document.querySelector('aside [data-nav-bar]')).backgroundColor);
  console.log('1280 aside', aside, 'bar', bar, 'bar colour', barColor, 'active', active);
  console.log('1280 heads', JSON.stringify(heads), 'row heights', rowH);
  console.log('1280 page overflow', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  await p.screenshot({ path: OUT + 'nav-1280.png', clip: { x: 0, y: 0, width: 260, height: 900 } });

  await p.getByRole('button', { name: 'Menyunu yığ' }).first().click().catch(() => console.log('collapse button name differs'));
  await p.waitForTimeout(400);
  console.log('collapsed heads', await p.$$eval('aside [data-nav-group]', (e) => e.length), 'bar', await geo(p, 'aside [data-nav-bar]'));
  await p.screenshot({ path: OUT + 'nav-1280-collapsed.png', clip: { x: 0, y: 0, width: 120, height: 900 } });
  await p.getByRole('button', { pressed: true }).first().click().catch(() => undefined);

  const m = await openApp(browser, '/', 390, 844);
  await m.goto('http://localhost:5173/finance');
  await m.waitForLoadState('networkidle');
  await m.getByRole('button', { name: 'Menyunu aç' }).click();
  await m.waitForTimeout(400);
  const dlg = '[role=dialog]';
  console.log('390 drawer', await geo(m, dlg), 'bar', await geo(m, `${dlg} [data-nav-bar]`));
  console.log('390 heads', await m.$$eval(`${dlg} [data-nav-group]`, (e) => e.map((x) => x.textContent)));
  console.log('390 page overflow', await m.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  await m.screenshot({ path: OUT + 'nav-390.png' });
} finally {
  await browser.close();
}
