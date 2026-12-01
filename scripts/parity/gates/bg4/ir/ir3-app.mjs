// IR3 (irrigation «Göllər» tab): the app side of the behaviour table (docs/inventory/drafts/irrigation-ir.md D-1 .. D-30),
// element by element against `ir3-proto-<width>.txt` / `irr-proto-<width>.txt`: the cards and their geometry, the new
// and edit dialogs (defaults, chips, the name rules, the number toast, Escape / outside click), a save by volume and by
// dimensions, «Sil / Arxiv» (the delete confirm, the archive choice from the 422 counts, «İmtina»), the archive list and
// «Geri qaytar», roles, «Bütün bağlar», the empty farm, overflow, every /v1 answer >= 400 and console errors. MSW mock
// data (the writes stay in the page).
// Usage: node scripts/parity/s4-irr/ir3-app.mjs [width] > scripts/parity/s4-irr/out/ir3-app-<width>.txt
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
  await page.getByRole('tab', { name: 'Göllər' }).click();
  await wait(page, 1200);
  return page;
}
const lines = (p) => p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean));
const overflow = (p) => p.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }));
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((d) => ({ w: Math.round(d.getBoundingClientRect().width), text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean) })));
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.trim()).filter(Boolean));
const dlg = (p, name) => p.getByRole('dialog', { name });
const chips = (d) => d.locator('button[aria-pressed]').evaluateAll((els) => els.map((b) => `${b.innerText.trim()}${b.getAttribute('aria-pressed') === 'true' ? ' [on]' : ''}`));
const card = (p, name) => p.locator('ul[aria-label="Göllər"] > li', { has: p.locator('[data-lake-name]', { hasText: new RegExp(`^${name}$`) }) });

try {
  const p = await as('sahib@shoomla.az');
  show('goller', (await lines(p)).slice(0, 40));
  show('cards', await p.evaluate(() => [...document.querySelectorAll('ul[aria-label="Göllər"]')].map((g) => ({ cols: getComputedStyle(g).gridTemplateColumns, cards: [...g.children].map((c) => Math.round(c.getBoundingClientRect().width)) }))));
  show('overflow goller', await overflow(p));
  // Edit dialog of the first card: prefilled values and chips.
  await card(p, 'Göl №1').getByRole('button', { name: 'Redaktə' }).click(); await wait(p);
  const edit = dlg(p, 'Gölü redaktə et');
  show('edit dialog', await dialogs(p));
  show('edit inputs', await edit.locator('input').evaluateAll((els) => els.map((e) => [e.placeholder, e.value])));
  show('edit chips', await chips(edit));
  await p.keyboard.press('Escape'); await wait(p);
  show('after Escape dialogs', (await dialogs(p)).length);
  await p.mouse.click(5, 5); await wait(p);
  show('after outside click dialogs', (await dialogs(p)).length);
  await edit.getByRole('button', { name: 'Tikilir' }).click();
  await edit.getByRole('button', { name: 'Yağış / qar' }).click();
  await edit.getByRole('button', { name: 'Quyu / artezian' }).click();
  await edit.getByRole('button', { name: 'Alma bağı · 3-cü kvartal' }).click(); await wait(p);
  show('chips after toggles', await chips(edit));
  await edit.getByRole('button', { name: 'Həcm yazıram (m³)' }).click(); await wait(p);
  const vol = edit.getByRole('textbox', { name: 'Həcm, m³' });
  show('m3 value after mode switch', await vol.inputValue());
  for (const raw of ['abc', '-5', '12 000,5']) {
    await vol.fill(raw); await wait(p, 150);
    await edit.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(p, 700);
    show(`save vol «${raw}» toasts`, await toasts(p));
    show(`save vol «${raw}» dialogs`, (await dialogs(p)).length);
    if ((await dialogs(p)).length === 0) break;
  }
  show('goller after vol save', (await lines(p)).slice(0, 25));
  // «Sil / Arxiv» on «Göl №2» (one log): the delete confirm, then the archive choice from the 422.
  await card(p, 'Göl №2').getByRole('button', { name: 'Redaktə' }).click(); await wait(p);
  await dlg(p, 'Gölü redaktə et').getByRole('button', { name: 'Sil / Arxiv' }).click(); await wait(p);
  show('delete confirm', await dialogs(p));
  await p.keyboard.press('Escape'); await wait(p);
  show('delete after Escape', (await dialogs(p)).length);
  await dlg(p, 'Gölü sil: Göl №2').getByRole('button', { name: 'Sil' }).click(); await wait(p, 900);
  show('archive dialog', await dialogs(p));
  const small = dlg(p, 'Gölü arxivə göndər: Göl №2');
  show('archive placeholder', await small.getByRole('textbox').getAttribute('placeholder'));
  await p.mouse.click(5, 5); await wait(p);
  show('archive after outside click', (await dialogs(p)).length);
  await small.getByRole('textbox').fill('ab'); await wait(p, 150);
  show('archive «ab» disabled', await small.getByRole('button', { name: 'Arxivə göndər' }).isDisabled());
  await small.getByRole('button', { name: 'İmtina' }).click(); await wait(p);
  show('archive after İmtina', (await dialogs(p)).map((d) => d.text[0]));
  await dlg(p, 'Gölü redaktə et').getByRole('button', { name: 'Sil / Arxiv' }).click(); await wait(p);
  await dlg(p, 'Gölü sil: Göl №2').getByRole('button', { name: 'Sil' }).click(); await wait(p, 900);
  await small.getByRole('textbox').fill('  sınaq  '); await wait(p, 150);
  await small.getByRole('button', { name: 'Arxivə göndər' }).click(); await wait(p, 900);
  show('after archive dialogs', (await dialogs(p)).length);
  show('archive toasts', await toasts(p));
  show('archive section closed', (await lines(p)).filter((t) => /Arxiv göllər|arxiv:|Geri qaytar/.test(t)));
  await p.getByRole('button', { name: /Arxiv göllər/ }).click(); await wait(p);
  show('archive section open', (await lines(p)).filter((t) => /Arxiv göllər|arxiv:|Geri qaytar/.test(t)));
  await p.getByRole('button', { name: 'Geri qaytar' }).click(); await wait(p);
  show('restore dialog', await dialogs(p));
  await p.getByRole('dialog').getByRole('button', { name: 'Geri qaytar' }).click(); await wait(p, 900);
  show('restore toasts', await toasts(p));
  show('goller after restore', (await lines(p)).filter((t) => /^Göl №|Arxiv göllər/.test(t)));
  // A new lake: defaults, name rules, dimensions, then its delete (no records).
  await p.getByRole('button', { name: 'Yeni göl' }).click(); await wait(p);
  const nw = dlg(p, 'Yeni göl');
  show('new dialog', await dialogs(p));
  show('new values', await nw.locator('input').evaluateAll((els) => els.map((e) => [e.placeholder, e.value])));
  show('new chips', await chips(nw));
  const name = nw.getByRole('textbox', { name: /^Ad/ });
  await name.fill('A'); await wait(p, 150);
  show('name «A» save', await nw.getByRole('button', { name: 'Yadda saxla' }).evaluate((b) => [b.dataset.ready, getComputedStyle(b).backgroundColor, getComputedStyle(b).cursor]));
  show('name «A» texts', (await dialogs(p))[0]?.text.filter((t) => /istəyə bağlı|artıq var/.test(t)));
  await name.fill('göl №1'); await wait(p, 150);
  show('name dup texts', (await dialogs(p))[0]?.text.filter((t) => /istəyə bağlı|artıq var/.test(t)));
  await name.fill('  Ölçülü  '); await wait(p, 150);
  show('name ok texts', (await dialogs(p))[0]?.text.filter((t) => /istəyə bağlı|artıq var/.test(t)));
  await nw.getByRole('button', { name: 'Ölçülərdən hesabla' }).click(); await wait(p);
  await nw.getByRole('textbox', { name: 'en, m' }).fill('10'); await nw.getByRole('textbox', { name: 'uzunluq, m' }).fill('20'); await nw.getByRole('textbox', { name: 'dərinlik, m' }).fill('2,5'); await wait(p, 150);
  show('dims texts', (await dialogs(p))[0]?.text.filter((t) => /m³|uzunluq ×|istəyə bağlı/.test(t)));
  await nw.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(p, 900);
  show('new toasts', await toasts(p));
  show('new card', (await card(p, 'Ölçülü').innerText()).split('\n').map((t) => t.trim()).filter(Boolean));
  await card(p, 'Ölçülü').getByRole('button', { name: 'Redaktə' }).click(); await wait(p);
  await dlg(p, 'Gölü redaktə et').getByRole('button', { name: 'Sil / Arxiv' }).click(); await wait(p);
  show('fresh delete dialog', await dialogs(p));
  await dlg(p, 'Gölü sil: Ölçülü').getByRole('button', { name: 'Sil' }).click(); await wait(p, 900);
  show('fresh delete toasts', await toasts(p));
  show('after fresh delete', { dialogs: (await dialogs(p)).length, cards: (await lines(p)).filter((t) => /^Göl №|Ölçülü/.test(t)) });
  // Göl №1 is bound to two kvartals: the archive choice says so.
  await card(p, 'Göl №1').getByRole('button', { name: 'Redaktə' }).click(); await wait(p);
  await dlg(p, 'Gölü redaktə et').getByRole('button', { name: 'Sil / Arxiv' }).click(); await wait(p);
  await p.getByRole('dialog', { name: /^Gölü sil/ }).getByRole('button', { name: 'Sil' }).click(); await wait(p, 900);
  show('bound lake archive', (await dialogs(p)).map((d) => d.text.slice(0, 3)));
  await p.context().close();

  for (const email of ['operator@shoomla.az', 'menecer@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az']) {
    const q = await as(email);
    show(`${email} buttons`, await q.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim()).filter((t) => /Yeni göl|Redaktə|Geri qaytar/.test(t))));
    show(`${email} banner`, (await lines(q)).filter((t) => /yalnız baxışdır/.test(t)));
    if (await q.getByRole('button', { name: 'Redaktə' }).count()) {
      await q.getByRole('button', { name: 'Redaktə' }).first().click(); await wait(q);
      show(`${email} edit buttons`, await q.getByRole('dialog').getByRole('button').evaluateAll((bs) => bs.map((b) => b.innerText.trim()).filter((t) => /Sil|İmtina|Yadda/.test(t))));
    }
    await q.context().close();
  }
  const all = await as('sahib@shoomla.az', 'Bütün bağlar');
  show('all farms', (await lines(all)).slice(0, 40));
  show('all farms buttons', await all.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim()).filter((t) => /Yeni göl|Redaktə|Geri qaytar/.test(t))));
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
