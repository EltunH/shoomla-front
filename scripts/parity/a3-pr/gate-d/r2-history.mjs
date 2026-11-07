// Gate A3-PR D round 2: the planting «Tarixçə» of Şamaxı Bağı (parcel n: 0 Mədrəsə, 1 Bayanşirə) on both sides,
// because the round-1 fix seeds seasons for Bayanşirə (e9) in the app mock. Reads the season cards (P:1166-1187).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-d/r2-history.mjs [proto|app] [width] [n parcel]
import { chromium, open, show, protoNav, protoFarm } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const n = Number(process.argv[4] ?? 1);
const browser = await chromium.launch();
try {
  const p = await open(browser, side, width);
  if (side === 'proto') {
    await protoFarm(p, 'Şamaxı Bağı');
    await protoNav(p, width);
  } else {
    await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
    await p.getByText('Şamaxı Bağı', { exact: true }).last().click();
    await p.waitForTimeout(900);
  }
  const parcels =
    side === 'proto'
      ? p.locator('[data-screen-label="Kvartallar"] .agri-row')
      : p.locator('button').filter({ hasText: /^\d+-(ci|cü|cu|cı) (kvartal|parsel)/ });
  await parcels.nth(n).click();
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: /^Tarixçə$/ }).last().click();
  await p.waitForTimeout(1000);
  const cards = await p.evaluate(() =>
    [...document.querySelectorAll('div')]
      .filter((e) => {
        const c = getComputedStyle(e);
        return e.getClientRects().length && c.borderTopLeftRadius === '10px' && /^\d{4}\n/.test(e.innerText.trim());
      })
      .map((e) => e.innerText.trim().replace(/\s*\n\s*/g, ' | ')),
  );
  show('H1 season cards', cards);
} finally {
  await browser.close();
}
