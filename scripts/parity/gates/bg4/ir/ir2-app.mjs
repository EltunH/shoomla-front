// IR2 (irrigation «Suvarma qrafiki» tab): the app side of the behaviour table (docs/inventory/drafts/irrigation-ir.md
// C-1 .. C-24), element by element against `ir2-proto-<width>.txt` / `irr-proto-<width>.txt`: the due line, segments,
// rows of each state, the form's edge values, the preview, «Ləğv et», a save, «Suvarıldı», «Sonlandır», «Təkrarla»,
// «Sil» with Escape / outside click, the filters, roles, «Bütün bağlar», overflow, every /v1 answer >= 400 and console
// errors. MSW mock data (the writes stay in the page).
// Usage: node scripts/parity/s4-irr/ir2-app.mjs [width] > scripts/parity/s4-irr/out/ir2-app-<width>.txt
// Needs the dev server on http://localhost:5173 (`npx vite`).
import { chromium, openApp } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const failures = [];
const consoleErrors = [];

function watch(page, who) {
  page.on('response', (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400) failures.push(`${who} ${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(`${who} ${m.text().slice(0, 160)}`);
  });
}
async function as(email, farm = 'Quba Bağı') {
  const page = await openApp(browser, '/', width, 900, email);
  watch(page, email);
  if (farm) {
    await page.getByRole('button', { name: /^Bağ seçimi/ }).click();
    await page.getByRole('menuitemradio', { name: new RegExp(`^${farm}`) }).click();
    await wait(page, 600);
  }
  await page.goto(`http://localhost:5173/irrigation`);
  await page.getByRole('tab', { name: 'Suvarma qrafiki' }).waitFor({ timeout: 10000 });
  await wait(page, 900);
  return page;
}
const lines = (p) => p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean));
const overflow = (p) => p.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }));
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((d) => ({ w: Math.round(d.getBoundingClientRect().width), text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean) })));
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], [role=status]')].map((t) => t.innerText.trim()).filter(Boolean));
const panel = (p) => p.getByRole('region', { name: 'Yeni suvarma qrafiki' });
const errs = async (p) => (await lines(p)).filter((t) => /seçin\.|olmalıdır|yazılmalıdır|ola bilməz|Suvarma günləri/.test(t));
const rowsText = (p) => p.evaluate(() => [...document.querySelectorAll('ul[aria-label="Suvarma qrafikləri"] > li')].map((li) => li.innerText.split('\n').map((t) => t.trim()).filter(Boolean)));
const pad = (n) => String(n).padStart(2, '0');
const day = (offset) => { const d = new Date(Date.now() + offset * 864e5); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const create = async (p, { kv, every, hours, start, end = '', note = '' }) => {
  await p.getByRole('button', { name: 'Yeni qrafik' }).click(); await wait(p);
  const pn = panel(p);
  await pn.getByRole('combobox').selectOption(kv);
  await pn.getByRole('spinbutton').fill(every); await pn.getByRole('textbox', { name: /Neçə saat/ }).fill(hours);
  await pn.getByLabel(/Başlama/).fill(start); await pn.getByLabel(/Bitmə/).fill(end); await pn.getByRole('textbox', { name: /Qeyd/ }).fill(note); await wait(p, 200);
  await pn.getByRole('button', { name: 'Qrafiki yarat' }).click(); await wait(p, 800);
};

try {
  const p = await as('sahib@shoomla.az');
  show('qrafik head', (await lines(p)).slice(0, 20));
  show('overflow qrafik', await overflow(p));
  show('rows aktiv', await rowsText(p));
  // Form defaults and edge values.
  await p.getByRole('button', { name: 'Yeni qrafik' }).click(); await wait(p);
  const pn = panel(p);
  show('form values', await pn.locator('input, select').evaluateAll((els) => els.map((e) => e.value)));
  show('form labels', await pn.locator('label').allInnerTexts());
  show('form placeholders', await pn.locator('input').evaluateAll((els) => els.map((e) => e.placeholder)));
  show('form width', await pn.evaluate((e) => Math.round(e.getBoundingClientRect().width)));
  show('save ready empty', await pn.getByRole('button', { name: 'Qrafiki yarat' }).getAttribute('data-ready'));
  await pn.getByRole('button', { name: 'Qrafiki yarat' }).click(); await wait(p, 200);
  show('err empty', await errs(p));
  await pn.getByRole('combobox').selectOption('f1k1');
  for (const every of ['2.5', '', '366', '-1', '0']) {
    await pn.getByRole('spinbutton').fill(every); await pn.getByRole('textbox', { name: /Neçə saat/ }).fill(''); await wait(p, 150);
    show(`every «${every}»`, await errs(p));
  }
  await pn.getByRole('spinbutton').fill('3');
  for (const hours of ['25', '0', 'abc', '2.5', '0,25']) {
    await pn.getByRole('textbox', { name: /Neçə saat/ }).fill(hours); await wait(p, 150);
    show(`hours «${hours}»`, await errs(p));
  }
  await pn.getByRole('textbox', { name: /Neçə saat/ }).fill('2'); await pn.getByLabel(/Başlama/).fill(''); await wait(p, 150);
  show('start cleared', await errs(p));
  await pn.getByLabel(/Başlama/).fill(day(0)); await pn.getByLabel(/Bitmə/).fill(day(-1)); await wait(p, 150);
  show('end < start', await errs(p));
  await pn.getByLabel(/Bitmə/).fill(day(6)); await wait(p, 150);
  show('every 3 end +6', await errs(p));
  await pn.getByRole('button', { name: 'Ləğv et' }).click(); await wait(p);
  show('after Ləğv et', (await lines(p)).filter((t) => /Yeni suvarma qrafiki/.test(t)));
  // Schedules of each state, as the prototype run.
  await create(p, { kv: 'f1k3', every: '3', hours: '4', start: day(2), note: 'gələcək' });
  await create(p, { kv: 'f1k2', every: '3', hours: '1,5', start: day(-1), end: day(30), note: 'gözləyir' });
  await create(p, { kv: 'f1k4', every: '2', hours: '24', start: day(-2) });
  show('toasts', await toasts(p));
  show('qrafik after create', (await lines(p)).slice(0, 20));
  show('rows after create', await rowsText(p));
  show('overflow rows', await overflow(p));
  // «Suvarıldı» on the due one of 2 days ago.
  const dueRow = p.locator('ul[aria-label="Suvarma qrafikləri"] > li', { hasText: '2 gündən bir · 24 saat' });
  await dueRow.getByRole('button', { name: 'Suvarıldı' }).click(); await wait(p);
  show('log from plan hours', await p.getByRole('dialog').getByRole('textbox', { name: /Neçə saat/ }).inputValue());
  show('log from plan', await dialogs(p));
  await p.getByRole('dialog').getByRole('button', { name: 'Yadda saxla' }).click(); await wait(p, 900);
  show('row after log', (await rowsText(p)).find((r) => r.includes('2 gündən bir · 24 saat')));
  // Filters.
  const search = p.getByPlaceholder('Axtar: kvartal, məsul, qeyd, göl…');
  for (const q of ['gələcək', '2-ci', 'elçin', 'zzzz']) {
    await search.fill(q); await wait(p, 900);
    show(`search «${q}»`, (await lines(p)).filter((t) => /kvartal$|Aktiv|Bitmiş|suvarılmalıdır|günü yoxdur|süzgəcə/.test(t)));
  }
  await search.fill(''); await wait(p, 600);
  const prod = p.getByRole('combobox', { name: 'Bağ' });
  show('product options', await prod.locator('option').allInnerTexts());
  await prod.selectOption({ index: 2 }); await wait(p, 700);
  show('product 2', (await lines(p)).filter((t) => /kvartal$|Aktiv|Bitmiş|suvarılmalıdır|günü yoxdur|süzgəcə/.test(t)));
  await prod.selectOption({ index: 0 }); await wait(p, 300);
  await p.getByLabel('Başlanğıc tarix').fill(day(1)); await wait(p, 700);
  show('from +1', (await lines(p)).filter((t) => /kvartal$|Aktiv|Bitmiş|suvarılmalıdır|günü yoxdur|süzgəcə/.test(t)));
  await p.getByLabel('Başlanğıc tarix').fill(''); await p.getByLabel('Son tarix').fill(day(0)); await wait(p, 700);
  show('to today', (await lines(p)).filter((t) => /kvartal$|Aktiv|Bitmiş|suvarılmalıdır|günü yoxdur|süzgəcə/.test(t)));
  await p.getByRole('button', { name: 'Təmizlə' }).click(); await wait(p, 600);
  // End the «gələcək» one: Escape, outside click, the reason gate.
  const future = p.locator('ul[aria-label="Suvarma qrafikləri"] > li', { hasText: 'gələcək' }).first();
  await future.getByRole('button', { name: 'Sonlandır' }).click(); await wait(p);
  show('end dialog', await dialogs(p));
  await p.keyboard.press('Escape'); await wait(p);
  show('end after Escape', (await dialogs(p)).length);
  await p.mouse.click(5, 5); await wait(p);
  show('end after outside click', (await dialogs(p)).length);
  const reason = p.getByRole('dialog').getByRole('textbox');
  show('end placeholder', await reason.getAttribute('placeholder'));
  await reason.fill('  ab  '); await wait(p, 150);
  show('end «  ab  » disabled', await p.getByRole('dialog').getByRole('button', { name: 'Sonlandır' }).isDisabled());
  await reason.fill('yağış başladı'); await wait(p, 150);
  await p.getByRole('dialog').getByRole('button', { name: 'Sonlandır' }).click(); await wait(p, 900);
  show('end toasts', await toasts(p));
  await p.getByRole('button', { name: /^Bitmiş/ }).click(); await wait(p, 800);
  show('bitmis', (await lines(p)).slice(0, 50));
  const ended = p.locator('ul[aria-label="Suvarma qrafikləri"] > li', { hasText: 'gələcək' }).first();
  show('finished titles', await ended.locator('button[title]').evaluateAll((bs) => bs.map((b) => [b.innerText.trim(), b.title])));
  await ended.getByRole('button', { name: 'Təkrarla' }).click(); await wait(p);
  show('repeat values', await panel(p).locator('input, select').evaluateAll((els) => els.map((e) => e.value)));
  await panel(p).getByRole('button', { name: 'Ləğv et' }).click(); await wait(p);
  const expired = p.locator('ul[aria-label="Suvarma qrafikləri"] > li', { hasText: 'Test ucundur' }).first();
  await expired.getByRole('button', { name: 'Təkrarla' }).click(); await wait(p);
  show('repeat expired values', await panel(p).locator('input, select').evaluateAll((els) => els.map((e) => e.value)));
  await panel(p).getByRole('button', { name: 'Ləğv et' }).click(); await wait(p);
  await ended.getByRole('button', { name: 'Sil' }).click(); await wait(p);
  show('delete dialog', await dialogs(p));
  await p.keyboard.press('Escape'); await wait(p);
  show('delete after Escape', (await dialogs(p)).length);
  await p.mouse.click(5, 5); await wait(p);
  show('delete after outside click', (await dialogs(p)).length);
  await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click(); await wait(p);
  show('delete after Bağla', (await dialogs(p)).length);
  await ended.getByRole('button', { name: 'Sil' }).click(); await wait(p);
  await p.getByRole('dialog').getByRole('button', { name: 'Sil' }).click(); await wait(p, 900);
  show('delete toasts', await toasts(p));
  await p.getByRole('button', { name: /^Hamısı$/ }).click(); await wait(p, 800);
  show('hamisi', (await lines(p)).slice(0, 80));
  show('overflow hamisi', await overflow(p));
  await p.context().close();

  // Roles and scope.
  for (const email of ['operator@shoomla.az', 'menecer@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az']) {
    const q = await as(email);
    show(`${email} buttons`, await q.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim()).filter((t) => /Yeni|Suvarıldı|Sonlandır|Təkrarla|^Sil$/.test(t))));
    show(`${email} banner`, (await lines(q)).filter((t) => /yalnız baxışdır/.test(t)));
    await q.context().close();
  }
  const all = await as('sahib@shoomla.az', 'Bütün bağlar');
  show('all farms', (await lines(all)).slice(0, 30));
  show('all farms buttons', await all.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim()).filter((t) => /Yeni|Suvarıldı|Sonlandır|Təkrarla|^Sil$/.test(t))));
  await all.context().close();
  const empty = await as('yeni@shoomla.az', null);
  show('empty farm', (await lines(empty)).slice(0, 20));
  await empty.context().close();
} catch (err) {
  console.log('ERROR', err.message);
} finally {
  show('/v1 >= 400', failures);
  show('console errors', consoleErrors);
  await browser.close();
}
