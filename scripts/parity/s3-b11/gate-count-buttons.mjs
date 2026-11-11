// Gate S3 B11e1 (round 1): the «Sayım» segment button and the first row trash on both sides (size, colours, cursor,
// hover background). Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-count-buttons.mjs proto|app [width]
import { chromium, openApp, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const info = (loc) => loc.evaluate((b) => { const s = getComputedStyle(b); const r = b.getBoundingClientRect(); const i = b.querySelector('svg'); return `${Math.round(r.width)}x${Math.round(r.height)} @${Math.round(r.x)},${Math.round(r.y)} bd ${s.borderTopColor} bg ${s.backgroundColor} rad ${s.borderRadius} pad ${s.padding} ${s.fontSize}/${s.fontWeight} cur ${s.cursor} icon ${i ? `${Math.round(i.getBoundingClientRect().width)} ${getComputedStyle(i).color}` : '-'} vw ${document.documentElement.scrollWidth}`; });

try {
  const p = side === 'proto' ? await openProto(browser, width) : await openApp(browser, '/materials', width);
  if (side === 'proto') { await protoNav(p, width, 'Materiallar & Anbar'); await p.getByRole('button', { name: /^Tara$/ }).first().click(); }
  else { await p.getByText('Anbarda', { exact: true }).first().waitFor(); await p.getByRole('button', { name: 'Tara', exact: true }).click(); }
  await p.waitForTimeout(900);
  const say = p.getByRole('button', { name: /^Sayım$/ }).first();
  show('B1 Sayım', await info(say));
  await say.hover();
  await p.waitForTimeout(250);
  show('B1 Sayım hover', await info(say));
  const trash = side === 'proto' ? p.locator('button[title="Sil (yalnız qəbzsiz növ)"]').first() : p.getByRole('button', { name: /^Sil \(yalnız qəbzsiz növ\)/ }).first();
  show('B2 trash', await info(trash));
  await trash.hover();
  await p.waitForTimeout(250);
  show('B2 trash hover', await info(trash));
} finally {
  await browser.close();
}
