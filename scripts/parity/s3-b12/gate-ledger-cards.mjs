// Gate F-B12-2: every phone parcel card of the land list, prototype or app. Per card: label, card height, chips row
// (y relative to the card, height), the tenure badge box (w x h, padding, radius, font, colour, background) and the
// chip texts. Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/gate-ledger-cards.mjs proto|app [width] [farm|login] [farm]
//   proto: third argument is the farm (default «QA-SEZON»); app: the login (default sezon@shoomla.az), fourth the farm
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 390);
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const browser = await chromium.launch();
try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Bağlar & Torpaq');
    await p.locator('header button').nth(1).click();
    await p.waitForTimeout(400);
    await p.locator('header .agri-row').getByText(process.argv[4] ?? 'QA-SEZON', { exact: true }).first().click();
    await p.waitForTimeout(900);
  } else {
    p = await openApp(browser, '/orchards', width, 900, process.argv[4] ?? 'sezon@shoomla.az');
    await p.waitForTimeout(1200);
    if (process.argv[5]) {
      await p.locator('header button').filter({ hasText: /Bağ/ }).first().click();
      await p.waitForTimeout(400);
      await p.getByRole('option', { name: process.argv[5] }).or(p.getByText(process.argv[5], { exact: true })).last().click();
      await p.waitForTimeout(1200);
    }
  }
  const out = await p.evaluate(() => {
    const r1 = (v) => Math.round(v * 10) / 10;
    const labels = [...document.querySelectorAll('main *')].filter(
      (e) => e.offsetParent && e.children.length === 0 && /^\d+-(ci|cı|cu|cü) (kvartal|parsel)$/.test(e.textContent.trim()),
    );
    return labels.map((label) => {
      let card = label;
      while (card && getComputedStyle(card).borderTopWidth === '0px') card = card.parentElement;
      const cr = card.getBoundingClientRect();
      const chips = [...card.querySelectorAll('*')].find((e) => getComputedStyle(e).flexWrap === 'wrap');
      const badge = chips?.children[0];
      const b = badge?.getBoundingClientRect();
      const bs = badge && getComputedStyle(badge);
      const ch = chips?.getBoundingClientRect();
      return `${label.textContent.trim()} card h${r1(cr.height)} | chips y${ch ? r1(ch.y - cr.y) : '-'} h${ch ? r1(ch.height) : '-'} | badge ${b ? `${r1(b.width)}x${r1(b.height)} pad ${bs.padding} rad ${bs.borderRadius} ${bs.fontSize}/${bs.fontWeight} ${bs.color} ${bs.backgroundColor}` : '-'} | ${chips ? [...chips.children].map((c) => c.textContent.trim()).join(' / ') : ''}`;
    });
  });
  console.log(`${side} ${width}:\n${out.join('\n')}`);
} finally {
  await browser.close();
}
