// Gate BG4 round 1: the «Tamamla» water hours «abc» / «-2» probe and a double click on «İşi tamamla» (FX2-1, FX2-4, FX2-6).
// Usage: node scripts/parity/gates/bg4/fw/water-probe.mjs [width]
import { chromium, openApp } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const page = await openApp(browser, '/field-work', width, 900, 'sahib@shoomla.az');
await page.getByRole('heading', { name: 'Sahə işləri jurnalı' }).waitFor();
const posts = [];
page.on('request', (r) => r.method() === 'POST' && /\/complete$/.test(r.url()) && posts.push(r.postData()));
const rows = page.locator('tr, li').filter({ hasText: 'Sİ-016' });
let row;
for (let i = 0; i < (await rows.count()); i += 1) if (await rows.nth(i).isVisible()) row = rows.nth(i);
await row.getByRole('button', { name: 'Tamamla' }).click();
const dialog = page.getByRole('dialog', { name: 'İşi tamamla — axşam faktı' });
await dialog.waitFor();
await page.waitForFunction(() => {
  const el = document.querySelector('#work-complete-lake');
  return el instanceof HTMLSelectElement && !el.disabled;
});
await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('10');
await dialog.getByRole('button', { name: 'Veriləcək — işçi borcu' }).click();
await dialog.getByRole('combobox', { name: /Tapşırıq verən/ }).click();
await page.getByRole('option', { name: 'Elşən Quliyev' }).click();
const hours = dialog.getByLabel(/^Neçə saat/);
show('hours input attrs', await hours.evaluate((el) => ({ type: el.type, inputMode: el.inputMode, id: el.id })));
const save = dialog.getByRole('button', { name: 'İşi tamamla' });
for (const value of ['abc', '-2', '4x']) {
  await hours.fill('');
  await hours.pressSequentially(value);
  show(`typed «${value}» → value`, await hours.inputValue());
  await save.click();
  await page.waitForTimeout(500);
  const described = await hours.evaluate((el) => {
    const ids = (el.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
    return { invalid: el.getAttribute('aria-invalid'), texts: ids.map((id) => document.getElementById(id)?.textContent ?? null) };
  });
  show(`«${value}» after save: posts ${posts.length}, hours field`, described);
}
await hours.fill('4');
await save.dblclick();
await page.waitForTimeout(1500);
show('double click → posts', posts.length);
show('water keys', posts.map((b) => { const j = JSON.parse(b); return { h: j.waterHoursMilli, lake: j.waterLakeId }; }));
await browser.close();
