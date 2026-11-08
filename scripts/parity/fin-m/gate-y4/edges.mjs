// Gate Y-4 edge set on the row that reveals the «Xərc yığılır …» note (Şaftalı 1-ci kvartal / Kvartal 1): double
// click, Escape, outside click, hover background, cursor, and keyboard (Tab + Enter) on both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/fin-m/gate-y4/edges.mjs <proto|app> [width]
import { chromium, openProto, openApp, protoNav } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const NOTE = /^Xərc yığılır/;
try {
  let p;
  let row;
  if (side === 'proto') {
    p = await openProto(browser, width);
    p.on('dialog', (d) => d.dismiss());
    await protoNav(p, width, 'Maliyyə');
    await p.getByText('Maya', { exact: true }).last().click();
    await p.waitForTimeout(1000);
    row = p.locator('.agri-row').filter({ hasText: /Şaftalı bağı · 1-ci kvartal/ }).filter({ hasText: /[▼▲]/ }).first();
  } else {
    p = await openApp(browser, '/finance?tab=cost-price', width);
    await p.waitForTimeout(1200);
    row = p.getByRole('button', { name: 'Şaftalı bağı · Kvartal 1', exact: true });
  }
  const note = () => p.evaluate((src) => [...document.querySelectorAll('div, p')].filter((e) => e.offsetParent && new RegExp(src).test(e.innerText.trim()) && !e.querySelector('div, p')).length, NOTE.source);
  const grid = side === 'proto' ? row : row.locator('..');
  show('cursor / bg before', await grid.evaluate((e) => [getComputedStyle(e).cursor, getComputedStyle(e).backgroundColor]));
  await row.hover();
  await p.waitForTimeout(250);
  show('hover bg', await grid.evaluate((e) => getComputedStyle(e).backgroundColor));
  show('cursor on row', await row.evaluate((e) => getComputedStyle(e).cursor));
  await row.dblclick();
  await p.waitForTimeout(400);
  show('after dblclick note shown', await note());
  await row.click();
  await p.waitForTimeout(300);
  show('after click note shown', await note());
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('after Escape note shown', await note());
  await p.mouse.click(5, 880);
  await p.waitForTimeout(300);
  show('after outside click note shown', await note());
  await row.click();
  await p.waitForTimeout(300);
  show('after second click note shown', await note());
  show('row focusable (tabIndex / tag)', await row.evaluate((e) => [e.tagName, e.tabIndex]));
  await row.focus().catch(() => {});
  await p.keyboard.press('Enter');
  await p.waitForTimeout(300);
  show('after focus + Enter note shown', await note());
} finally {
  await browser.close();
}
