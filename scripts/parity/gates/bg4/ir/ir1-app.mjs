// IR1 (irrigation Jurnal tab): the app side of the behaviour table (docs/inventory/drafts/irrigation-ir.md B-1 .. B-35),
// element by element against `ir1-proto-<width>.txt` / `irr-proto-<width>.txt`: head and tabs, the journal lines and rows,
// the filters, the log dialog's edge values, Escape / outside click, the cancel dialog, roles, «Bütün bağlar», overflow,
// every /v1 answer >= 400 and console errors. MSW mock data (the writes stay in the page).
// Usage: node scripts/parity/s4-irr/ir1-app.mjs [width] > scripts/parity/s4-irr/out/ir1-app-<width>.txt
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
  await page.getByRole('tab', { name: 'Jurnal' }).waitFor({ timeout: 10000 });
  return page;
}
const lines = (p) => p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean));
const overflow = (p) => p.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }));
const dialog = (p) => p.getByRole('dialog');
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((d) => ({ w: Math.round(d.getBoundingClientRect().width), text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean) })));
const errOf = async (p) => (await dialogs(p))[0]?.text.filter((t) => /seçin\.|yazılmalıdır|yazılmır|yazın\.|ola bilməz|artıq yazılıb/.test(t)) ?? null;
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], [role=status]')].map((t) => t.innerText.trim()).filter(Boolean));

try {
  // ---------- Sahib, Quba ----------
  const p = await as('sahib@shoomla.az');
  show('head+qrafik', (await lines(p)).slice(0, 12));
  show('tab styles', await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].map((b) => [b.innerText.trim(), getComputedStyle(b).fontWeight, getComputedStyle(b).borderBottom, Math.round(b.getBoundingClientRect().height)])));
  await p.getByRole('tab', { name: 'Jurnal' }).click(); await wait(p, 900);
  show('jurnal', (await lines(p)).slice(0, 50));
  show('overflow jurnal', await overflow(p));
  // Log dialog.
  await p.getByRole('button', { name: 'Suvarma yaz' }).click(); await wait(p);
  show('log dialog free', await dialogs(p));
  const d = dialog(p);
  show('save ready empty', await d.getByRole('button', { name: 'Yadda saxla' }).getAttribute('data-ready'));
  await d.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(p, 250);
  show('log err empty', await errOf(p));
  await d.getByRole('combobox', { name: /Kvartal/ }).selectOption({ index: 1 }); await wait(p, 300);
  show('lake options', await d.getByRole('combobox', { name: /Göl/ }).locator('option').allInnerTexts());
  show('resp options', await d.getByRole('combobox', { name: /Məsul/ }).locator('option').allInnerTexts());
  for (const hours of ['', '0', 'abc', '25']) {
    await d.getByRole('textbox', { name: /Neçə saat/ }).fill(hours); await wait(p, 150);
    await d.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(p, 300);
    show(`hours «${hours}»`, { err: await errOf(p), ready: await d.getByRole('button', { name: 'Yadda saxla' }).getAttribute('data-ready'), open: (await dialogs(p)).length });
  }
  await d.getByRole('textbox', { name: /Neçə saat/ }).fill('2'); await d.getByLabel(/Tarix/).fill(''); await wait(p, 150);
  show('date cleared', await errOf(p));
  const tomorrow = new Date(Date.now() + 864e5); const pad = (n) => String(n).padStart(2, '0');
  await d.getByLabel(/Tarix/).fill(`${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}`); await wait(p, 150);
  show('date future', await errOf(p));
  await d.getByLabel(/Tarix/).fill('2026-11-20');
  await d.getByRole('combobox', { name: /Kvartal/ }).selectOption('f1k3'); await wait(p, 600);
  show('same-day warning', await errOf(p));
  await d.getByRole('combobox', { name: /Göl/ }).selectOption({ index: 1 }); await wait(p, 150);
  show('lake before kv change', await d.getByRole('combobox', { name: /Göl/ }).evaluate((s) => s.options[s.selectedIndex].text));
  await d.getByRole('combobox', { name: /Kvartal/ }).selectOption('f1k1'); await wait(p, 250);
  show('lake after kv change', await d.getByRole('combobox', { name: /Göl/ }).evaluate((s) => s.options[s.selectedIndex].text));
  await p.keyboard.press('Escape'); await wait(p);
  show('log dialog after Escape', (await dialogs(p)).length);
  await p.mouse.click(5, 5); await wait(p);
  show('log dialog after outside click', (await dialogs(p)).length);
  // Save 2,5 h today on f1k1.
  const today = new Date(); await d.getByLabel(/Tarix/).fill(`${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`);
  await d.getByRole('textbox', { name: /Neçə saat/ }).fill('2,5'); await wait(p, 200);
  await d.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(p, 900);
  show('log saved toasts', await toasts(p));
  show('dialogs after save', (await dialogs(p)).length);
  show('jurnal after save', (await lines(p)).slice(5, 20));
  // Cancel dialog.
  await p.locator('main').getByRole('button', { name: 'Ləğv' }).first().click(); await wait(p);
  show('cancel dialog', await dialogs(p));
  await p.keyboard.press('Escape'); await wait(p);
  show('cancel after Escape', (await dialogs(p)).length);
  await p.mouse.click(5, 5); await wait(p);
  show('cancel after outside click', (await dialogs(p)).length);
  await dialog(p).getByPlaceholder(/məs. səhv/).fill('ab'); await wait(p, 150);
  show('cancel ab disabled', await dialog(p).getByRole('button', { name: 'Ləğv et' }).isDisabled());
  await dialog(p).getByPlaceholder(/məs. səhv/).fill('  səhv yazılıb  ');
  await dialog(p).getByRole('button', { name: 'Ləğv et' }).click(); await wait(p, 900);
  show('cancel toasts', await toasts(p));
  show('jurnal after cancel', (await lines(p)).slice(5, 20));
  // Filters.
  show('product options', await p.getByRole('combobox', { name: 'Bağ' }).locator('option').allInnerTexts());
  await p.getByRole('combobox', { name: 'Bağ' }).selectOption({ index: 1 }); await wait(p, 800);
  show('jurnal product filter', (await lines(p)).slice(5, 22));
  await p.getByRole('button', { name: 'Təmizlə' }).click(); await wait(p, 800);
  show('jurnal after Təmizlə', (await lines(p)).slice(5, 12));
  await p.getByPlaceholder(/^Axtar: /).fill('zzzz'); await wait(p, 1000);
  show('jurnal no match', (await lines(p)).filter((t) => /Süzgəc/.test(t)));
  await p.getByRole('button', { name: 'Təmizlə' }).click(); await wait(p, 600);
  await p.getByTitle('Başlanğıc tarix').fill('2026-11-01'); await wait(p, 800);
  show('jurnal from 01.11', (await lines(p)).slice(5, 18));
  await p.getByRole('button', { name: 'Təmizlə' }).click(); await wait(p, 400);
  show('overflow jurnal end', await overflow(p));
  await p.context().close();

  // ---------- Roles ----------
  for (const email of ['operator@shoomla.az', 'menecer@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az']) {
    const q = await as(email);
    await q.getByRole('tab', { name: 'Jurnal' }).click(); await wait(q, 900);
    show(`${email} jurnal buttons`, await q.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim()).filter((t) => /Suvarma yaz|^Ləğv$/.test(t))));
    show(`${email} banner`, (await lines(q)).filter((t) => /yalnız baxışdır/.test(t)));
    await q.context().close();
  }
  const m = await openApp(browser, '/irrigation', width, 900, 'muhasib@shoomla.az');
  watch(m, 'muhasib');
  await m.goto('http://localhost:5173/irrigation'); await wait(m, 1200);
  show('muhasib /irrigation lands on', new URL(m.url()).pathname);
  await m.context().close();

  // ---------- «Bütün bağlar» and the empty farm ----------
  const all = await as('sahib@shoomla.az', 'Bütün bağlar');
  await all.getByRole('tab', { name: 'Jurnal' }).click(); await wait(all, 1000);
  show('all farms jurnal', (await lines(all)).slice(0, 30));
  show('all farms write buttons', await all.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim()).filter((t) => /Suvarma yaz|^Ləğv$/.test(t))));
  await all.context().close();
  const empty = await as('yeni@shoomla.az', null);
  await empty.getByRole('tab', { name: 'Jurnal' }).click(); await wait(empty, 900);
  show('empty farm jurnal', (await lines(empty)).slice(0, 14));
  await empty.context().close();
} finally {
  show('/v1 >= 400', failures);
  show('console errors', consoleErrors);
  await browser.close();
}
