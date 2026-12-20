// LT3 draft inventory: secondary text on each «Maliyyə» tab at 1280 (muted / subtle colour or <= 12px leaf text in
// main, dialogs excluded), plus card rows (tops / heights) per grid. Read-only; the app must run on :5173 (MSW).
// Usage: node scripts/parity/lt/finance-text.mjs   Writes out/finance-text.json and a PNG per tab to scripts/parity/lt/out.
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
mkdirSync(OUT, { recursive: true });
const TABS = ['income', 'opex', 'cash', 'cost-price', 'capex', 'shipments', 'storage-lots', 'write-offs'];
const browser = await chromium.launch();
const result = {};
try {
  const p = await openApp(browser, '/finance', 1280, 1000);
  for (const tab of TABS) {
    await p.goto(`http://localhost:5173/finance?tab=${tab}`);
    await p.waitForTimeout(1500);
    result[tab] = await p.evaluate(() => {
      const main = document.querySelector('main');
      const seen = new Set();
      const lines = [];
      for (const el of main.querySelectorAll('p, span, div, small, li, h2, h3, h4')) {
        if (el.closest('[role="dialog"], table, nav, button, label, select, option')) continue;
        const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
        if (own.length < 4) continue;
        const cs = getComputedStyle(el);
        const muted = cs.color === 'rgb(100, 116, 139)' || cs.color === 'rgb(148, 163, 184)';
        const small = parseFloat(cs.fontSize) <= 12;
        if (!muted && !small) continue;
        const text = el.innerText.replace(/\s+/g, ' ').trim();
        if (seen.has(text) || el.offsetParent === null) continue;
        seen.add(text);
        lines.push({ text: text.slice(0, 160), color: muted ? cs.color : '-', size: cs.fontSize, y: Math.round(el.getBoundingClientRect().y) });
      }
      const grids = [...main.querySelectorAll('.grid')].map((g) => ({
        cls: g.className,
        kids: [...g.children].map((c) => {
          const r = c.getBoundingClientRect();
          return `${Math.round(r.y)}/${Math.round(r.height)}`;
        }),
      }));
      return { lines, grids };
    });
    await p.screenshot({ path: `${OUT}finance-${tab}-1280.png`, fullPage: true });
  }
} finally {
  await browser.close();
}
writeFileSync(`${OUT}finance-text.json`, JSON.stringify(result, null, 1));
for (const [tab, r] of Object.entries(result)) console.log(tab, r.lines.length, 'lines', r.grids.length, 'grids');
