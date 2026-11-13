// S3 B12b gate round 2 (G-2 re-check): every phone fruit-group header with its box (left, width, top), computed margin and
// the gap to the element drawn above it; before and after the first paging button is clicked (the opened group then
// ends with cards, so the next header follows a card).
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/gate2-b12b-heads.mjs proto|app [width] [farm]
//   defaults: 390; proto «QA-SEZON» (owner data), app sezon@ «Sezon Bağı» («Böyük Bağ» for the «Daha …» button)
import { chromium, openApp, openProto } from '../proto.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 390);
const farm = process.argv[4] ?? (side === 'proto' ? 'QA-SEZON' : 'Sezon Bağı');
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

const heads = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main') ?? document.body;
    const bgs = ['rgb(238, 242, 246)', 'rgb(238, 242, 247)', 'rgb(241, 245, 249)'];
    const all = [...main.querySelectorAll('*')].filter((e) => e.offsetParent !== null);
    const hs = all.filter((e) => {
      const c = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      return bgs.includes(c.backgroundColor) && /BAĞ/i.test((e.innerText ?? '').split('\n')[0]) && r.height > 20 && r.height < 50;
    });
    return hs.map((h) => {
      const c = getComputedStyle(h);
      const r = h.getBoundingClientRect();
      // The nearest visible box ending above this header (card, button, header), not an ancestor.
      let above = null;
      for (const e of all) {
        if (e.contains(h) || h.contains(e)) continue;
        const b = e.getBoundingClientRect();
        if (b.height === 0 || b.bottom > r.top + 0.5 || b.width < 200) continue;
        if (!above || b.bottom > above.b.bottom) above = { e, b };
      }
      return `${h.innerText.split('\n')[0].slice(0, 14)} x:${Math.round(r.left)} w:${Math.round(r.width)} m:${c.margin} gap:${above ? Math.round(r.top - above.b.bottom) : '-'} above:${above ? (above.e.tagName + ' ' + (above.e.innerText ?? '').trim().split('\n')[0].slice(0, 18)) : '-'}`;
    });
  });

async function pickProto(p, name) {
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(400);
  await p.locator('header .agri-row').getByText(name, { exact: true }).first().click();
  await p.waitForTimeout(900);
}

try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    if (width < 820) {
      await p.locator('button:visible').first().click();
      await p.waitForTimeout(500);
    }
    await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click();
    await p.waitForTimeout(800);
    await pickProto(p, farm);
  } else {
    p = await openApp(browser, '/orchards', width, 900, 'sezon@shoomla.az');
    await p.waitForTimeout(1500);
    if (farm !== 'Sezon Bağı') {
      await p.getByRole('button', { name: /Sezon Bağı|Böyük Bağ/ }).first().click();
      await p.waitForTimeout(300);
      await p.getByText(farm, { exact: true }).last().click();
      await p.waitForTimeout(1500);
    }
  }
  show('closed', await heads(p));
  await p.locator('main button:visible').filter({ hasText: /^(Göstər — |Daha \d+ )/ }).first().click();
  await p.waitForTimeout(800);
  show('first button clicked', await heads(p));
} finally {
  await browser.close();
}
