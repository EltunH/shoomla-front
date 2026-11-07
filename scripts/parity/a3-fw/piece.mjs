// A3-rest FW-04: the detail «İŞƏ GÖRƏ ÖDƏNİŞ» block on the prototype or the app.
// Map: wiki/prototype/Field Work Detail Logic.md §3.2. Prototype: the first owner journal line whose detail has the
// block (Sİ-074 «İşə görə» in the owner data); app: the mock's Sİ-015 (pending, 0,20 ₼ per tree).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/piece.mjs [proto|app] [width] [docNo]
import { chromium } from '@playwright/test';
import { open, show } from '../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const docNo = process.argv[4] ?? (side === 'proto' ? 'Sİ-074' : 'Sİ-015');
const browser = await chromium.launch();
try {
  const p = await open(browser, side, width, side === 'proto' ? { noNav: true } : {});
  if (side === 'proto') await protoNav(p, width, 'Sahə işləri');
  else {
    await p.goto('http://localhost:5173/field-work');
    await p.waitForTimeout(1000);
    const clear = p.getByRole('button', { name: 'Təmizlə' });
    if (await clear.count()) await clear.first().click();
  }
  await p.waitForTimeout(900);
  await p.getByText(docNo, { exact: true }).first().click();
  await p.waitForTimeout(800);
  const out = await p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const head = [...document.querySelectorAll('*')].find((e) => vis(e) && e.children.length === 0 && e.innerText?.trim() === 'İŞƏ GÖRƏ ÖDƏNİŞ');
    if (!head) return null;
    const box = head.nextElementSibling;
    const css = (e, props) => {
      const c = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      const o = { w: Math.round(r.width), h: Math.round(r.height) };
      for (const k of props) o[k] = c[k];
      return o;
    };
    return {
      head: css(head, ['fontSize', 'fontWeight', 'color', 'letterSpacing', 'marginTop', 'marginBottom']),
      box: box ? css(box, ['borderTopColor', 'borderRadius']) : null,
      text: box ? box.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null,
    };
  });
  show(`${docNo} piece block`, out);
} finally {
  await browser.close();
}
