// S3 B12a gate G-1 follow-up: the empty-orchard card above the KPI row, prototype (owner data, «Test») or app (yeni@,
// Test Bağı): the card box, padding, border, and every visible leaf inside it (text, box relative to the card, font),
// plus the KPI grid top. Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/empty-card-geo.mjs proto|app [width]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const browser = await chromium.launch();

try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Bağlar & Torpaq');
    await p.locator('header button').nth(1).click();
    await p.waitForTimeout(400);
    await p.locator('header .agri-row').getByText('Test', { exact: true }).first().click();
    await p.waitForTimeout(900);
  } else {
    p = await openApp(browser, '/orchards', width, 900, 'yeni@shoomla.az');
    await p.waitForTimeout(1500);
  }
  const out = await p.evaluate(() => {
    const title = [...document.querySelectorAll('main *')].find(
      (e) => e.children.length === 0 && e.textContent.trim() === 'Bu bağda hələ kvartal yoxdur',
    );
    let card = title.parentElement;
    while (card && getComputedStyle(card).borderTopWidth === '0px') card = card.parentElement;
    const cr = card.getBoundingClientRect();
    const cs = getComputedStyle(card);
    const leaves = [...card.querySelectorAll('*')]
      .filter((e) => e.offsetParent && (e.children.length === 0 || e.tagName === 'svg' || e.tagName === 'BUTTON'))
      .filter((e) => !e.closest('svg') || e.tagName === 'svg')
      .map((e) => {
        const r = e.getBoundingClientRect();
        const c = getComputedStyle(e);
        return {
          tag: e.tagName,
          t: (e.textContent || '').trim().slice(0, 90),
          x: Math.round(r.x - cr.x),
          y: Math.round(r.y - cr.y),
          w: Math.round(r.width),
          h: Math.round(r.height),
          f: `${c.fontSize}/${c.fontWeight} lh:${c.lineHeight} ${c.color}`,
        };
      });
    const grid = [...document.querySelectorAll('main div')].find(
      (d) => d.offsetParent && getComputedStyle(d).display === 'grid' && /Ümumi sahə/.test(d.innerText),
    );
    return {
      card: { y: Math.round(cr.y), w: Math.round(cr.width), h: Math.round(cr.height), pad: cs.padding, border: `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`, radius: cs.borderRadius, mb: cs.marginBottom },
      leaves,
      kpiTop: grid ? Math.round(grid.getBoundingClientRect().y) : null,
    };
  });
  console.log(`${side} ${width}: ${JSON.stringify(out)}`);
} finally {
  await browser.close();
}
