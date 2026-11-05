// A3-PD D1 gate round 1, app only: «Redaktə» on the section plantings of f2k3 (Şamaxı): does «Hara əkilib» show the
// planting's section, are «Bağ» / «Kvartal» read-only, which sort list does the edit offer.
// Usage: node scripts/parity/a3-pd/gate/app-edit.mjs [width]
import { chromium, drawerState, openPlantings, pickerOpen, show } from '../h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, 'app', width);
  await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
  await p.getByText('Şamaxı Bağı', { exact: true }).last().click();
  await p.waitForTimeout(900);
  await p.getByRole('button', { name: '1-ci parsel', exact: true }).first().click(); // f2k3, the Alma group comes first
  await p.waitForTimeout(900);
  show('url', await p.evaluate(() => location.search));
  const cards = p.getByRole('region').getByRole('button', { name: /Golden/ });
  show('Golden cards', await cards.count());
  for (let i = 0; i < Math.min(2, await cards.count()); i++) {
    await cards.nth(i).click();
    await p.waitForTimeout(400);
    const card = await cards.nth(i).innerText();
    await p.getByRole('button', { name: 'Redaktə' }).first().click();
    await p.waitForTimeout(800);
    const s = await drawerState(p, 'app');
    show(`edit ${i}`, { card: card.replace(/\s+/g, ' ').slice(0, 120), farm: s.fields['Bağ']?.disabled, kv: s.fields.Kvartal, sec: s.fields['Hara əkilib']?.value, pr: s.fields['Məhsul']?.value, so: s.fields.Sort?.value, date: s.fields['Əkim tarixi']?.value });
    show(`edit ${i} sort list`, await pickerOpen(p, 'app', 'sort axtar…'));
    await p.keyboard.press('Escape');
    await p.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click();
    await p.waitForTimeout(400);
    await cards.nth(i).click();
    await p.waitForTimeout(300);
  }
} finally {
  await browser.close();
}
