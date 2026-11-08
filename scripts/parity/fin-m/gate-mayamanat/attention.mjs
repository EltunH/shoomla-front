// Gate finance-maya-whole-manat, context: the Maya attention list amounts on the app (prototype P:12191-12194 uses
// `fmt(Math.round(x))`). Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//   scripts/parity/fin-m/gate-mayamanat/attention.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  await p.goto('http://localhost:5173/finance?tab=cost-price');
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1500);
  const head = p.getByRole('button', { name: /Maya hesabında diqqət/ });
  if (await head.count()) { await head.click(); await p.waitForTimeout(400); }
  console.log(JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /Ətraflı|Bağla/.test(b.innerText)).map((b) => b.textContent.replace(/ /g, '·')))));
} finally {
  await browser.close();
}
