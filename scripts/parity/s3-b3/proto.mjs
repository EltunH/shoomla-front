// S3 B3 F2-02 on the prototype (owner data): Ziyan «Material» with a kvartal takes that kvartal's field material —
// label, options, empty and flow notes, over, FIFO hint, save (toast, row tail, detail «Mənbə», the field qty after).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b3/proto.mjs [width] [kvartal text] [material]
import { chromium, openFin, modal, show, toasts } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const kvText = process.argv[3] ?? 'Alma bağı · 1-ci kvartal';
const matText = process.argv[4] ?? 'Tros';
const browser = await chromium.launch();
const p = await openFin(browser, width, { tab: 'Ziyan', farm: 'Quba Bağı' });

const pick = async (ph, text) => {
  const i = p.locator(`input[placeholder="${ph}"]`).last();
  await i.click();
  await p.waitForTimeout(600);
  const items = await p.evaluate(() => (document.activeElement?.closest('[data-selbox]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
  if (text) await p.locator('[data-selbox] div', { hasText: text }).last().click();
  await p.waitForTimeout(400);
  return items;
};
const boxes = () =>
  p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.offsetParent && d.children.length === 0 && /^(Bu kvartalda|Yadda saxlayanda|Qalıqdan|Dəyər partiya|Partiya qiymətsiz)/.test(d.innerText.trim())).map((d) => {
    const c = getComputedStyle(d);
    return `${d.innerText.trim()} | ${c.fontSize} ${c.color} bg ${c.backgroundColor} border ${c.borderTopColor}`;
  }));
const label = () => p.evaluate(() => [...document.querySelectorAll('label')].filter((l) => l.offsetParent && /^Material/.test(l.innerText.trim())).map((l) => l.innerText.trim()));

await p.getByRole('button', { name: /^Yeni$/ }).first().click();
await p.waitForTimeout(500);
await p.locator('select').filter({ has: p.locator('option[value="Material"]') }).last().selectOption('Material');
await p.waitForTimeout(300);
show('Z1 stock label', await label());
show('Z1 stock notes', await boxes());
show('Z2 kvartal options', await pick('kvartal axtar… (boş = bütün bağ)'));
await p.keyboard.press('Escape');
await pick('kvartal axtar… (boş = bütün bağ)', kvText);
show('Z3 field label', await label());
show('Z3 field notes', await boxes());
const items = await pick('material axtar…');
show('Z4 field material options', items);
await p.keyboard.press('Escape');
await pick('material axtar…', matText);
const dl = await modal(p);
show('Z5 after material pick inputs', dl?.inputs);
const qty = p.locator('input[placeholder="məs. 300"]');
for (const v of ['', '0', '2,5', '99999999']) {
  await qty.fill(v);
  await p.waitForTimeout(300);
  show(`Z6 qty «${v}»`, await boxes());
}
await qty.fill('5');
await p.waitForTimeout(300);
show('Z7 before save', (await modal(p))?.inputs);
await p.getByRole('button', { name: /^Qeyd et$/ }).last().click();
await p.waitForTimeout(700);
show('Z8 toasts / open', [await toasts(p), Boolean(await modal(p))]);
const row = p.locator('.agri-row[title^="Ətraflı"]', { hasText: matText }).first();
show('Z9 row', (await row.innerText().catch(() => '')).replace(/\n/g, ' | '));
await row.click().catch(() => {});
await p.waitForTimeout(500);
show('Z10 detail', (await modal(p))?.text);
// The field material after the save: open the same dialog again on the same kvartal.
await p.keyboard.press('Escape');
await p.getByRole('button', { name: 'Bağla', exact: true }).last().click().catch(() => {});
await p.waitForTimeout(300);
await p.getByRole('button', { name: /^Yeni$/ }).first().click();
await p.waitForTimeout(500);
await p.locator('select').filter({ has: p.locator('option[value="Material"]') }).last().selectOption('Material');
await pick('kvartal axtar… (boş = bütün bağ)', kvText);
show('Z11 field options after the save', await pick('material axtar…'));
// An empty kvartal.
await p.keyboard.press('Escape');
await pick('kvartal axtar… (boş = bütün bağ)', 'Şaftalı bağı · 1-ci kvartal');
show('Z12 empty kvartal notes', await boxes());
await browser.close();
