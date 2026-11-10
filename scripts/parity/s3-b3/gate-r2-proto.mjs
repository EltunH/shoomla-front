// S3 B3 gate round 2 (prototype side): the journal rows of each manual source written through «+ Yeni» — a stock
// loss with a changed description, Məhsul with a kvartal, Texnika, Digər, a field loss «2,5» with a changed
// description — and their row text, detail (lines + «Kvartal/cərgə detalına keç») and delete dialog; plus a tree
// loss row's detail; plus the stock «over» rule at +0.004 / +0.005.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b3/gate-r2-proto.mjs [width] [part: all|rows|over]
import { chromium, openFin, modal, show, toasts } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const KV = 'Alma bağı · 1-ci kvartal';
const browser = await chromium.launch();

const pick = async (p, ph, text) => {
  const i = p.locator(`input[placeholder="${ph}"]`).last();
  await i.click();
  await p.waitForTimeout(500);
  const items = await p.evaluate(() => (document.activeElement?.closest('[data-selbox]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
  if (text) await p.locator('[data-selbox] div', { hasText: text }).last().click();
  else await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  return items;
};
const fillPh = async (p, ph, v) => {
  const i = p.locator(`input[placeholder="${ph}"]`).last();
  await i.fill(v);
  await i.press('Tab');
  await p.waitForTimeout(300);
};
const DESC = 'məs. Parsinka (stolba) — sel apardı; 300 kq alma zay';
async function openAdd(p, cat) {
  await p.getByRole('button', { name: /^Yeni$/ }).first().click();
  await p.waitForTimeout(500);
  await p.locator('select').filter({ has: p.locator('option[value="Material"]') }).last().selectOption(cat);
  await p.waitForTimeout(300);
}
async function save(p) {
  await p.getByRole('button', { name: /^Qeyd et$/ }).last().click();
  await p.waitForTimeout(700);
  show('  toasts', await toasts(p));
}
async function rowCheck(p, tag, text, { goTo = false, nth = 0 } = {}) {
  const rows = p.locator('.agri-row[title^="Ətraflı"]', { hasText: text });
  if ((await rows.count()) <= nth) return show(`${tag} row`, `not found: ${text}`);
  const row = rows.nth(nth);
  show(`${tag} row`, (await row.innerText()).replace(/\n/g, ' | '));
  await row.click();
  await p.waitForTimeout(500);
  const det = await modal(p);
  show(`${tag} detail`, det?.text);
  show(`${tag} detail buttons`, det?.buttons);
  if (goTo && det?.text?.includes('Kvartal/cərgə detalına keç')) {
    await p.getByText('Kvartal/cərgə detalına keç').last().click();
    await p.waitForTimeout(900);
    const land = await p.evaluate(() => document.querySelector('.agri-view')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean) ?? []);
    show(`${tag} go → lines`, land.slice(0, 6));
    return 'left';
  }
  await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
  await p.waitForTimeout(300);
  const del = row.locator('button[title^="Qeydi sil"]');
  show(`${tag} delete buttons`, await del.count());
  if (await del.count()) {
    await del.first().click();
    await p.waitForTimeout(400);
    show(`${tag} delete dialog`, (await modal(p))?.text);
    await p.getByRole('button', { name: 'İmtina', exact: true }).last().click();
    await p.waitForTimeout(300);
  }
}

if (part === 'all' || part === 'rows') {
  const p = await openFin(browser, width, { tab: 'Ziyan', farm: 'Quba Bağı' });
  // Stock loss with a changed description.
  await openAdd(p, 'Material');
  const stock = await pick(p, 'material axtar…');
  show('A1 stock options', stock);
  const first = (stock.find((o) => / — anbarda /.test(o)) ?? '').split(' — ')[0];
  await pick(p, 'material axtar…', first);
  await fillPh(p, DESC, `${first} qırıldı`);
  await fillPh(p, 'məs. 300', '2');
  await save(p);
  // Məhsul with a kvartal.
  await openAdd(p, 'Məhsul');
  await pick(p, 'kvartal axtar… (boş = bütün bağ)', KV);
  await fillPh(p, DESC, 'Dolu vurdu');
  await fillPh(p, 'məs. 300', '10');
  await fillPh(p, 'kq / ədəd', 'kq');
  await save(p);
  // Texnika: the first machine.
  await openAdd(p, 'Texnika');
  const tex = p.locator('select').filter({ has: p.locator('option', { hasText: '— maşın seçin' }) }).last();
  const texN = await tex.locator('option').count();
  show('A3 machines', texN - 1);
  if (texN > 1) await tex.selectOption({ index: 1 });
  await p.waitForTimeout(300);
  const machDesc = await p.locator(`input[placeholder="${DESC}"]`).last().inputValue();
  show('A3 machine description', machDesc);
  await save(p);
  // Digər.
  await openAdd(p, 'Digər');
  await fillPh(p, DESC, 'Hasar uçdu');
  await save(p);
  // Field loss 2,5 with a changed description.
  await openAdd(p, 'Material');
  await pick(p, 'kvartal axtar… (boş = bütün bağ)', KV);
  await pick(p, 'material axtar…', 'Tros');
  await fillPh(p, DESC, 'Tros qırıldı');
  await fillPh(p, 'məs. 300', '2,5');
  show('A5 form', (await modal(p))?.inputs);
  await save(p);
  await rowCheck(p, 'M stock', `${first} qırıldı`);
  await rowCheck(p, 'X machine', machDesc.split(' — ')[0] || 'Texnika');
  await rowCheck(p, 'O other', 'Hasar uçdu');
  await rowCheck(p, 'F field', 'Tros qırıldı');
  // The field option after the save.
  await openAdd(p, 'Material');
  await pick(p, 'kvartal axtar… (boş = bütün bağ)', KV);
  show('F3 field options', await pick(p, 'material axtar…'));
  await p.getByRole('button', { name: 'İmtina', exact: true }).last().click();
  await p.waitForTimeout(300);
  // Tree loss row (no delete), then the Məhsul one with «go» last (it leaves the page).
  await rowCheck(p, 'T tree', 'Ağac itkisi');
  await rowCheck(p, 'P produce', 'Dolu vurdu');
  await rowCheck(p, 'P produce go', 'Dolu vurdu', { goTo: true });
  await p.context().close();
}

if (part === 'all' || part === 'over') {
  const p = await openFin(browser, width, { tab: 'Ziyan', farm: 'Quba Bağı' });
  await openAdd(p, 'Material');
  const stock = await pick(p, 'material axtar…');
  const opt = stock.find((o) => / — anbarda /.test(o)) ?? '';
  show('O0 option', opt);
  await pick(p, 'material axtar…', opt.split(' — ')[0]);
  const have = (/anbarda ([\d.]+)/.exec(opt) ?? [])[1] ?? '0';
  for (const extra of ['', '.004', '.005', '.01']) {
    const v = `${have}${extra}`;
    await fillPh(p, 'məs. 300', v);
    const m = await modal(p);
    show(`O1 qty «${v}»`, { over: m?.text?.filter((t) => /^Qalıqdan/.test(t)), save: m?.buttons?.find((b) => /^Qeyd et/.test(b)) });
  }
  await p.context().close();
}
await browser.close();
