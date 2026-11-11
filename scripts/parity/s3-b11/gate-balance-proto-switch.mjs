// Gate S3 B11b: does the prototype keep the balance search / type filter across a farm switch and a tab change (map
// Tara §3 «None of the filters is reset»)? Also: can the farm switcher be reached with the location modal open?
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-balance-proto-switch.mjs
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const state = (p) =>
  p.evaluate(() => {
    const inp = document.querySelector('input[placeholder="yer axtar…"]');
    const sel = [...document.querySelectorAll('select')].find((s) => [...s.options].some((o) => o.text === 'Növ — hamısı'));
    return {
      q: inp?.value ?? null,
      sel: sel ? [sel.value, sel.selectedOptions[0]?.text, sel.options.length] : null,
      rows: [...document.querySelectorAll('div[title="Klik — ətraflı"]')].filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\n+/g, ' | ')),
      noMatch: [...document.querySelectorAll('div')].some((d) => d.offsetParent && d.innerText.trim() === 'Axtarışa/filtrə uyğun yer tapılmadı.'),
      empty: [...document.querySelectorAll('div')].some((d) => d.offsetParent && d.innerText.trim() === 'Hələ tara balansı yoxdur'),
    };
  });
async function setFarm(p, name) {
  await p.locator('button').filter({ has: p.locator('span', { hasText: /^(Quba Bağı|Şamaxı Bağı|Test|QA-Bağ|qa-bağ|QA-SEZON|QA-SEZON-2|Bütün bağlar)$/ }) }).first().click();
  await wait(p, 300);
  await p.locator('div.agri-row').filter({ has: p.locator('span', { hasText: new RegExp(`^${name}$`) }) }).first().click();
  await wait(p, 700);
}
try {
  const p = await openProto(browser, 1280);
  await protoNav(p, 1280, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 700);
  const sel = () => p.locator('select').filter({ has: p.locator('option', { hasText: 'Növ — hamısı' }) }).first();
  const q = () => p.locator('input[placeholder="yer axtar…"]');
  // Bim of Quba Bağı (its id), and the search «a».
  const bim = await sel().evaluate((s) => [...s.options].find((o) => o.text === 'Bim').value);
  await sel().selectOption(bim);
  await q().fill('a');
  await q().dispatchEvent('change');
  await wait(p);
  show('S0 Quba Bağı, type Bim + «a»', await state(p));
  for (const farm of ['Bütün bağlar', 'Test', 'Şamaxı Bağı', 'Quba Bağı']) {
    await setFarm(p, farm);
    show(`S1 after switch to ${farm}`, await state(p));
  }
  await p.getByRole('button', { name: /^Anbar$/ }).first().click();
  await wait(p);
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 700);
  show('S2 after Anbar → Tara', await state(p));
  // The farm switcher under an open location modal.
  await p.locator('div[title="Klik — ətraflı"]').first().click();
  await wait(p);
  const hit = await p
    .locator('button')
    .filter({ has: p.locator('span', { hasText: /^(Quba Bağı|Bütün bağlar)$/ }) })
    .first()
    .click({ timeout: 1500 })
    .then(() => 'clicked', (e) => String(e).split('\n')[0].slice(0, 160));
  show('S3 farm switcher under the location modal', hit);
} finally {
  await browser.close();
}
