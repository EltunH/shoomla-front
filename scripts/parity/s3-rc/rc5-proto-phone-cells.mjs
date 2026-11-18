// Group RC, slice RC5: at 390, where the task table's cells land (the material toggle, the norm input, the switch) and
// whether any container scrolls them into view. Prototype, owner data, Sahib, Quba Bağı.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-rc/rc5-proto-phone-cells.mjs
import { chromium, openAs, tab, show, wait } from './rc56-lib.mjs';
const browser = await chromium.launch();
try {
  const p = await openAs(browser, 390);
  await tab(p, 390, 'tasks');
  show('tables', await p.evaluate(() => [...document.querySelectorAll('main table')].map((t) => { const r = t.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} visible ${!!t.offsetParent} rows ${t.querySelectorAll('tbody tr').length}`; })));
  show('Budama tds', await p.evaluate(() => { const tr = [...document.querySelectorAll('main table tbody tr')].find((r) => r.querySelector('td')?.innerText.trim() === 'Budama'); return [...tr.querySelectorAll('td')].map((td) => { const r = td.getBoundingClientRect(); return `${Math.round(r.x)}+${Math.round(r.width)}`; }); }));
  show('ancestors overflow', await p.evaluate(() => { const out = []; let e = document.querySelector('main table'); while (e && e !== document.body) { const c = getComputedStyle(e); if (c.overflowX !== 'visible' || c.overflow !== 'visible') out.push(`${e.tagName} ox ${c.overflowX} cw ${e.clientWidth} sw ${e.scrollWidth}`); e = e.parentElement; } return out; }));
  // try a horizontal scroll on the card
  const moved = await p.evaluate(() => { let e = document.querySelector('main table').parentElement; let best = null; while (e && e !== document.body) { if (e.scrollWidth > e.clientWidth + 1) { best = e; break; } e = e.parentElement; } if (!best) return 'no scrollable ancestor'; best.scrollLeft = 400; return `${best.tagName} scrollLeft ${best.scrollLeft}`; });
  show('scroll attempt', moved);
  await wait(p, 200);
  show('toggle hit test', await p.evaluate(() => { const tr = [...document.querySelectorAll('main table tbody tr')].find((r) => r.querySelector('td')?.innerText.trim() === 'Budama'); const b = tr.querySelectorAll('td')[3].querySelector('button'); const r = b.getBoundingClientRect(); const x = r.x + r.width / 2; const y = r.y + r.height / 2; const hit = document.elementFromPoint(Math.min(x, 389), y); return `center ${Math.round(x)},${Math.round(y)} inViewport ${x < 390} hit ${hit?.tagName} ${hit === b || b.contains(hit)}`; }));
} finally { await browser.close(); }
