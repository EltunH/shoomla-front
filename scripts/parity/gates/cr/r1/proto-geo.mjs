// Gate CR round 1: prototype row geometry (height, padding, cursor) of the rows the phase changed.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/cr/r1/proto-geo.mjs
// Output: scripts/parity/gates/cr/r1/out/proto-geo.txt
import { chromium, openProto } from '../../../proto.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out', 'proto-geo.txt');
const lines = [];
const log = (s) => {
  lines.push(s);
  console.log(s);
};
const clickText = async (page, re) => {
  const el = page.getByText(re).first();
  await el.click({ timeout: 8000 });
  await page.waitForTimeout(1200);
};
const measure = (page, label, finder) =>
  page
    .evaluate(finder)
    .then((r) => log(`${label}: ${JSON.stringify(r)}`))
    .catch((e) => log(`${label}: ERROR ${e.message.split('\n')[0]}`));

const browser = await chromium.launch();
try {
  for (const w of [1280, 390]) {
    const page = await openProto(browser, w, 900);
    try {
      await clickText(page, /^Bağlar & Torpaq$/);
      await measure(page, `PROTO land ${w}`, () => {
        const rows = [...document.querySelectorAll('div')].filter((d) => d.style.cursor === 'pointer' && (d.style.gridTemplateColumns || d.style.borderRadius === '12px') && /kvartal/i.test(d.innerText));
        const r = rows[0];
        if (!r) return 'no row';
        const b = r.getBoundingClientRect();
        return { n: rows.length, h: b.height, w: b.width, pad: getComputedStyle(r).padding, text: r.innerText.replace(/\s+/g, ' ').slice(0, 40) };
      });
    } catch (e) {
      log(`PROTO land ${w}: ${e.message.split('\n')[0]}`);
    }
    try {
      await clickText(page, /^Maliyyə$/);
      await clickText(page, /^Kassa$/);
      await clickText(page, /Alacaq — kənar/);
      await measure(page, `PROTO receivable ${w}`, () => {
        const r = document.querySelector('div[title^="Sətrə klik — tərəfin açıq borcunun"]');
        if (!r) return 'no row';
        const b = r.getBoundingClientRect();
        return { h: b.height, pad: getComputedStyle(r).padding, cursor: getComputedStyle(r).cursor, text: r.innerText.replace(/\s+/g, ' ').slice(0, 50) };
      });
    } catch (e) {
      log(`PROTO receivable ${w}: ${e.message.split('\n')[0]}`);
    }
    await page.context().close();
  }
} finally {
  await browser.close();
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, lines.join('\n') + '\n');
}
