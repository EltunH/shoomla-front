// S3 B9 (audit M-01, M-06): Materiallar › Anbar «Sahədə işlək» group and orphan rows on the prototype.
// Map: wiki/prototype/Materials Stock Logic.md §8-§10, Materials Stock Dialogs Logic.md (orphan dialogs).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b9/proto.mjs [width] [farm] [orphan]
// orphan: kvartal «Alma bağı · 1-ci kvartal» of Quba is cut to 40 rows in this browser session, so its field rows past 40
// become orphans.
import { chromium, openFin, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const farm = process.argv[3] ?? 'Quba Bağı';
const orphan = process.argv[4] === 'orphan';
const browser = await chromium.launch();
try {
  const p = await openFin(browser, width, { farm, noNav: true, mutate: orphan ? (u) => { u.__b9 = true; } : undefined });
  if (width < 960) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Materiallar' }).first().click();
  await p.waitForTimeout(900);
  const group = p.locator('div').filter({ hasText: /^Sahədə işlək/ }).first();
  const groupCard = await p.evaluate(() => {
    const cards = [...document.querySelectorAll('div')].filter((e) => e.offsetParent && /^Sahədə işlək\s*Sahəyə qoyulub/.test(e.innerText.trim()) && e.innerText.length < 20000);
    const c = cards.at(-1)?.closest('div[style*="border-radius: 14px"]') ?? cards.at(-1);
    return c ? c.innerText.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 40) : null;
  });
  show('G0 group', groupCard);
  // Open the first three material rows of the group.
  const rows = p.locator('.agri-row').filter({ hasText: /yer/ });
  for (let i = 0; i < Math.min(3, await rows.count()); i++) { await rows.nth(i).click().catch(() => {}); await p.waitForTimeout(300); }
  show('G1 opened', await p.evaluate(() => {
    const cards = [...document.querySelectorAll('div')].filter((e) => e.offsetParent && /^Sahədə işlək\s*Sahəyə qoyulub/.test(e.innerText.trim()));
    const c = cards.at(-1)?.closest('div[style*="border-radius: 14px"]') ?? cards.at(-1);
    return c ? c.innerText.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 60) : null;
  }));
} finally {
  await browser.close();
}
