// IR3 (irrigation «Göllər» tab): the prototype side of the behaviour table rows the map run (`irr-proto-<width>.txt`)
// did not cover (docs/inventory/drafts/irrigation-ir.md IR3 section): the card geometry, the edit dialog's prefilled
// values and chip states, Escape / outside click on the lake and the delete / archive dialogs, the numeric error toast,
// «İmtina» of the archive dialog (closes the small one only), the archive list collapsed by default, «Bütün bağlar»
// (farm label, «Bağ» select), the Operator's edit dialog and archive list, dialog widths at this width.
// Fresh contexts seeded from SHOOMLA_OWNER_DATA; the writes stay in the throw-away context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s4-irr/ir3-proto.mjs [width] > scripts/parity/s4-irr/out/ir3-proto-<width>.txt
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
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('span')].filter((s) => s.style.wordBreak === 'break-word').map((s) => s.innerText));
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.style.position === 'fixed' && d.getBoundingClientRect().width > 0 && d.innerText.trim() && /rgba\(15, 23, 42/.test(d.style.background)).map((d) => ({ z: d.style.zIndex, w: Math.round(d.firstElementChild.getBoundingClientRect().width), text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean) })));
const overflow = (p) => p.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }));
const btn = (p, re) => p.locator('main button', { hasText: re });
async function goIrr(p) {
  const nav = p.locator('.agri-nav', { hasText: 'Suvarma & Göllər' }).first();
  if (!(await nav.isVisible())) { await p.locator('header button').first().click(); await wait(p, 500); }
  await nav.click(); await wait(p, 700); }
async function tab(p, name) { await p.locator('main button', { hasText: new RegExp(`^${name}$`) }).first().click(); await wait(p, 500); }
async function pickFarm(p, label) {
  const open = () => p.evaluate(() => [...document.querySelectorAll('header .agri-row')].some((r) => r.getBoundingClientRect().width > 0));
  if (!(await open())) { await p.locator('header button').nth(1).click(); await wait(p); }
  const ok = await p.evaluate((l) => { const r = [...document.querySelectorAll('header .agri-row')].find((x) => x.innerText.trim().split(/\s*\n\s*/)[0] === l); if (r) r.click(); return !!r; }, label);
  await wait(p, 700); return ok; }
const lk = (p) => p.locator('div[style*="z-index: 60"] .agri-modal-card');
const small = (p) => p.locator('div[style*="z-index: 62"]');
/** The chips of the lake dialog with their state (on = the blue border). */
const chips = (p) => lk(p).locator('button').evaluateAll((els) => els.filter((b) => b.style.minHeight === '44px' && b.style.borderRadius === '10px').map((b) => `${b.innerText.trim()}${b.style.border.includes('14, 165, 233') ? ' [on]' : ''}`));

try {
  const p = await protoAs('');
  await goIrr(p);
  await tab(p, 'Göllər');
  show('goller', (await lines(p)).slice(0, 40));
  show('cards', await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.style.gridTemplateColumns?.includes('300px')).map((g) => ({ cols: g.style.gridTemplateColumns, cards: [...g.children].map((c) => Math.round(c.getBoundingClientRect().width)) }))));
  show('overflow goller', await overflow(p));
  // Edit dialog of the first card: prefilled values and chips.
  await btn(p, /^Redaktə$/).first().click(); await wait(p);
  show('edit dialog', await dialogs(p));
  show('edit inputs', await lk(p).locator('input').evaluateAll((els) => els.map((e) => [e.placeholder, e.value])));
  show('edit chips', await chips(p));
  show('edit dims line', await lk(p).locator('div.tnum').allInnerTexts());
  await p.keyboard.press('Escape'); await wait(p);
  show('after Escape dialogs', (await dialogs(p)).length);
  await p.mouse.click(5, 5); await wait(p);
  show('after outside click dialogs', (await dialogs(p)).length);
  // Chip toggles: status one, sources and kvartals many.
  await lk(p).locator('button', { hasText: /^Tikilir$/ }).click();
  await lk(p).locator('button', { hasText: /^Yağış \/ qar$/ }).click();
  await lk(p).locator('button', { hasText: /^Quyu \/ artezian$/ }).click();
  await lk(p).locator('button', { hasText: /^Alma bağı · 2-ci kvartal$/ }).click(); await wait(p);
  show('chips after toggles', await chips(p));
  // The numeric error toast: m³ mode with text, then a negative.
  await lk(p).locator('button', { hasText: /^Həcm yazıram \(m³\)$/ }).click(); await wait(p);
  const vol = lk(p).locator('input[placeholder="məs. 12000"]');
  show('m3 value after mode switch', await vol.inputValue());
  for (const raw of ['abc', '-5', '12 000,5']) {
    await vol.fill(raw); await wait(p, 150);
    await lk(p).locator('button', { hasText: /^Yadda saxla$/ }).click(); await wait(p, 500);
    show(`save vol «${raw}» toasts`, await toasts(p));
    show(`save vol «${raw}» dialogs`, (await dialogs(p)).length);
    if ((await dialogs(p)).length === 0) break;
  }
  show('goller after vol save', (await lines(p)).slice(0, 25));
  // «Sil / Arxiv» → the archive dialog; «İmtina» closes it only; Escape / outside click on it.
  await btn(p, /^Redaktə$/).first().click(); await wait(p);
  await lk(p).locator('button', { hasText: /^Sil \/ Arxiv$/ }).click(); await wait(p);
  show('archive dialog', (await dialogs(p)).map((d) => ({ z: d.z, w: d.w, head: d.text.slice(0, 2) })));
  show('archive placeholder', await small(p).locator('input').getAttribute('placeholder'));
  await p.keyboard.press('Escape'); await wait(p);
  show('archive after Escape', (await dialogs(p)).map((d) => d.z));
  await p.mouse.click(5, 5); await wait(p);
  show('archive after outside click', (await dialogs(p)).map((d) => d.z));
  await small(p).locator('button', { hasText: /^İmtina$/ }).click(); await wait(p);
  show('archive after İmtina', (await dialogs(p)).map((d) => d.z));
  await lk(p).locator('button', { hasText: /^Sil \/ Arxiv$/ }).click(); await wait(p);
  await small(p).locator('input').fill('  sınaq  '); await wait(p);
  await small(p).locator('button', { hasText: /^Arxivə göndər$/ }).click(); await wait(p, 600);
  show('after archive dialogs', (await dialogs(p)).length);
  show('archive section closed', (await lines(p)).filter((t) => /Arxiv göllər|arxiv:|Geri qaytar/.test(t)));
  await btn(p, /Arxiv göllər/).click(); await wait(p);
  show('archive section open', (await lines(p)).filter((t) => /Arxiv göllər|arxiv:|Geri qaytar/.test(t)));
  // A new lake, then its delete dialog (no records): widths, Escape.
  await btn(p, /^Yeni göl$/).click(); await wait(p);
  show('new values', await lk(p).locator('input').evaluateAll((els) => els.map((e) => [e.placeholder, e.value])));
  show('new chips', await chips(p));
  await lk(p).locator('input').first().fill('A'); await wait(p);
  show('name «A» save style', await lk(p).locator('button', { hasText: /^Yadda saxla$/ }).evaluate((b) => [b.style.background, b.style.cursor]));
  show('name «A» warn', (await dialogs(p))[0]?.text.filter((t) => /istəyə bağlı|artıq var/.test(t)));
  await lk(p).locator('input').first().fill('  Sil-Göl  '); await wait(p);
  await lk(p).locator('button', { hasText: /^Yadda saxla$/ }).click(); await wait(p, 600);
  show('new saved', (await lines(p)).filter((t) => /Sil-Göl/.test(t)));
  const card = p.locator('main div', { hasText: /^Sil-Göl$/ }).last().locator('xpath=ancestor::div[contains(@style,"border-radius: 14px")][1]');
  show('new card', (await card.innerText()).split('\n').map((t) => t.trim()).filter(Boolean));
  await card.locator('button', { hasText: /^Redaktə$/ }).click(); await wait(p);
  await lk(p).locator('button', { hasText: /^Sil \/ Arxiv$/ }).click(); await wait(p);
  show('delete dialog', (await dialogs(p)).map((d) => ({ z: d.z, w: d.w, text: d.text })));
  await p.keyboard.press('Escape'); await wait(p);
  show('delete after Escape', (await dialogs(p)).map((d) => d.z));
  await small(p).locator('button', { hasText: /^İmtina$/ }).click(); await wait(p);
  await lk(p).locator('button', { hasText: /^İmtina$/ }).click(); await wait(p);
  show('after İmtina both', (await dialogs(p)).length);
  // «Bütün bağlar»: farm labels on the cards, «Bağ» select in the new dialog.
  if (await pickFarm(p, 'Bütün bağlar')) {
    await goIrr(p); await tab(p, 'Göllər');
    show('all farms goller', (await lines(p)).slice(0, 60));
    if (await btn(p, /^Yeni göl$/).count()) {
      await btn(p, /^Yeni göl$/).click(); await wait(p);
      show('all farms new dialog', (await dialogs(p)).map((d) => ({ w: d.w, text: d.text.slice(0, 8) })));
      show('all farms farm options', await lk(p).locator('select option').allInnerTexts());
      await lk(p).locator('button', { hasText: /^İmtina$/ }).click(); await wait(p);
    } else show('all farms new', 'no «Yeni göl»');
  }
  await p.context().close();

  // The Operator: edit without «Sil / Arxiv»; the archive list without «Geri qaytar» (code P:2508 `lkIsSahib`).
  const o = await protoAs('qa-operator@qa.az');
  await goIrr(o); await tab(o, 'Göllər');
  await btn(o, /^Redaktə$/).first().click(); await wait(o);
  show('operator edit buttons', await lk(o).locator('button').evaluateAll((els) => els.map((b) => b.innerText.trim()).filter((t) => /Sil|İmtina|Yadda/.test(t))));
  await o.context().close();
} catch (err) {
  console.log('ERROR', err.message);
}
await browser.close();
