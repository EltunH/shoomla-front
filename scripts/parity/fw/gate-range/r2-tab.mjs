// Gate journal range round 2: the «Davamiyyət tabeli» tab and its month across a module round trip and a header farm
// switch, both sides. Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//   scripts/parity/fw/gate-range/r2-tab.mjs <proto|app> [width]
import { chromium, openProto, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';
import { protoFarm, protoNav } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const P = side === 'proto';
const pause = (p, ms = 900) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const state = (p) =>
  p.evaluate(() => ({
    tabs: [...document.querySelectorAll('button')].filter((b) => /^(Jurnal|Davamiyyət tabeli)$/.test(b.innerText.trim())).map((b) => `${b.innerText.trim()}:${getComputedStyle(b).backgroundColor}`),
    month: document.querySelector('input[type=month]')?.value ?? null,
  }));
async function nav(p, label) {
  if (P) return protoNav(p, width, label);
  if (width < 960) { await p.getByRole('button', { name: /menyu|Menyu|naviq/i }).first().click().catch(() => {}); await pause(p, 400); }
  await p.getByRole('link', { name: label }).first().click();
  await pause(p);
}
async function farm(p, name) {
  if (P) return protoFarm(p, name);
  await p.locator('button[aria-label^="Bağ seçimi:"]').click(); await pause(p, 300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click(); await pause(p, 1200);
}
try {
  const p = P ? await openProto(browser, width, { noNav: true }) : await openApp(browser, width, 'sahib@shoomla.az', '/field-work');
  if (P) await protoNav(p, width, 'Sahə işləri');
  await (P ? p.locator('button', { hasText: /^Davamiyyət tabeli$/ }) : p.getByRole('button', { name: 'Davamiyyət tabeli' })).click();
  await pause(p, 1200);
  await p.locator('input[type=month]').fill('2026-10');
  await pause(p);
  show('T1 attendance tab, month 2026-10', await state(p));
  await nav(p, P ? 'Əkmələr & Mövsümlər' : 'Əkmələr');
  await nav(p, 'Sahə işləri');
  await pause(p, 1200);
  show('T2 after a module round trip', await state(p));
  await (P ? p.locator('button', { hasText: /^Davamiyyət tabeli$/ }) : p.getByRole('button', { name: 'Davamiyyət tabeli' })).click();
  await pause(p, 1200);
  await p.locator('input[type=month]').fill('2026-10');
  await pause(p);
  await farm(p, P ? 'QA-SEZON' : 'Şamaxı Bağı');
  show('T3 after a header farm switch', await state(p));
} finally {
  await browser.close();
}
