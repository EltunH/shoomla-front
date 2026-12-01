// IR2 (irrigation «Suvarma qrafiki» tab): the prototype side of the behaviour table rows the map run
// (`irr-proto-<width>.txt`) did not cover (docs/inventory/drafts/irrigation-ir.md IR2 section): the form's edge values
// («2,5» / «abc» / 366 days, 25 hours), the «Ləğv et» close, «Başlayır» / «Növbəti» chips, the filters on the rows and
// the counts, the search over the schedules, «Təkrarla» with an end, «Suvarıldı» hours, Escape / outside click on the
// delete dialog, the row titles, the form and dialogs at this width.
// Fresh contexts seeded from SHOOMLA_OWNER_DATA; the writes stay in the throw-away context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s4-irr/ir2-proto.mjs [width] > scripts/parity/s4-irr/out/ir2-proto-<width>.txt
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
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.style.position === 'fixed' && d.getBoundingClientRect().width > 0 && d.innerText.trim() && /rgba\(15, 23, 42/.test(d.style.background)).map((d) => ({ w: Math.round(d.firstElementChild.getBoundingClientRect().width), text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean) })));
const overflow = (p) => p.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }));
const btn = (p, re) => p.locator('main button', { hasText: re });
async function goIrr(p) {
  const nav = p.locator('.agri-nav', { hasText: 'Suvarma & Göllər' }).first();
  if (!(await nav.isVisible())) { await p.locator('header button').first().click(); await wait(p, 500); }
  await nav.click(); await wait(p, 700); }
const panel = (p) => p.locator('main div', { hasText: /^Yeni suvarma qrafiki$/ }).last().locator('xpath=..');
const errs = async (p) => (await lines(p)).filter((t) => /seçin\.|olmalıdır|yazılmalıdır|ola bilməz|Suvarma günləri/.test(t));
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const day = (offset) => iso(new Date(Date.now() + offset * 864e5));
const create = async (p, { kv = 1, every, hours, start, end = '', note = '' }) => {
  await btn(p, /^Yeni qrafik$/).click(); await wait(p);
  const pn = panel(p);
  await pn.locator('select').first().selectOption({ index: kv });
  const inputs = pn.locator('input');
  await inputs.nth(0).fill(every); await inputs.nth(1).fill(hours); await inputs.nth(2).fill(start); await inputs.nth(3).fill(end); await inputs.nth(4).fill(note); await wait(p);
  await pn.locator('button', { hasText: /^Qrafiki yarat$/ }).click(); await wait(p, 500);
};

try {
  const p = await protoAs('');
  await goIrr(p);
  show('qrafik head', (await lines(p)).slice(0, 20));
  show('overflow qrafik', await overflow(p));
  // Form defaults and edge values.
  await btn(p, /^Yeni qrafik$/).click(); await wait(p);
  const pn = panel(p);
  show('form values', await pn.locator('input, select').evaluateAll((els) => els.map((e) => e.value)));
  show('form labels', await pn.locator('label').allInnerTexts());
  show('form placeholders', await pn.locator('input').evaluateAll((els) => els.map((e) => e.placeholder)));
  show('form width', await pn.evaluate((e) => Math.round(e.getBoundingClientRect().width)));
  show('form grid', await pn.evaluate((e) => [...e.querySelectorAll('div')].find((d) => d.style.display === 'grid')?.style.gridTemplateColumns));
  await pn.locator('select').first().selectOption({ index: 1 });
  const inputs = pn.locator('input');
  // A number input: «2,5» and «abc» cannot be typed (Playwright refuses them like the browser).
  for (const every of ['2.5', '', '366', '-1', '0']) {
    // Hours left empty: a valid «every» shows the hours error instead of saving.
    await inputs.nth(0).fill(every); await inputs.nth(1).fill(''); await wait(p, 150);
    await pn.locator('button', { hasText: /^Qrafiki yarat$/ }).click(); await wait(p, 200);
    show(`every «${every}»`, { value: await inputs.nth(0).inputValue(), errs: await errs(p) });
  }
  await inputs.nth(0).fill('3');
  for (const hours of ['25', '0', 'abc', '2.5', '0,25']) {
    await inputs.nth(1).fill(hours); await wait(p, 150);
    show(`hours «${hours}»`, await errs(p));
  }
  await inputs.nth(1).fill('2'); await inputs.nth(2).fill(''); await wait(p, 150);
  show('start cleared', await errs(p));
  await inputs.nth(2).fill(day(0)); await inputs.nth(3).fill(day(0)); await wait(p, 150);
  show('end = start', await errs(p));
  await inputs.nth(3).fill(day(6)); await wait(p, 150);
  show('every 3 end +6', await errs(p));
  await inputs.nth(3).fill(day(9)); await wait(p, 150);
  show('every 3 end +9', await errs(p));
  // «Ləğv et» closes; the next open resets the values.
  await pn.locator('button', { hasText: /^Ləğv et$/ }).click(); await wait(p);
  show('after Ləğv et', (await lines(p)).filter((t) => /Yeni suvarma qrafiki/.test(t)));
  // Schedules of each state.
  await create(p, { every: '3', hours: '4', start: day(2), note: 'gələcək' });
  await create(p, { kv: 2, every: '3', hours: '1,5', start: day(-1), end: day(30), note: 'gözləyir' });
  await create(p, { kv: 3, every: '2', hours: '25', start: day(-2) });
  show('toasts', await toasts(p));
  const rows = await lines(p);
  show('qrafik rows', rows.slice(0, 60));
  show('row buttons titles', await p.evaluate(() => [...document.querySelectorAll('main button[title]')].map((b) => [b.innerText.trim(), b.title])));
  show('overflow rows', await overflow(p));
  // «Suvarıldı» hours (the due schedule of 2 days ago, every 2).
  await btn(p, /^Suvarıldı$/).first().click(); await wait(p);
  show('log from plan hours', await p.locator('div[style*="z-index: 80"] input[inputmode=decimal]').inputValue());
  show('log from plan', await dialogs(p));
  await p.locator('div[style*="z-index: 80"] button', { hasText: /^Bağla$/ }).click(); await wait(p);
  // Filters: search on the schedules, product, dates, the counts.
  const search = p.locator('main input[placeholder^="Axtar"]').first();
  for (const q of ['gələcək', '2-ci', 'elçin', 'zzzz']) {
    await search.fill(q); await wait(p);
    show(`search «${q}»`, (await lines(p)).filter((t) => /kvartal|Aktiv|Bitmiş|suvarılmalıdır|günü yoxdur|süzgəcə/.test(t)));
  }
  await search.fill(''); await wait(p);
  const prod = p.locator('main select').first();
  show('product options', await prod.locator('option').allInnerTexts());
  await prod.selectOption({ index: 2 }); await wait(p);
  show('product 2', (await lines(p)).filter((t) => /kvartal|Aktiv|Bitmiş|suvarılmalıdır|günü yoxdur|süzgəcə/.test(t)));
  await prod.selectOption({ index: 0 }); await wait(p);
  await p.locator('main input[type=date]').nth(0).fill(day(1)); await wait(p);
  show('from +1', (await lines(p)).filter((t) => /kvartal|Aktiv|Bitmiş|suvarılmalıdır|günü yoxdur|süzgəcə/.test(t)));
  await p.locator('main input[type=date]').nth(0).fill(''); await p.locator('main input[type=date]').nth(1).fill(day(0)); await wait(p);
  show('to today', (await lines(p)).filter((t) => /kvartal|Aktiv|Bitmiş|suvarılmalıdır|günü yoxdur|süzgəcə/.test(t)));
  await btn(p, /^Təmizlə$/).first().click(); await wait(p);
  // End one, then «Təkrarla» with an end date, delete dialog Escape / outside click.
  await btn(p, /^Sonlandır$/).nth(1).click(); await wait(p);
  show('end dialog', await dialogs(p));
  show('end placeholder', await p.locator('div[style*="z-index: 80"] input').getAttribute('placeholder'));
  await p.locator('div[style*="z-index: 80"] input').fill('  ab  '); await wait(p, 150);
  show('end «  ab  » bg', await p.locator('div[style*="z-index: 80"] button', { hasText: /^Sonlandır$/ }).evaluate((b) => b.style.background));
  await p.locator('div[style*="z-index: 80"] input').fill('yağış başladı'); await wait(p, 150);
  await p.locator('div[style*="z-index: 80"] button', { hasText: /^Sonlandır$/ }).click(); await wait(p, 500);
  await btn(p, /^Bitmiş/).first().click(); await wait(p);
  show('bitmis', (await lines(p)).slice(0, 50));
  await btn(p, /^Təkrarla$/).first().click(); await wait(p);
  show('repeat values', await panel(p).locator('input, select').evaluateAll((els) => els.map((e) => e.value)));
  await panel(p).locator('button', { hasText: /^Ləğv et$/ }).click(); await wait(p);
  await btn(p, /^Sil$/).first().click(); await wait(p);
  show('delete dialog', await dialogs(p));
  await p.keyboard.press('Escape'); await wait(p);
  show('delete after Escape', (await dialogs(p)).length);
  await p.mouse.click(5, 5); await wait(p);
  show('delete after outside click', (await dialogs(p)).length);
  await p.locator('div[style*="z-index: 80"] button', { hasText: /^Bağla$/ }).click(); await wait(p);
  show('delete after Bağla', (await dialogs(p)).length);
  await btn(p, /^Hamısı$/).first().click(); await wait(p);
  show('hamisi', (await lines(p)).slice(0, 70));
  show('overflow hamisi', await overflow(p));
  await p.context().close();
} catch (err) {
  console.log('ERROR', err.message);
} finally {
  await browser.close();
}
