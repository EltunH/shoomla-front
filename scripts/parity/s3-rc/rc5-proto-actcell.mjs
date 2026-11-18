// Group RC, slice RC5: the action cell of a user task row on the prototype (pencil and the trash button of `isAct`,
// P:9958, markup P:2836): titles, sizes, and what the trash click opens.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-rc/rc5-proto-actcell.mjs [width]
import { chromium, openAs, tab, farm, show, wait, modal, M, rowByName, st } from './rc56-lib.mjs';
const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openAs(browser, width);
  await farm(p, 'QA-Bağ'); await tab(p, width, 'tasks');
  const cell = rowByName(p, 'QA-Tor çəkmə').locator('td').last();
  show('X action cell buttons', await cell.locator('button').evaluateAll((a) => a.map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${b.title}|${Math.round(r.width)}x${Math.round(r.height)}|${c.borderTopColor}|${c.borderRadius}|${c.color}|${b.innerHTML.match(/data-lucide="([^"]+)"/)?.[1] ?? b.querySelector('svg')?.getAttribute('class')}`; })));
  const del = cell.locator('button').nth(1);
  if (await del.count()) { await del.click(); await wait(p, 400); show('X trash click', await modal(p)); }
  else show('X trash', 'no second button');
} finally { await browser.close(); }
