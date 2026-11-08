// A3-rest R1 (audit AR-04, AR-05, AR-06) on the app: Müştərilər header sort (asc / desc / off, arrows), the balance
// link (style, title, target), the detail balance link, and the 390 phone card line. Prototype side:
// scripts/parity/shell/registry-parties.mjs proto (map wiki/prototype/Registry Parties Logic.md «Live checks»).
// Usage: node scripts/parity/shell/registry-r1.mjs [width]
import { chromium, openApp, show } from '../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const names = (p) =>
  p.evaluate(() => {
    const table = [...document.querySelectorAll('table')].find((t) => t.offsetParent);
    if (table) return [...table.querySelectorAll('tbody tr')].map((r) => r.querySelector('button')?.innerText.trim());
    return [...document.querySelectorAll('li')].filter((l) => l.offsetParent).map((l) => l.innerText.split('\n').filter(Boolean).join(' / '));
  });

try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/registry/customers');
  await p.waitForTimeout(1200);
  show('R0 rows', await names(p));
  if (width >= 820) {
    const head = p.locator('th', { hasText: /^Balans/ }).locator('button');
    show('R0 header style', await head.evaluate((b) => { const s = getComputedStyle(b); const th = getComputedStyle(b.closest('th')); return `${b.innerText} ${s.cursor} us:${s.userSelect} | th ${th.fontSize}/${th.fontWeight} ${th.color} ${th.textTransform}`; }));
    for (const n of [1, 2, 3]) {
      await head.click();
      await p.waitForTimeout(200);
      show(`R${n} after ${n} click(s)`, [await head.innerText(), await names(p)]);
    }
    const link = p.locator('tbody button', { hasText: /₼/ }).first();
    show('R4 balance link', await link.evaluate((b) => { const s = getComputedStyle(b); return `${b.innerText} ${s.fontSize}/${s.fontWeight} ${s.color} ${s.textDecorationLine} off ${s.textUnderlineOffset} ${s.cursor} title=${b.title}`; }));
    await link.click();
    await p.waitForTimeout(1200);
    show('R5 after link', [p.url(), await p.locator('main button[aria-pressed="true"]').allInnerTexts()]);
  }
} finally {
  await browser.close();
}
