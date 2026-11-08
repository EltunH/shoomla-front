// Gate finance-maya-wage-records round 2: at a width, the wage row with the longest party (MS-030, two crew categories)
// and its line modal: box sizes, page horizontal overflow, the party / crew value cells' boxes.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-mayawage/r2-measure.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 390);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  await p.goto('http://localhost:5173/finance?tab=cost-price');
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(2000);
  const row = p.locator('section button[title]').filter({ hasText: 'MS-030' }).first();
  await row.scrollIntoViewIfNeeded();
  show('W row box', await row.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height), sw: e.scrollWidth, cw: e.clientWidth }; }));
  show('W page overflow', await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]));
  await row.click();
  await p.waitForTimeout(500);
  const dlg = p.getByRole('dialog').last();
  show('W modal box', await dlg.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height), sw: e.scrollWidth, cw: e.clientWidth }; }));
  show('W modal cells over the box', await dlg.evaluate((e) => { const box = e.getBoundingClientRect(); return [...e.querySelectorAll('*')].filter((c) => c.children.length === 0 && c.textContent.trim()).filter((c) => { const r = c.getBoundingClientRect(); return r.right > box.right + 0.5 || r.left < box.left - 0.5; }).map((c) => c.textContent.trim().slice(0, 40)); }));
} finally {
  await browser.close();
}
