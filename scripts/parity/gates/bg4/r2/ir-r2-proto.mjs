// Gate BG4 round 2, irrigation (prototype side): G-1 `lkVolCalcStr` (P:10447-10448) on the edit dialog with the point 5
// edge set, G-2 `lkIsSahib` (P:10460) for the Operator, G-4 the root state `irTab` / filters / `irFSt` (P:10324, P:10338)
// across a module round trip and a farm switch, live with the owner data.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg4/r2/ir-r2-proto.mjs [width] > scripts/parity/gates/bg4/r2/out/ir-r2-proto-<width>.txt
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
const wait = (p, ms = 400) => p.waitForTimeout(ms);
async function goNav(p, text) {
  const nav = p.locator('.agri-nav', { hasText: text }).first();
  if (!(await nav.isVisible())) { await p.locator('header button').first().click(); await wait(p, 500); }
  await nav.click(); await wait(p, 800);
}
async function tab(p, name) { await p.locator('main button', { hasText: new RegExp(`^${name}$`) }).first().click(); await wait(p, 500); }
/** The irrigation tab buttons with their state (the active one has the green underline). */
const tabs = (p) => p.locator('main button').evaluateAll((bs) => bs.filter((b) => /^(Suvarma qrafiki|Jurnal|Göllər)$/.test(b.innerText.trim())).map((b) => `${b.innerText.trim()}${/22, 163, 74|21, 128, 61|22, 101, 52/.test(getComputedStyle(b).borderBottomColor) && getComputedStyle(b).borderBottomWidth !== '0px' ? ' [on]' : ''} (${getComputedStyle(b).borderBottomColor} ${getComputedStyle(b).borderBottomWidth} ${getComputedStyle(b).fontWeight})`));
const inputs = (p) => p.locator('main').evaluate((m) => [...m.querySelectorAll('input, select')].filter((n) => n.offsetParent !== null).map((n) => `${n.placeholder || n.type}=${n.value}`));
const lk = (p) => p.locator('div[style*="z-index: 60"] .agri-modal-card');
async function pickFarm(p, label) {
  const open = () => p.evaluate(() => [...document.querySelectorAll('header .agri-row')].some((r) => r.getBoundingClientRect().width > 0));
  if (!(await open())) { await p.locator('header button').nth(1).click(); await wait(p); }
  const ok = await p.evaluate((l) => { const r = [...document.querySelectorAll('header .agri-row')].find((x) => x.innerText.trim().split(/\s*\n\s*/)[0] === l); if (r) r.click(); return !!r; }, label);
  await wait(p, 700); return ok; }

try {
  const p = await protoAs('');
  await goNav(p, 'Suvarma & Göllər');
  await tab(p, 'Göllər');
  await p.locator('main button', { hasText: /^Redaktə$/ }).first().click(); await wait(p);
  show('G-1 edit inputs', await lk(p).locator('input').evaluateAll((els) => els.map((e) => [e.placeholder, e.value])));
  const dimsOn = await lk(p).locator('button', { hasText: /^Ölçülərdən hesabla$/ });
  if (await dimsOn.count()) { await dimsOn.click(); await wait(p); }
  const line = () => lk(p).locator('div.tnum').allInnerTexts();
  show('G-1 dims line on open', await line());
  const dimInputs = lk(p).locator('input[placeholder="en, m"], input[placeholder="uzunluq, m"], input[placeholder="dərinlik, m"]');
  show('G-1 dim inputs', await dimInputs.evaluateAll((els) => els.map((e) => [e.placeholder, e.value])));
  const depth = dimInputs.nth(2);
  for (const v of ['', '0', 'abc', '-3', '0,004', '4', '3']) {
    await depth.fill(v); await wait(p, 200);
    show(`G-1 depth «${v}»`, await line());
  }
  await lk(p).locator('button', { hasText: /^İmtina$/ }).click(); await wait(p);

  // G-4: Qrafik filters and segment, Jurnal, Göllər across a module round trip.
  await tab(p, 'Suvarma qrafiki');
  show('G-4 Qrafik inputs (start)', await inputs(p));
  const search = p.locator('main input[placeholder^="Axtar"]').first();
  if (await search.count()) { await search.fill('Alma'); await wait(p); }
  const seg = p.locator('main button', { hasText: /^(Bitmiş|Hamısı)/ }).first();
  show('G-4 segment buttons', await p.locator('main button', { hasText: /^(Aktiv|Bitmiş|Hamısı)/ }).allInnerTexts());
  if (await seg.count()) { await seg.click(); await wait(p); }
  show('G-4 Qrafik inputs (set)', await inputs(p));
  await tab(p, 'Jurnal');
  show('G-4 Jurnal inputs (set)', await inputs(p));
  show('G-4 tabs before', await tabs(p));
  await goNav(p, 'Sahə işləri');
  await goNav(p, 'Suvarma & Göllər');
  show('G-4 tabs after Sahə işləri round trip', await tabs(p));
  show('G-4 Jurnal inputs after', await inputs(p));
  await tab(p, 'Suvarma qrafiki');
  show('G-4 Qrafik inputs after', await inputs(p));
  await tab(p, 'Göllər');
  await goNav(p, 'Sahə işləri');
  await goNav(p, 'Suvarma & Göllər');
  show('G-4 tabs after Göllər round trip', await tabs(p));
  show('G-4 farm switch Şamaxı', await pickFarm(p, 'Şamaxı Bağı'));
  show('G-4 tabs after farm switch', await tabs(p));
  await tab(p, 'Suvarma qrafiki');
  show('G-4 Qrafik inputs after farm switch', await inputs(p));
  await p.context().close();
} catch (e) {
  show('owner FAILED', String(e).split('\n')[0]);
}
try {
  const o = await protoAs('qa-operator@qa.az');
  await goNav(o, 'Suvarma & Göllər');
  await tab(o, 'Göllər');
  await o.locator('main button', { hasText: /^Redaktə$/ }).first().click(); await wait(o);
  show('G-2 Operator «Sil / Arxiv»', await lk(o).locator('button', { hasText: /^Sil \/ Arxiv$/ }).count());
  await lk(o).locator('button', { hasText: /^İmtina$/ }).click(); await wait(o);
  const arch = o.locator('main button', { hasText: /Arxiv göllər/ });
  if (await arch.count()) { await arch.click(); await wait(o); }
  show('G-2 Operator «Geri qaytar»', await o.locator('main button', { hasText: /^Geri qaytar$/ }).count());
  await o.context().close();
} catch (e) {
  show('operator FAILED', String(e).split('\n')[0]);
}
await browser.close();
