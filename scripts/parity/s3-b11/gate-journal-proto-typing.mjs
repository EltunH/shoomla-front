// Gate S3 B11c (round 1), prototype: does the journal search apply per keystroke or on change (P:3110 `onChange`)?
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-journal-proto-typing.mjs
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const cnt = (p) => p.evaluate(() => [...document.querySelectorAll('span')].find((s) => / qəbz$/.test(s.innerText))?.innerText);
try {
  const p = await openProto(browser, 1280);
  await protoNav(p, 1280, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await p.waitForTimeout(700);
  const q = p.locator('input[placeholder="axtar: №, növ, tərəf, qeyd…"]');
  await q.click();
  await p.keyboard.type('zzz', { delay: 80 });
  await p.waitForTimeout(600);
  show('T1 typed «zzz», focus kept', await cnt(p));
  await p.keyboard.press('Tab');
  await p.waitForTimeout(600);
  show('T2 after Tab (blur → change)', await cnt(p));
} finally {
  await browser.close();
}
