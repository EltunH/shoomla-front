// Gate FW-01b (round 1), app: the dialog farm across a header farm round trip only (no «Jurnal» click).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw01b/keep-header.mjs
import { chromium, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';
const pause = (p, ms = 600) => p.waitForTimeout(ms);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, 1280, 'sahib@shoomla.az', '/field-work');
  const pick = async (re) => { await p.locator('button[aria-label^="Bağ seçimi:"]').click(); await pause(p, 300); await p.getByRole('menuitemradio', { name: re }).click(); await pause(p, 1200); };
  const todayLine = () => p.locator('main').evaluate((e) => { const l = e.innerText.split('\n').map((t) => t.trim()).filter(Boolean); return l[l.findIndex((t) => /^Günlük davamiyyət/.test(t)) + 1]; });
  await pick(/^Bütün bağlar/);
  await p.getByRole('button', { name: 'Davamiyyət tabeli' }).click(); await pause(p, 1200);
  await p.getByRole('button', { name: 'Davamiyyət yaz' }).click(); await pause(p);
  await p.getByRole('dialog').getByRole('combobox', { name: 'Bağ' }).selectOption('f2'); await pause(p);
  await p.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click(); await pause(p);
  show('H1 after picking Şamaxı', await todayLine());
  await pick(/^Quba Bağı/);
  show('H2 tab still attendance on Quba?', await p.getByRole('button', { name: 'Davamiyyət tabeli' }).getAttribute('aria-pressed'));
  await pick(/^Bütün bağlar/);
  show('H3 tab pressed', await p.getByRole('button', { name: 'Davamiyyət tabeli' }).getAttribute('aria-pressed'));
  show('H3b today line back on Bütün bağlar', await todayLine());
  await p.getByRole('button', { name: 'Davamiyyət yaz' }).click(); await pause(p);
  show('H4 dialog farm', await p.getByRole('dialog').locator('select').first().evaluate((s) => s.selectedOptions[0].text));
} finally { await browser.close(); }
