// A3-PD D3 gate round 2: the f2k4 seed change (two row lengths, two sections) in the plantings list and panel (app).
// Usage: node scripts/parity/a3-pd/gate-d3/r2-f2k4.mjs [width]
import { chromium, openApp } from '../../proto.mjs';

const W = Number(process.argv[2] || 390);
const browser = await chromium.launch();
try {
  const e = await openApp(browser, '/plantings', W);
  await e.waitForTimeout(800);
  await e.getByRole('button', { name: /Bağ seçimi/ }).first().click();
  await e.waitForTimeout(400);
  await e.getByText('Şamaxı Bağı', { exact: true }).last().click();
  await e.waitForTimeout(1200);
  const main = (await e.locator('main').innerText()).replace(/\n+/g, ' | ');
  console.log('list', main.slice(main.indexOf('ALMA'), main.indexOf('ALMA') + 200));
  await e.goto(`http://localhost:5173/plantings?parcel=f2k4`);
  await e.waitForTimeout(1500);
  const panel = e.locator('section[aria-label="Alma · 2-ci parsel"]').last();
  console.log('panel', (await panel.innerText()).replace(/\n+/g, ' | '));
  console.log('scrollX', await e.evaluate(() => document.documentElement.scrollWidth - innerWidth));
} finally {
  await browser.close();
}
