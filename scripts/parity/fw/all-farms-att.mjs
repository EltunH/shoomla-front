// FW-01b own run, app: the attendance tab under «Bütün bağlar» (today card, pending badge, «Bağ» select, sheet).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/all-farms-att.mjs [width]
import { chromium, openApp, show } from '../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/field-work');
  await p.locator('button[aria-label^="Bağ seçimi:"]').click();
  await p.waitForTimeout(300);
  await p.getByRole('menuitemradio', { name: /^Bütün bağlar/ }).click();
  await p.waitForTimeout(1200);
  await p.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
  await p.waitForTimeout(1500);
  const text = (sel) => p.locator(sel).allInnerTexts();
  show('A1 today card', (await text('p')).filter((t) => /^Bu gün/.test(t)));
  show('A2 pending badge', (await text('span')).filter((t) => /təsdiq gözləyir$/.test(t)));
  show('A3 section titles', await text('section h2, section h3'));
  await p.getByRole('button', { name: 'Davamiyyət yaz' }).click();
  const d = p.getByRole('dialog');
  await d.waitFor();
  const farm = d.getByRole('combobox', { name: 'Bağ' });
  show('A4 farm select', { value: await farm.inputValue(), options: await farm.locator('option').allInnerTexts() });
  await d.getByPlaceholder('Qeyd').or(d.getByLabel('Qeyd')).first().fill('səhər').catch(() => {});
  await farm.selectOption('f2');
  await p.waitForTimeout(500);
  show('A5 after Şamaxı', await d.innerText());
  await d.getByRole('button', { name: 'Ləğv et' }).click();
  await p.getByRole('button', { name: 'Davamiyyət yaz' }).click();
  show('A6 reopen farm', await p.getByRole('dialog').getByRole('combobox', { name: 'Bağ' }).inputValue());
  await p.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(300);
  show('A7 day card', (await p.locator('section').allInnerTexts()).filter((t) => /^Günlük tabel/.test(t)).map((t) => t.slice(0, 900)));
  show('A8 staff card', (await p.locator('section').allInnerTexts()).filter((t) => /^Daimi işçilər/.test(t)).map((t) => t.slice(0, 900)));
  await p.screenshot({ path: `scripts/parity/fw/out-att-${String(width)}.png`, fullPage: true });
} finally {
  await browser.close();
}
