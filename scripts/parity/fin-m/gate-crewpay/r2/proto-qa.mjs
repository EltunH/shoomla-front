// Gate finance-crew-pay-names round 2: QA-SEZON Məsrəf rows of the piece wage records MS-081 (approximate trees note)
// and MS-082 (per-worker note), read live from the owner data.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-m/gate-crewpay/r2/proto-qa.mjs [width]
import { chromium, openFin, show } from '../../../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'QA-SEZON' });
  for (const doc of ['MS-081', 'MS-082']) {
    await p.getByPlaceholder('axtar: tərəf, sənəd №, təsvir, məbləğ…').first().fill(doc);
    await p.waitForTimeout(600);
    show(`L ${doc}`, await p.locator('main tr.agri-row').evaluateAll((rs) => rs.map((r) => r.innerText.replace(/\s+/g, ' ').trim())));
  }
} finally {
  await browser.close();
}
