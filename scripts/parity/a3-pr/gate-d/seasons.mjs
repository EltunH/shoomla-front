// Gate A3-PR D: the seasons note (P:6935-6937, P:13557-13564). Owner data: Şamaxı Bağı «1-ci kvartal» Mədrəsə and
// «2-ci kvartal» Bayanşirə carry 3 seasons and no work entries → plain delete with the orange note, card 880 wide.
// Same plantings in the app mock (e8, e9). Then «Sil» on it (single click): toast, closed.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-d/seasons.mjs [proto|app] [width] [n parcel] [confirm]
import { chromium, open, show, read, toasts, isOpen, protoNav, protoFarm } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const n = Number(process.argv[4] ?? 0);
const confirm = process.argv[5] === 'confirm';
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
  show('S0 parcels', (await parcels.allInnerTexts()).map((t) => t.replace(/\s*\n\s*/g, ' | ').slice(0, 60)));
  await parcels.nth(n).click();
  await p.waitForTimeout(800);
  const members = side === 'proto' ? p.locator('[data-screen-label="Kvartal detalı"] .agri-row') : p.locator('li [aria-expanded]');
  show('S1 plantings', (await members.allInnerTexts()).map((t) => t.replace(/\s*\n\s*/g, ' | ')));
  await members.first().click();
  await p.waitForTimeout(500);
  const del =
    side === 'proto'
      ? members.first().locator('xpath=..').getByRole('button', { name: /^Sil$/ })
      : members.first().locator('xpath=ancestor::li[1]').getByRole('button', { name: /^Sil$/ });
  show('S2 Sil buttons', await del.count());
  await del.click();
  await p.waitForTimeout(1000);
  show('S3 dialog', await read(p));
  if (confirm) {
    await p.getByRole('button', { name: /^Sil$/ }).last().click();
    await p.waitForTimeout(900);
    show('S4 toasts / open', [await toasts(p), await isOpen(p)]);
    show('S5 plantings after', (await members.allInnerTexts()).map((t) => t.replace(/\s*\n\s*/g, ' | ')));
  }
} finally {
  await browser.close();
}
