// S3 B8b gate round 2, prototype side (owner data, Quba Bağı). Mode `season`: the f1|Alma season starts 2025-07-08
// instead of 2026-07-08 (one season across the year line); GS-029's take points at a lot that is gone (LT-999).
// Prints the season options and the GS rows under each season: which year a lot sale, a lot sale whose lot is gone
// and a sale without lots get (`_sz`, P:12511).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b8/gate-b8b-r2-proto.mjs [season] [width]
import { chromium, openFin, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[3] ?? 1280);
const mutate = (u) => {
  u.userSeasons['f1|Alma'][0].start = '2025-07-08';
  u.userFin.find((r) => r.docNo === 'GS-029').lotTake[0].lotId = 'LT-999';
};

const browser = await chromium.launch();
try {
  const p = await openFin(browser, width, { tab: 'Göndərmələr', farm: 'Quba Bağı', mutate });
  await p.getByText('Hamısı', { exact: false }).first().click().catch(() => {});
  await p.waitForTimeout(600);
  const sel = p.locator('select').filter({ hasText: 'Bütün sezonlar' }).first();
  const opts = await sel.evaluate((s) => [...s.options].map((o) => o.text)).catch(() => null);
  show('season options', opts);
  for (const opt of (opts ?? []).filter((o) => /^Sezon/.test(o))) {
    await sel.selectOption({ label: opt });
    await p.waitForTimeout(600);
    // «Daha çox» pages: open them all.
    for (let i = 0; i < 5; i++) {
      const more = p.getByText(/^Daha çox/).first();
      if (!(await more.count())) break;
      await more.click().catch(() => {});
      await p.waitForTimeout(300);
    }
    const rows = await p.locator('tr').allInnerTexts();
    show(`${opt}`, rows.map((r) => r.split('\n')[0].trim().split(' ')[0]).filter((r) => /^GS-/.test(r)));
  }
} finally {
  await browser.close();
}
