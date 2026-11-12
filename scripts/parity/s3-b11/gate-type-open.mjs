// Gate S3 B11e2a (round 1), both sides: the header «Tara növü» button and the row pencil (box, colours, hover), and the
// receipt journal's top row after a new type with an opening stock 5 × 2 ₼.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-type-open.mjs <proto|app> [width]
import { chromium, openApp, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const look = (b) => b.evaluate((b) => { const s = getComputedStyle(b); const r = b.getBoundingClientRect(); const svg = b.querySelector('svg'); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize}/${s.fontWeight} ${s.color} bg ${s.backgroundColor} bd ${s.borderTopColor} pad ${s.padding} rad ${s.borderRadius} gap ${s.gap} cur ${s.cursor} title «${b.title}» svg ${svg ? Math.round(svg.getBoundingClientRect().width) + ' ' + getComputedStyle(svg).color : '-'}`; });
try {
  const p = side === 'proto' ? await openProto(browser, width) : await openApp(browser, '/materials', width);
  if (side === 'proto') await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 900);
  const hdr = p.getByRole('button', { name: /^Tara növü$/ });
  show('H header', await look(hdr));
  await hdr.hover();
  await wait(p, 250);
  show('H header hover', await look(hdr));
  const pen = side === 'proto' ? p.locator('[title="Harada nə qədər — klik"]').filter({ hasText: 'Plastik yeşik' }).first().locator('button[title="Redaktə"]') : p.getByRole('button', { name: 'Redaktə · Plastik yeşik' });
  show('P pencil', await look(pen));
  await pen.hover();
  await wait(p, 250);
  show('P pencil hover', await look(pen));
  // a new type with an opening stock, then the journal's top row
  await hdr.click();
  await wait(p, 900);
  const card = side === 'proto' ? p.locator('div.agri-modal-card').last() : p.getByRole('dialog').last();
  const fill = async (ph, v, nth = 0) => { const el = card.locator(`input[placeholder="${ph}"]`).nth(nth); await el.fill(v); await el.dispatchEvent('change'); await wait(p, 300); };
  await fill('məs. Bim (böyük yeşik)', 'Gate jurnal');
  await wait(p, 600);
  await fill('istəyə bağlı', '2');
  await fill('bu bağda indi neçə var', '5');
  await card.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(p, 1500);
  show('J journal top', await p.evaluate(() => [...document.querySelectorAll('tr.agri-row, tbody tr')].slice(0, 1).map((tr) => [...tr.children].map((c) => c.innerText.replace(/\n+/g, ' / ')).join(' | '))));
  show('J type row', await p.evaluate(() => [...document.querySelectorAll('[title="Harada nə qədər — klik"], main section li')].map((e) => e.innerText.replace(/\n+/g, ' · ')).filter((t) => /Gate jurnal/.test(t))));
} finally {
  await browser.close();
}
