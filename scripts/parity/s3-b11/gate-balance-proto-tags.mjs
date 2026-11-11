// Gate S3 B11b: the «bağ» / «tərəf» tag styles on the prototype in the balance rows, the location detail and «harada nə qədər».
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-balance-proto-tags.mjs [width]
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const tags = (p, root) => p.evaluate((root) => [...document.querySelectorAll(root)].filter((e) => e.offsetParent).flatMap((r) => [...r.querySelectorAll('span')].filter((s) => /^(bağ|tərəf)$/.test(s.innerText.trim()))).map((s) => { const c = getComputedStyle(s); const b = s.getBoundingClientRect(); return [s.innerText, Math.round(b.width), Math.round(b.height), c.backgroundColor, c.padding, c.borderRadius, c.display, s.getAttribute('style')]; }), root);
try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await p.waitForTimeout(700);
  show('rows', await tags(p, 'div[title="Klik — ətraflı"]'));
  await p.locator('div[title="Klik — ətraflı"]').nth(1).click();
  await p.waitForTimeout(400);
  show('tld', await tags(p, 'div.agri-modal-card'));
  await p.locator('div.agri-modal-card button', { hasText: /^Bağla$/ }).last().click();
  await p.locator('[title="Harada nə qədər — klik"]').first().click({ position: { x: 20, y: 10 } });
  await p.waitForTimeout(400);
  show('ttw', await tags(p, 'div.agri-modal-card'));
} finally {
  await browser.close();
}
