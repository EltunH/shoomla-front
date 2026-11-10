// S3 B8b (audit F2-01): load cards of lot sales on the prototype (owner data: GS-016 mixed lot + stock, GS-015 whole
// lot, GS-030 purchase lot, GS-029 lot-only sort). Map: wiki/prototype/Finance Shipments Logic.md §1.1, §3.1.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b8/proto-card.mjs [width] [docNos comma separated]
import { chromium, openFin, modal, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const docs = (process.argv[3] ?? 'GS-016,GS-015,GS-030,GS-029').split(',');
const browser = await chromium.launch();
try {
  const p = await openFin(browser, width, { tab: 'Göndərmələr', farm: 'Quba Bağı' });
  await p.getByText('Hamısı', { exact: false }).first().click().catch(() => {});
  await p.waitForTimeout(600);
  for (const doc of docs) {
    const row = p.locator('tr, .agri-row').filter({ hasText: doc }).first();
    show(`L ${doc} list row`, (await row.innerText().catch(() => '')).replace(/\s+/g, ' '));
    await row.click().catch(() => {});
    await p.waitForTimeout(700);
    const m = await modal(p);
    show(`C ${doc} card`, m?.text.filter((x) => /Lotdan|İstehsal|CƏM MAYA|SATIŞ|NET|kq ×|natamam|silinmiş/.test(x)));
    await p.keyboard.press('Escape');
    await p.getByRole('button', { name: 'Bağla' }).last().click().catch(() => {});
    await p.waitForTimeout(400);
  }
} finally {
  await browser.close();
}
