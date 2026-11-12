// S3 B12: every row of QA-SEZON (all groups opened) on the prototype: «Meyvə · Sort» text, Ağac, band runs. Shows
// kvartals whose plantings have no live tree (sorts «—» or not, band coloured or grey), P:10595, P:10869-10871.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/zero-proto.mjs
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const browser = await chromium.launch();
try {
  const p = await openProto(browser, 1280);
  await protoNav(p, 1280, 'Bağlar & Torpaq');
  await p.locator('header button').nth(1).click(); await p.waitForTimeout(400);
  await p.locator('header .agri-row').getByText('QA-SEZON', { exact: true }).first().click(); await p.waitForTimeout(900);
  const more = p.locator('main button', { hasText: /kvartal göstər|Göstər — / });
  while (await more.count()) { await more.first().click(); await p.waitForTimeout(400); }
  const rows = await p.evaluate(() => [...document.querySelectorAll("main div")].filter((d) => d.offsetParent && getComputedStyle(d).display === "grid" && getComputedStyle(d).cursor === "pointer").map((r) => {
    const band = [...r.querySelectorAll('div')].find((d) => getComputedStyle(d).height === '7px');
    const cells = r.innerText.split('\n').map((x) => x.trim()).filter(Boolean);
    return `${cells.join(' | ')} || ${band ? [...band.children].map((x) => `${x.style.flex.split(' ')[0]}:${getComputedStyle(x).backgroundColor}`).join(' ') : '-'}`;
  }));
  console.log(rows.join('\n'));
} finally {
  await browser.close();
}
