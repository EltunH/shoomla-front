// S3 F2e / F2f inventory drafts (owner Q138 a): which prototype texts of Materiallar and Maliyyə follow the terminology
// setting. Runs the prototype twice, base terms and `terminology {l2:'Parsel', l3:'Blok'}` (this page's storage only,
// never the owner file), on Quba Bağı: Materiallar › Anbar (foot note, field rows with their orphan tips), the kvartal
// detail (field materials, the «Yararsız» Ziyan / Maya dialog), its row card (row material share), Maliyyə › Ziyan (the
// add form with category Material + a kvartal, İnfrastruktur, and a row detail with «Kvartal/cərgə detalına keç»),
// Məsrəf drawer (split lines, group option, bad rows, lot link), Sərmayə drawer (object picker), Kassa əməliyyatı
// «Məxaric (digər)», a shipment card's «+ Xərc əlavə et». Dumps every visible text line, placeholder, title and option
// with kvartal / seksiya / parsel / blok that a step adds. Nothing is saved: dialogs close with Escape / «Ləğv et».
// Maps: wiki/prototype/Materials Stock Logic.md, Land Row Detail Logic.md, Finance Ziyan Dialogs Logic.md,
// Finance Expense Drawer Logic.md, Finance Investment Logic.md, Finance Kassa Drawer Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-f2/term-proto-finance.mjs [width] [screen filter] > out/term-proto-finance-<width>.txt
import { chromium, openFin, finFarm, finTab } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const RX = /kvartal|seksiya|parsel|blok/i;
const browser = await chromium.launch();

const lines = (p) =>
  p.evaluate((src) => {
    const rx = new RegExp(src, 'i');
    const seen = new Set();
    const out = [];
    const take = (s) => {
      const t = s.replace(/\s+/g, ' ').trim();
      if (t && rx.test(t) && t.length < 500 && !seen.has(t)) { seen.add(t); out.push(t); }
    };
    for (const el of document.querySelectorAll('body *')) {
      if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
      for (const n of el.childNodes) if (n.nodeType === 3) take(n.textContent);
      if (el.tagName !== 'B' && el.querySelector(':scope > b')) take(`[with b] ${el.textContent}`);
      if (el.placeholder) take(`[placeholder] ${el.placeholder}`);
      if (el.title) take(`[title] ${el.title}`);
      if (el.tagName === 'SELECT') for (const o of el.options) take(`[option] ${o.text}`);
    }
    return out;
  }, RX.source);

/** Print the lines a step added since `before` (a Set), or every line when `before` is null. */
async function dump(p, tag, before) {
  const now = await lines(p);
  console.log(`-- ${tag}`);
  for (const l of now) if (!before || !before.has(l)) console.log(l);
  return new Set(now);
}
const pause = (p, ms = 400) => p.waitForTimeout(ms);
async function nav(p, label) {
  if (width < 820) { await p.locator('button:visible').first().click(); await pause(p); }
  await p.locator('.agri-nav', { hasText: label }).first().click();
  await pause(p, 900);
}
/** Open a [data-selbox] picker by placeholder and return its item texts; click the item matching `rx` when given. */
async function pick(p, placeholder, rx) {
  const input = p.locator(`input[placeholder="${placeholder}"]`).last();
  if (!(await input.count())) return null;
  await input.click();
  await pause(p, 500);
  const items = await p.evaluate(() =>
    (document.activeElement?.closest('[data-selbox]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
  if (rx) {
    const hit = p.locator('[data-selbox] div').filter({ hasText: rx }).last();
    if (await hit.count()) await hit.click();
    await pause(p, 400);
  }
  return items;
}
const closeAll = async (p) => {
  for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await pause(p, 200); }
  const cancel = p.getByRole('button', { name: /^(Ləğv et|İmtina|Bağla)$/ });
  if (await cancel.count()) await cancel.last().click().catch(() => {});
};

const MODES = [
  ['base', undefined],
  ['parsel-blok', (u) => { u.terminology = { l2: 'Parsel', l3: 'Blok' }; }],
];

// Optional third argument: only the screens whose name contains it (e.g. «kvartal»).
const only = process.argv[3];
async function screen(tag, mutate, name, go, fin) {
  if (only && !name.includes(only)) return;
  const p = await openFin(browser, width, { noNav: !fin, mutate, ...(fin ? { farm: 'Quba Bağı', tab: fin } : {}) });
  if (!fin) await finFarm(p, 'Quba Bağı');
  console.log(`== ${tag} ${name}`);
  try { await go(p); } catch (e) { console.log(`ERROR ${String(e.message).split('\n')[0]}`); }
  await closeAll(p).catch(() => {});
  await p.context().close();
}

for (const [tag, mutate] of MODES) {
  await screen(tag, mutate, 'materials stock', async (p) => {
    await nav(p, 'Materiallar & Anbar');
    const base = await dump(p, 'stock view', null);
    // Expand the stock rows so the place lines (and their orphan tips) render.
    const rows = p.locator('main div.agri-row:visible');
    const n = Math.min(await rows.count(), 40);
    for (let i = 0; i < n; i++) await rows.nth(i).click({ timeout: 1500 }).catch(() => {});
    await pause(p);
    await dump(p, `stock rows expanded (${n})`, base);
  });

  await screen(tag, mutate, 'kvartal detail + row card', async (p) => {
    const openKv = async (name) => {
      await p.locator('header input').first().fill(name);
      await pause(p, 600);
      const hit = p.locator('header .agri-row').filter({ hasText: 'Quba Bağı' }).first();
      if (!(await hit.count())) { console.log(`header search «${name}»: no Quba hit`); return false; }
      await hit.click();
      await pause(p, 900);
      return true;
    };
    if (!(await openKv('Alma bağı · 1-ci'))) return;
    const base = await dump(p, 'kvartal detail (Alma 1-ci)', null);
    const row = await p.evaluateHandle(() => [...document.querySelectorAll('main div')].find((d) => d.offsetParent && ((d.children[1] || {}).innerText || '') === 'Cərgə 1'));
    if (row.asElement()) {
      await row.asElement().click(); await pause(p, 600);
      await dump(p, 'row card «Cərgə 1»', base);
    } else console.log('no «Cərgə 1» cell');
    // The field materials block (P:584-600) shows only on a kvartal with stored records (P:10708): try the places the
    // stock lists.
    for (const name of ['Alma bağı · 2-ci', 'Alma bağı · 4-cü', 'Şaftalı bağı · 2-ci', 'Alma bağı · 3-cü', 'Nar bağı · 1-ci']) {
      if (!(await openKv(name))) continue;
      const head = p.getByRole('button', { name: /Sahədəki materiallar/ }).first();
      if (!(await head.count())) { console.log(`${name}: no «Sahədəki materiallar» block`); continue; }
      const before = new Set(await lines(p));
      await head.click(); await pause(p);
      const open = await dump(p, `${name}: field materials open`, before);
      const unusable = p.getByRole('button', { name: /^Yararsız$/ }).first();
      if (await unusable.count()) {
        await unusable.click(); await pause(p, 500);
        await dump(p, 'Yararsız dialog (Ziyan / Maya)', open);
        await closeAll(p);
        const ret = p.getByRole('button', { name: /^Anbara qaytar$/ }).first();
        if (await ret.count()) {
          await ret.click(); await pause(p, 500);
          await dump(p, 'Anbara qaytar dialog', open);
          await closeAll(p);
        }
      } else console.log('no «Yararsız» button');
      break;
    }
  });

  await screen(tag, mutate, 'ziyan add + detail', async (p) => {
    const base = await dump(p, 'ziyan journal', null);
    await p.getByRole('button', { name: /^Yeni$/ }).first().click(); await pause(p, 500);
    const form = await dump(p, 'add form (Məhsul)', base);
    const cat = p.locator('select').filter({ has: p.locator('option[value="Material"]') }).last();
    await cat.selectOption('Material'); await pause(p);
    const mat = await dump(p, 'category Material (no kvartal)', form);
    const items = await pick(p, 'kvartal axtar… (boş = bütün bağ)', /1-ci/);
    console.log(`[picker items] ${JSON.stringify((items ?? []).slice(0, 6))}`);
    const kv = await dump(p, 'Material + 1-ci', mat);
    const second = await pick(p, 'kvartal axtar… (boş = bütün bağ)', /2-ci/);
    if (second) await dump(p, 'Material + 2-ci', kv);
    await cat.selectOption('İnfrastruktur'); await pause(p);
    await dump(p, 'category İnfrastruktur', kv);
    await closeAll(p);
    // A row whose detail offers «… detalına keç» (a tree loss with its kvartal, P:6631).
    const rows = p.locator('.agri-row[title^="Ətraflı"]');
    const n = Math.min(await rows.count(), 12);
    for (let i = 0; i < n; i++) {
      await rows.nth(i).click(); await pause(p, 400);
      const go = p.getByRole('button', { name: /detalına keç/ });
      if (await go.count()) { await dump(p, `row ${i} detail`, base); await closeAll(p); break; }
      await closeAll(p);
    }
  }, 'Ziyan');

  await screen(tag, mutate, 'expense drawer', async (p) => {
    const base = await dump(p, 'expenses view', null);
    await p.getByRole('button', { name: 'Yeni məsrəf', exact: true }).last().click(); await pause(p, 600);
    const open = await dump(p, 'drawer open', base);
    await p.getByRole('button', { name: /üzrə bölgü$/ }).last().click(); await pause(p);
    const split = await dump(p, 'scope split', open);
    const items = await pick(p, 'kvartal axtar…', /1-ci/);
    console.log(`[picker items] ${JSON.stringify((items ?? []).filter((x) => /bütün|1-ci|2-ci/.test(x)).slice(0, 8))}`);
    await p.locator('input[placeholder^="cərgə"]').first().fill('1-999'); await pause(p);
    const bad = await dump(p, 'line 1 = 1-ci, rows 1-999', split);
    await p.getByRole('button', { name: /əlavə et$/ }).filter({ hasText: /^\+ / }).last().click(); await pause(p);
    const two = await dump(p, 'second line added', bad);
    const typed = p.locator('input[placeholder="kvartal axtar…"]').last();
    await typed.click(); await typed.fill('zzzz'); await pause(p);
    await dump(p, 'line 2 search «zzzz»', two);
    await typed.fill(''); await pause(p, 200);
    await pick(p, 'kvartal axtar…', /bütün kvartallar/);
    await dump(p, 'line 2 = a group option', two);
    // Lot link (P:15836): the dashed «+ lota bağla…» select.
    const lot = p.locator('select').filter({ has: p.locator('option', { hasText: '+ lota bağla…' }) }).first();
    if (await lot.count()) {
      await lot.selectOption({ index: 1 }); await pause(p);
      await dump(p, 'one lot linked', two);
    } else console.log('no «+ lota bağla…» select');
  }, 'Məsrəf');

  await screen(tag, mutate, 'capex drawer', async (p) => {
    const base = await dump(p, 'capex view', null);
    await p.getByRole('button', { name: 'Sərmayə əlavə et', exact: true }).last().click(); await pause(p, 600);
    await dump(p, 'drawer open', base);
    const items = await pick(p, 'obyekt/kvartal axtar…');
    console.log(`[picker items] ${JSON.stringify((items ?? []).slice(0, 10))}`);
  }, 'Sərmayə');

  await screen(tag, mutate, 'kassa op Məxaric', async (p) => {
    const base = await dump(p, 'kassa view', null);
    await p.getByRole('button', { name: 'Kassa əməliyyatı', exact: true }).click(); await pause(p, 500);
    await p.locator('select').filter({ has: p.locator('option[value="mexaric"]') }).first().selectOption('mexaric'); await pause(p);
    await dump(p, 'op Məxaric (digər)', base);
  }, 'Kassa');

  await screen(tag, mutate, 'shipment expense link', async (p) => {
    const row = p.locator('tbody tr.agri-row').first();
    if (!(await row.count())) { console.log('no shipment row'); return; }
    await row.click(); await pause(p, 600);
    const add = p.getByRole('button', { name: '+ Xərc əlavə et' });
    if (!(await add.count())) { console.log('no «+ Xərc əlavə et» on the first card'); return; }
    const before = new Set(await lines(p));
    await add.click(); await pause(p, 800);
    await dump(p, 'expense drawer with a shipment link', before);
  }, 'Göndərmələr');
}
await browser.close();
