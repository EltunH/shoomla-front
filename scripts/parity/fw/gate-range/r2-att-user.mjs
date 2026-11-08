// Gate journal range round 2, app: the attendance dialog orchard / day picked by the Sahib under «Bütün bağlar», then
// sign-out and sign-in as a single-orchard user (operator@ = Quba only, yeni@ = Test Bağı only).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-range/r2-att-user.mjs <email> [width]
import { chromium, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';

const email = process.argv[2] ?? 'operator@shoomla.az';
const width = Number(process.argv[3] ?? 1280);
const pause = (p, ms = 600) => p.waitForTimeout(ms);
const d = new Date(); d.setDate(d.getDate() - 1);
const YESTERDAY = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/field-work');
  await p.locator('button[aria-label^="Bağ seçimi:"]').click(); await pause(p, 300);
  await p.getByRole('menuitemradio', { name: /^Bütün bağlar/ }).click(); await pause(p, 1200);
  await p.getByRole('button', { name: 'Davamiyyət tabeli' }).click(); await pause(p, 1200);
  await p.getByRole('button', { name: 'Davamiyyət yaz' }).click(); await pause(p);
  let dlg = p.getByRole('dialog');
  await dlg.locator('select').first().selectOption('f2'); await pause(p);
  await dlg.locator('input[type=date]').fill(YESTERDAY); await pause(p);
  await dlg.getByRole('button', { name: 'Ləğv et' }).click(); await pause(p);
  await p.getByRole('button', { name: 'Çıxış' }).first().click(); await pause(p, 1200);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle'); await pause(p, 800);
  show('U0 landed', new URL(p.url()).pathname);
  await p.getByRole('link', { name: 'Sahə işləri' }).first().click();
  await pause(p, 1500);
  show('U1 header farm', await p.locator('button[aria-label^="Bağ seçimi:"]').getAttribute('aria-label').catch(() => null));
  const tabBtn = p.getByRole('button', { name: 'Davamiyyət tabeli' });
  show('U2 tab enabled', await tabBtn.isEnabled().catch(() => 'absent'));
  await tabBtn.click({ timeout: 5000 }).catch((e) => show('U2 tab click failed', String(e).slice(0, 80)));
  await pause(p, 1500);
  const main = await p.locator('main').innerText();
  show('U3 main head', main.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 14));
  const write = p.getByRole('button', { name: 'Davamiyyət yaz' });
  if (await write.isVisible().catch(() => false)) {
    await write.click(); await pause(p, 900);
    dlg = p.getByRole('dialog');
    show('U4 dialog', await dlg.evaluate((e) => ({ selects: [...e.querySelectorAll('select')].map((s) => `${s.getAttribute('aria-label')}=${s.value} [${s.selectedOptions[0]?.text}] of ${[...s.options].map((o) => o.value).join('/')}`), day: e.querySelector('input[type=date]')?.value, text: e.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 12) })));
  } else show('U4 no «Davamiyyət yaz»', true);
} finally {
  await browser.close();
}
