// Gate FW-01a (round 1), app: «Yeni iş qeydi» under «Bütün bağlar» saves a plan; where does the new line land, and
// does the counter move? Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw01a/plan.mjs [width]
import { chromium, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';

async function farm(p, name) {
  await p.locator('button[aria-label^="Bağ seçimi:"]').click();
  await p.waitForTimeout(300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await p.waitForTimeout(1200);
}

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/field-work');
  await farm(p, 'Bütün bağlar');
  const chip = () => p.locator('main section span', { hasText: / qeyd$/ }).allInnerTexts();
  show('N1 before', await chip());
  await p.getByRole('button', { name: 'Yeni iş qeydi' }).click();
  const d = p.getByRole('dialog', { name: 'Yeni əməliyyat' });
  await d.waitFor();
  const task = d.getByRole('combobox', { name: 'iş növü seçin' }).first();
  await task.click();
  await task.locator('..').getByRole('option', { name: 'Budama' }).first().click();
  await d.getByLabel('Səhər planı — nə görüləcək (təsvir)').first().fill('gate FW-01a plan');
  await d.getByRole('button', { name: 'Yadda saxla' }).click();
  await p.waitForTimeout(2500);
  show('N2 drawer still open', await d.isVisible());
  if (await d.isVisible()) show('N2b drawer text', (await d.innerText()).split('\n').filter((t) => /\*|xəta|seçin|lazım/i.test(t)).slice(0, 8));
  show('N3 after', await chip());
  show('N4 first rows', await p.evaluate(() => [...document.querySelectorAll('main tbody tr')].slice(0, 3).map((r) => r.innerText.replace(/\s+/g, ' ').slice(0, 140))));
} finally {
  await browser.close();
}
