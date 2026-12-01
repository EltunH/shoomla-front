// IR1 (irrigation Jurnal tab): the prototype side of the behaviour table rows the map run did not cover
// (docs/inventory/drafts/irrigation-ir.md B-1 .. B-35): the log dialog's hour edge values, the date cleared, the lake
// cleared by a kvartal change, Escape / outside click on the log and cancel dialogs, «Təmizlə», a product filter.
// Fresh contexts seeded from SHOOMLA_OWNER_DATA; the writes stay in the throw-away context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s4-irr/ir1-proto.mjs [width] > scripts/parity/s4-irr/out/ir1-proto-<width>.txt
// Needs the prototype served: python -I -m http.server 8090 --bind 127.0.0.1 --directory sources
import { readFileSync } from 'node:fs';
import { chromium, PROTO_URL } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));

async function protoAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((s) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  if (email) { await p.locator('input').first().fill(email); await p.locator('input[type=password]').fill('demo1234'); }
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}
const wait = (p, ms = 350) => p.waitForTimeout(ms);
const lines = (p) => p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean));
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.style.position === 'fixed' && d.getBoundingClientRect().width > 0 && d.innerText.trim() && /rgba\(15, 23, 42/.test(d.style.background)).map((d) => ({ w: Math.round(d.firstElementChild.getBoundingClientRect().width), text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean) })));
const errOf = async (p) => (await dialogs(p))[0]?.text.filter((t) => /seçin\.|yazılmalıdır|yazılmır|yazın\.|artıq yazılıb/.test(t)) ?? null;
const overflow = (p) => p.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }));
const btn = (p, re) => p.locator('main button', { hasText: re });
async function goIrr(p) {
  const nav = p.locator('.agri-nav', { hasText: 'Suvarma & Göllər' }).first();
  if (!(await nav.isVisible())) { await p.locator('header button').first().click(); await wait(p, 500); }
  await nav.click(); await wait(p, 700); }
async function tab(p, name) { await p.locator('main button', { hasText: new RegExp(`^${name}$`) }).first().click(); await wait(p, 500); }
const saveBg = (p) => p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Yadda saxla' && x.getBoundingClientRect().width > 0); return b ? b.style.background : null; });

try {
  const p = await protoAs('');
  await goIrr(p);
  await tab(p, 'Jurnal');
  show('jurnal head', (await lines(p)).slice(0, 14));
  show('overflow jurnal', await overflow(p));
  // Log dialog: hour edge values (kvartal and today set).
  await btn(p, /^Suvarma yaz$/).click(); await wait(p);
  const dlg = p.locator('div[style*="z-index: 80"]');
  show('save bg empty form', await saveBg(p));
  await dlg.locator('select').first().selectOption({ index: 1 }); await wait(p);
  for (const hours of ['', '0', 'abc', '25', '2,5', '0,25']) {
    await dlg.locator('input[inputmode=decimal]').fill(hours); await wait(p, 150);
    await p.locator('button', { hasText: /^Yadda saxla$/ }).click(); await wait(p, 250);
    show(`hours «${hours}»`, { err: await errOf(p), bg: await saveBg(p), open: (await dialogs(p)).length });
    if ((await dialogs(p)).length === 0) { await btn(p, /^Suvarma yaz$/).click(); await wait(p); await dlg.locator('select').first().selectOption({ index: 1 }); await wait(p); }
  }
  // Date cleared.
  await dlg.locator('input[inputmode=decimal]').fill('2'); await dlg.locator('input[type=date]').fill(''); await wait(p, 150);
  await p.locator('button', { hasText: /^Yadda saxla$/ }).click(); await wait(p, 250);
  show('date cleared', await errOf(p));
  // Lake picked, then another kvartal: the lake goes back to none.
  const lakeSel = dlg.locator('select').nth(1);
  const lakeOpts = await lakeSel.locator('option').allInnerTexts();
  if (lakeOpts.length > 1) { await lakeSel.selectOption({ index: 1 }); await wait(p, 150); }
  show('lake before kv change', await lakeSel.evaluate((s) => s.options[s.selectedIndex].text));
  await dlg.locator('select').first().selectOption({ index: 2 }); await wait(p, 250);
  show('lake after kv change', await lakeSel.evaluate((s) => s.options[s.selectedIndex].text));
  // Escape and an outside click.
  await p.keyboard.press('Escape'); await wait(p);
  show('log dialog after Escape', (await dialogs(p)).length);
  await p.mouse.click(5, 5); await wait(p);
  show('log dialog after outside click', (await dialogs(p)).length);
  await p.locator('button', { hasText: /^Bağla$/ }).click(); await wait(p);
  show('log dialog after Bağla', (await dialogs(p)).length);
  // Cancel dialog: Escape, outside click, «ab».
  await btn(p, /^Ləğv$/).first().click(); await wait(p);
  show('cancel dialog', await dialogs(p));
  await p.keyboard.press('Escape'); await wait(p);
  show('cancel after Escape', (await dialogs(p)).length);
  await p.mouse.click(5, 5); await wait(p);
  show('cancel after outside click', (await dialogs(p)).length);
  await p.locator('input[placeholder^="məs. səhv"]').fill('ab'); await wait(p, 150);
  await p.locator('button', { hasText: /^Ləğv et$/ }).click(); await wait(p, 250);
  show('cancel ab still open', (await dialogs(p)).length);
  await p.locator('button', { hasText: /^Bağla$/ }).click(); await wait(p);
  // Product filter + clear.
  const prodSel = p.locator('main select').first();
  show('product options', await prodSel.locator('option').allInnerTexts());
  await prodSel.selectOption({ index: 1 }); await wait(p);
  show('jurnal product filter', (await lines(p)).slice(5, 24));
  await btn(p, /^Təmizlə$/).first().click(); await wait(p);
  show('jurnal after Təmizlə', (await lines(p)).slice(5, 14));
  // Dates: from after every row.
  await p.locator('main input[type=date]').first().fill('2026-11-29'); await wait(p);
  show('jurnal from 29.11', (await lines(p)).slice(5, 16));
  await btn(p, /^Təmizlə$/).first().click(); await wait(p);
} finally {
  await browser.close();
}
