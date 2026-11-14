// Gate land-b16-b17 round 2, G-2 (a): the Gripler memo line of the f1k1 row card, its box against the material line
// (prototype P:740-742: indent 26, `sticky-note` 11 #d97706, 11px #92400e, line 1.4). Usage: node .../r2-memo.mjs
import { chromium, openApp } from '../proto.mjs';
const browser = await chromium.launch();
for (const width of [1280, 390]) {
  const p = await openApp(browser, '/orchards/f1k1?row=10', width, 900);
  await p.getByTestId('row-card').waitFor();
  await p.waitForTimeout(1200);
  console.log(width, await p.evaluate(() => {
    const card = document.querySelector('[data-testid="row-card"]');
    const memo = [...card.querySelectorAll('span')].find((e) => e.innerText.trim() === '#metr derinliye');
    const row = memo.parentElement;
    let line = row; while (line && !/Gripler/.test(line.innerText.split('\n')[0] ?? '')) line = line.parentElement;
    const r = row.getBoundingClientRect(), l = line.getBoundingClientRect(), c = getComputedStyle(row);
    const svg = row.querySelector('svg').getBoundingClientRect();
    return `memo row x ${Math.round(r.x - l.x)} from line, ${Math.round(r.width)}x${Math.round(r.height)} gap ${c.columnGap} margin ${c.marginTop}/${c.marginBottom} pad-start ${c.paddingInlineStart} margin-start ${c.marginInlineStart} | svg ${Math.round(svg.width)}x${Math.round(svg.height)}`;
  }));
  await p.context().close();
}
await browser.close();
