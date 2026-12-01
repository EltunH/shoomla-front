// Gate BG1a round 1, checker A: «Vahidlər» sort (I-16): «Vahid» 1×/2×/3×, «Qısaltma» 1×, «Status» 1×, the sort after
// visiting «İtki səbəbləri» and back, and the search query per tab (Q202 a) - Sahib, 1280, client-side navigation.
// Usage: node scripts/parity/gates/bg1a/A-units-sort.mjs
import { chromium, openApp } from '../../proto.mjs';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const col = (p, i) => p.evaluate((i) => [...document.querySelectorAll('main tbody tr')].map((tr) => tr.querySelectorAll('td')[i]?.innerText.trim()), i);
const heads = (p) => p.evaluate(() => [...document.querySelectorAll('main th')].map((t) => t.innerText.trim()).join(' | '));
try {
  const p = await openApp(browser, '/registry/units', 1280);
  await wait(p, 1200);
  const th = (name) => p.locator('main th').filter({ hasText: new RegExp(`^${name}`, 'i') }).locator('button').first();
  show('initial', await col(p, 0));
  for (let i = 1; i <= 3; i++) { await th('Vahid').click(); await wait(p, 300); show(`Vahid ${i}×`, { heads: await heads(p), rows: await col(p, 0) }); }
  await th('Qısaltma').click(); await wait(p, 300);
  show('Qısaltma 1×', { heads: await heads(p), rows: await col(p, 2) });
  await th('Qısaltma').click(); await th('Qısaltma').click(); await wait(p, 300);
  await th('Status').click(); await wait(p, 300);
  show('Status 1×', { heads: await heads(p), rows: await col(p, 0) });
  await th('Status').click(); await th('Status').click();
  await th('Vahid').click(); await wait(p, 300);
  await p.locator('main input[type=search]').fill('kilo'); await wait(p, 400);
  await p.getByRole('link', { name: 'İtki səbəbləri' }).first().click(); await wait(p, 1200);
  show('losses', { url: p.url(), heads: await heads(p), search: await p.locator('main input[type=search]').inputValue() });
  await p.getByRole('link', { name: 'Vahidlər' }).first().click(); await wait(p, 1200);
  show('back to units', { url: p.url(), heads: await heads(p), search: await p.locator('main input[type=search]').inputValue(), rows: await col(p, 0) });
} finally {
  await browser.close();
}
