// S3 B4 gate round 1 (app): every demo role on /materials — strip, banner, the Yararsız lines, and what the
// stock-summary / stock-disposals answers carry (money fields for a role without money).
// Usage: node scripts/parity/s3-b4/gate-app-roles.mjs [width]
import { chromium, login, show, figures, groupLines, bodies, pickFarm } from './gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
for (const who of ['sahib', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis', 'yeni']) {
  const p = await login(browser, { width, email: `${who}@shoomla.az` });
  const url = p.url();
  const tabText = await p.locator('main').innerText().catch(() => '');
  show(`${who} url`, { url, head: tabText.split('\n').slice(0, 6) });
  show(`${who} figures`, await figures(p));
  show(`${who} Yararsız`, await groupLines(p, 'Yararsız'));
  const b = await bodies(p);
  for (const [k, v] of Object.entries(b)) {
    if (k.includes('stock-disposals')) show(`${who} disposals body ${k}`, (v.items ?? v.data ?? v).map?.((d) => ({ id: d.id, reason: d.reason, value: d.value, unitPrice: d.unitPrice, origin: d.origin, parcelName: d.parcelName })) ?? v);
    if (k.includes('stock-summary')) show(`${who} summary ${k}`, { valueInStock: v.valueInStock, priced: v.pricedBatchCount, unpriced: v.unpricedBatchCount, priceless: v.pricelessCount });
  }
  if (who === 'sahib') {
    for (const farm of ['Bütün bağlar', 'Şamaxı', 'Quba']) {
      await pickFarm(p, farm).catch((e) => show('pickFarm fail', e.message));
      show(`sahib ${farm} figures`, await figures(p));
      show(`sahib ${farm} Yararsız`, await groupLines(p, 'Yararsız'));
    }
  }
  await p.context().close();
}
await browser.close();
