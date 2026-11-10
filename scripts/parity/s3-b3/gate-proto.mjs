// S3 B3 gate round 1 (prototype side): Ziyan «Material» with a kvartal — the edge set on the quantity (typed, then
// Tab so the prototype's change handler runs), the unpriced hint, the kvartal cleared / farm changed after a pick,
// Escape / outside click, the save and its effect on the row, detail («Kvartal/cərgə detalına keç»), the delete
// dialog text, the Materials «Yararsız» list and the kvartal's «Sahədəki materiallar».
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b3/gate-proto.mjs [width] [part: all|edge|save|roles]
import { chromium, openFin, modal, show, toasts, LOGINS } from '../fin-a/lib.mjs';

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
  await p.waitForTimeout(400);
  return items;
};
const leafs = (p) =>
  p.evaluate(() => {
    const re = /^(Bu kvartalda qeydli|Bu bağın anbarında|Yadda saxlayanda|Qalıqdan|Dəyər partiya|Partiya qiymətsiz)/;
    return [...document.querySelectorAll('div')]
      .filter((d) => d.offsetParent && re.test(d.innerText.trim()) && ![...d.querySelectorAll('div')].some((c) => re.test(c.innerText.trim())))
      .map((d) => { const c = getComputedStyle(d); return `${d.innerText.trim().slice(0, 140)} | ${c.fontSize} ${c.fontWeight} ${c.color}`; });
  });
const label = (p) => p.evaluate(() => [...document.querySelectorAll('label')].filter((l) => l.offsetParent && /^Material/.test(l.innerText.trim())).map((l) => l.innerText.trim()));
const saveBtn = (p) =>
  p.getByRole('button', { name: /^Qeyd et$/ }).last().evaluate((b) => { const c = getComputedStyle(b); return `${c.backgroundColor} ${c.cursor}`; });
const fields = async (p) => (await modal(p))?.inputs;

async function openAdd(p) {
  await p.getByRole('button', { name: /^Yeni$/ }).first().click();
  await p.waitForTimeout(500);
  await p.locator('select').filter({ has: p.locator('option[value="Material"]') }).last().selectOption('Material');
  await p.waitForTimeout(300);
}
async function typeQty(p, v) {
  const q = p.locator('input[placeholder="məs. 300"]');
  await q.fill(v);
  await q.press('Tab');
  await p.waitForTimeout(300);
}

if (part === 'all' || part === 'edge') {
  const p = await openFin(browser, width, { tab: 'Ziyan', farm: 'Quba Bağı' });
  await openAdd(p);
  await pick(p, 'kvartal axtar… (boş = bütün bağ)', KV);
  show('E0 label', await label(p));
  show('E0 options', await pick(p, 'material axtar…'));
  await p.keyboard.press('Escape');
  await pick(p, 'material axtar…', 'Tros');
  show('E1 picked', await fields(p));
  for (const v of ['', '0', '-3', 'abc', '2,5', '2.5', '0,001', '1200', '1200,004', '1200,01', '1201', '99999999']) {
    await typeQty(p, v);
    show(`E2 qty «${v}»`, { notes: await leafs(p), save: await saveBtn(p) });
  }
  // Same value again: 5 twice.
  await typeQty(p, '5');
  await typeQty(p, '5');
  show('E3 qty 5 twice', { notes: await leafs(p), save: await saveBtn(p) });
  // Unpriced? Məftil.
  await pick(p, 'material axtar…', 'Məftil');
  await typeQty(p, '5');
  show('E4 Məftil 5', { f: await fields(p), notes: await leafs(p), save: await saveBtn(p) });
  // Material × (clear the pick).
  await p.locator('[data-selbox]').last().locator('button[title="Təmizlə"]').click().catch((e) => show('E5 err', String(e).slice(0, 80)));
  await p.waitForTimeout(300);
  show('E5 material cleared', { f: await fields(p), notes: await leafs(p), save: await saveBtn(p) });
  // Pick Tros again, then clear the kvartal.
  await pick(p, 'material axtar…', 'Tros');
  await typeQty(p, '5');
  await p.locator('[data-selbox]').first().locator('button[title="Təmizlə"]').click().catch((e) => show('E6 err', String(e).slice(0, 80)));
  await p.waitForTimeout(400);
  show('E6 kvartal cleared', { label: await label(p), f: await fields(p), notes: await leafs(p), save: await saveBtn(p) });
  // Kvartal back, pick Tros, then another kvartal.
  await pick(p, 'kvartal axtar… (boş = bütün bağ)', KV);
  show('E7 kvartal back', { label: await label(p), f: await fields(p), notes: await leafs(p), save: await saveBtn(p) });
  await pick(p, 'kvartal axtar… (boş = bütün bağ)', 'Alma bağı · 2-ci kvartal');
  show('E8 kvartal 2', { label: await label(p), f: await fields(p), notes: await leafs(p), save: await saveBtn(p) });
  show('E8 kvartal 2 options', await pick(p, 'material axtar…'));
  await p.keyboard.press('Escape');
  // Farm changed.
  await pick(p, 'kvartal axtar… (boş = bütün bağ)', KV);
  await pick(p, 'material axtar…', 'Tros');
  await p.locator('select').filter({ has: p.locator('option', { hasText: 'Quba Bağı' }) }).last().selectOption({ index: 1 });
  await p.waitForTimeout(400);
  show('E9 farm changed', { label: await label(p), f: await fields(p), notes: await leafs(p), save: await saveBtn(p) });
  // Escape / outside click.
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('E10 after Escape open', Boolean(await modal(p)));
  await p.mouse.click(5, 5);
  await p.waitForTimeout(300);
  show('E10 after outside click open', Boolean(await modal(p)));
  const m = await modal(p);
  show('E11 card', { box: m?.box, card: m?.card, z: m?.z });
  await p.context().close();
}

if (part === 'all' || part === 'save') {
  const p = await openFin(browser, width, { tab: 'Ziyan', farm: 'Quba Bağı' });
  await openAdd(p);
  await pick(p, 'kvartal axtar… (boş = bütün bağ)', KV);
  await pick(p, 'material axtar…', 'Tros');
  await typeQty(p, '5');
  await p.locator('input[placeholder="məs. Sel / dolu / oğurluq / yanğın"]').fill('Sel');
  await p.locator('input[placeholder="məs. Sel / dolu / oğurluq / yanğın"]').press('Tab');
  // Double click on the save.
  await p.getByRole('button', { name: /^Qeyd et$/ }).last().dblclick();
  await p.waitForTimeout(800);
  show('S1 toasts / open', [await toasts(p), (await modal(p))?.text?.slice(0, 4)]);
  for (const name of ['Bağla', 'İmtina']) {
    const b = p.getByRole('button', { name, exact: true });
    if (await b.count()) { await b.last().click(); await p.waitForTimeout(300); }
  }
  const rows = p.locator('.agri-row[title^="Ətraflı"]', { hasText: 'Tros' });
  show('S2 Tros rows', await rows.count());
  show('S2 row', (await rows.first().innerText().catch(() => '')).replace(/\n/g, ' | '));
  await rows.first().click();
  await p.waitForTimeout(500);
  const det = await modal(p);
  show('S3 detail', det?.text);
  show('S3 detail buttons', det?.buttons);
  await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
  await p.waitForTimeout(300);
  // Delete dialog text (cancel).
  const del = rows.first().locator('button[title^="Qeydi sil"]');
  show('S4 delete buttons', await del.count());
  if (await del.count()) {
    await del.first().click();
    await p.waitForTimeout(400);
    show('S4 delete dialog', (await modal(p))?.text);
    await p.getByRole('button', { name: 'İmtina', exact: true }).last().click();
    await p.waitForTimeout(300);
  }
  // Detail «Kvartal/cərgə detalına keç».
  await rows.first().click();
  await p.waitForTimeout(400);
  await p.getByText('Kvartal/cərgə detalına keç').last().click().catch(() => {});
  await p.waitForTimeout(900);
  const land = await p.evaluate(() => document.querySelector('main, .agri-view')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean) ?? []);
  show('S5 after go: heading lines', land.slice(0, 8));
  const kvm = p.locator('button, div', { hasText: /^Sahədəki materiallar/ }).last();
  if (await kvm.count()) { await kvm.click().catch(() => {}); await p.waitForTimeout(500); }
  const land2 = await p.evaluate(() => [...document.body.innerText.split('\n')].map((t) => t.trim()).filter(Boolean));
  const i = land2.findIndex((x) => /^Sahədəki materiallar/.test(x));
  show('S5 Sahədəki materiallar', i >= 0 ? land2.slice(i, i + 16) : 'not found');
  show('S5 land lines with material', land2.filter((x) => /Tros|materia|1-ci kvartal/i.test(x)).slice(0, 15));
  // Materials «Yararsız».
  if (width < 960) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Materiallar' }).first().click();
  await p.waitForTimeout(900);
  await p.locator('.agri-view').getByText('Qırılıb / korlanıb', { exact: true }).first().click().catch((e) => show('S6 err', String(e).slice(0, 80)));
  await p.waitForTimeout(500);
  const txt = await p.evaluate(() => [...document.querySelectorAll('.agri-view')].find((e) => e.offsetParent)?.innerText.split('\n').map((t) => t.trim()).filter(Boolean) ?? []);
  const j = txt.findIndex((x) => /^Tros$/.test(x));
  show('S6 Yararsız lines', txt.filter((x) => /Tros|Ziyan —|qeyd$|Yararsız|Qırılıb/.test(x)).slice(0, 20));
  if (j >= 0) {
    await p.locator('.agri-view').getByText('Tros', { exact: true }).first().click();
    await p.waitForTimeout(400);
    const t2 = await p.evaluate(() => [...document.querySelectorAll('.agri-view')].find((e) => e.offsetParent)?.innerText.split('\n').map((t) => t.trim()).filter(Boolean) ?? []);
    const k = t2.findIndex((x) => /^Tros$/.test(x));
    show('S6 Tros open', t2.slice(k, k + 10));
  }
  await p.context().close();
}

if (part === 'all' || part === 'roles') {
  for (const [role, email] of Object.entries(LOGINS)) {
    const p = await openFin(browser, width, { email, tab: 'Ziyan' }).catch(() => null);
    if (!p) { show(`R ${role}`, 'open failed'); continue; }
    const yeni = p.getByRole('button', { name: /^Yeni$/ });
    show(`R ${role}`, { yeni: await yeni.count(), nav: await p.locator('.agri-nav', { hasText: 'Maliyyə' }).count() });
    await p.context().close();
  }
}
await browser.close();
