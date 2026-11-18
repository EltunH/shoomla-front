// Group RC pre-gate reader check, item RC7. Parts (each one page, client navigation only):
// - `rename` (sahib@, Quba): a Məsrəf with the user category «QA-Sığorta» and a Sərmayə with a quick-added user category
//   «QA-Kapital» are saved through the drawers; Reyestr › Maliyyə kateqoriyaları renames both («… X»); then the Məsrəf
//   list (ExpenseTable) and its filter, the expense detail, the Sərmayə list, the Gəlir cards and the Maya «PUL HARA
//   GEDİB» are read for the old and the new names (the backend joins `categoryName` by id: P:8184-8195 rename alias).
// - `roles` (one login per email): head, primary button, a user row's switch / pencil / «Sil», the detail of
//   «QA-Sığorta» and of the base «Kommunal», a switch off and on (writers), a free delete of a new user row (deleters).
// - `allfarms` (sahib@): «Bütün bağlar» tab (view only) and the Məsrəf / Sərmayə drawers' category picker there.
// Usage: node scripts/parity/s3-rc/rcx-fincats.mjs [width=1280] [part=rename|roles|allfarms] > <outside the repo>
import { btnInModal, chromium, clearToasts, dlg, financeTab, openEdit, pickFarm, registryTab, rowByName, cardByName, show, start, toastAfter, toasts, toggleRow, wait } from './rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'rename';
const browser = await chromium.launch();
const textOf = async (loc) => (await loc.innerText()).split('\n').map((t) => t.trim()).filter(Boolean);

async function pickEmptyCombos(p, d) {
  const combos = d.getByRole('combobox');
  for (let i = 0; i < (await combos.count()); i += 1) {
    const c = combos.nth(i);
    if (!(await c.isVisible())) continue;
    if ((await c.evaluate((e) => e.tagName)) === 'SELECT') {
      if (!(await c.inputValue())) { const v = await c.evaluate((s) => [...s.options].find((o) => o.value && !o.disabled)?.value ?? ''); if (v) await c.selectOption(v); }
      continue;
    }
    if (await c.inputValue().catch(() => '')) continue;
    await c.click().catch(() => {}); await wait(p, 250);
    const opt = p.locator('[role="option"]:visible').first();
    if (await opt.count()) await opt.click();
    await wait(p, 250);
  }
}
/** Saves the open finance drawer: category by its search box, an amount, the rest the first option. */
async function saveDrawer(p, { placeholder, category, quickAdd = false, form }) {
  const d = dlg(p);
  const inp = d.getByPlaceholder(placeholder).first();
  await inp.click(); await inp.fill(category); await wait(p, 400);
  if (quickAdd) {
    await p.locator('[role="listbox"]').locator('xpath=..').getByRole('button').first().click(); await wait(p, 900);
    show(`  quick add «${category}»`, await toasts(p));
  } else { await p.getByRole('option', { name: category, exact: true }).click(); await wait(p, 300); }
  const amount = d.getByLabel(/^Məbləğ/).first();
  if (await amount.count()) await amount.fill('120');
  await pickEmptyCombos(p, d);
  await wait(p, 600);
  await p.locator(`button[form=${form}]`).click();
  await wait(p, 800);
  if (await p.getByRole('dialog').count()) {
    // A capex «veriləcək» asks a party: pick the first one and send again.
    const party = d.getByRole('combobox', { name: /Tərəf/ }).first();
    if (await party.count()) { await party.click(); await wait(p, 300); const opt = p.locator('[role="option"]:visible').first(); if (await opt.count()) await opt.click(); await wait(p, 400); await p.locator(`button[form=${form}]`).click(); }
  }
  const toast = await toastAfter(p);
  const open = await p.getByRole('dialog').count();
  const issues = open ? (await textOf(dlg(p))).filter((t) => /seçin|yazın|məcburi|olmalı|daxil edin/i.test(t)).slice(0, 6) : [];
  if (open) show('  invalid', await dlg(p).locator('[aria-invalid="true"]').evaluateAll((es) => es.map((e) => `${e.getAttribute('aria-label') ?? e.id}|${e.placeholder ?? ''}`)));
  await clearToasts(p);
  return { toast, open, issues };
}

try {
  if (part === 'rename') {
    const p = await start(browser, '/finance?tab=opex', width);
    await p.getByRole('button', { name: 'Yeni məsrəf', exact: true }).first().click(); await wait(p, 900);
    show('S1 Məsrəf with «QA-Sığorta»', await saveDrawer(p, { placeholder: 'kateqoriya axtar…', category: 'QA-Sığorta', form: 'finance-expense' }));
    if (await p.getByRole('dialog').count()) { await p.keyboard.press('Escape'); await wait(p, 400); }
    await financeTab(p, width, 'Sərmayə');
    await p.getByRole('button', { name: 'Sərmayə əlavə et', exact: true }).first().click(); await wait(p, 900);
    const capexForm = await p.locator('button[form]').filter({ hasText: /Yadda saxla|Əlavə et|Sərmayəni/ }).last().getAttribute('form');
    show('S2 Sərmayə with quick-added «QA-Kapital»', await saveDrawer(p, { placeholder: 'kateqoriya axtar və seçin…', category: 'QA-Kapital', quickAdd: true, form: capexForm }));
    if (await p.getByRole('dialog').count()) { await p.keyboard.press('Escape'); await wait(p, 400); }
    // A «Xidmət / Digər gəlir» with the user income category «dwawd».
    await financeTab(p, width, 'Gəlir');
    await p.getByRole('button', { name: 'Yeni gəlir', exact: true }).first().click(); await wait(p, 900);
    await dlg(p).getByRole('button', { name: 'Xidmət / Digər gəlir' }).click(); await wait(p, 500);
    await dlg(p).locator('select').filter({ has: p.locator('option', { hasText: 'dwawd' }) }).first().selectOption({ label: 'dwawd' });
    const incomeAmount = dlg(p).getByLabel(/Məbləğ/).first();
    if (await incomeAmount.count()) await incomeAmount.fill('80');
    await pickEmptyCombos(p, dlg(p));
    await p.locator('[role="dialog"] button[form], button[form]').last().click();
    show('S3 Gəlir with «dwawd»', { toast: await toastAfter(p), open: await p.getByRole('dialog').count(), invalid: (await p.getByRole('dialog').count()) ? await dlg(p).locator('[aria-invalid="true"]').evaluateAll((es) => es.map((e) => e.getAttribute('aria-label') ?? e.id)) : [] });
    await clearToasts(p);
    if (await p.getByRole('dialog').count()) { await p.keyboard.press('Escape'); await wait(p, 400); }
    // Rename all three in the registry.
    await registryTab(p, width, 'categories');
    for (const [from, to] of [['QA-Sığorta', 'QA-Sığorta X'], ['QA-Kapital', 'QA-Kapital X'], ['dwawd', 'dwawd X']]) {
      await openEdit(p, width, from).catch(async () => { show(`  no row «${from}»`, (await textOf(p.locator('main'))).filter((t) => /QA-|dwawd/.test(t))); });
      if (!(await p.getByRole('dialog').count())) continue;
      await dlg(p).getByLabel(/^Ad/).fill(to);
      await btnInModal(p, 'Yadda saxla').click();
      show(`R0 rename «${from}» → «${to}»`, await toastAfter(p)); await clearToasts(p);
    }
    const RX = /QA-Sığorta|QA-Kapital|dwawd/;
    await financeTab(p, width, 'Məsrəf');
    show('R1 Məsrəf rows', (await textOf(p.locator('main'))).filter((t) => RX.test(t)).slice(0, 6));
    const filterOpts = await p.locator('main select').evaluateAll((ss) => ss.flatMap((s) => [...s.options].map((o) => o.text)).filter((t) => /QA-|dwawd/.test(t)));
    show('R1 Məsrəf filter options', filterOpts);
    const exp = p.locator('main tbody tr, main ul > li').filter({ hasText: /QA-Sığorta/ }).first();
    if (await exp.count()) { await exp.click(); await wait(p, 900); if (await p.getByRole('dialog').count()) { show('R2 expense detail', (await textOf(dlg(p))).filter((t) => RX.test(t)).slice(0, 4)); await p.keyboard.press('Escape'); await wait(p, 400); } }
    await financeTab(p, width, 'Sərmayə');
    show('R3 Sərmayə rows', (await textOf(p.locator('main'))).filter((t) => RX.test(t)).slice(0, 6));
    await financeTab(p, width, 'Gəlir');
    show('R4 Gəlir cards', (await textOf(p.locator('main'))).filter((t) => RX.test(t)).slice(0, 6));
    for (const label of ['Maya dəyəri', 'Maya']) {
      const tab = p.locator('nav[aria-label] button', { hasText: new RegExp(`^${label}$`) });
      if (await tab.count()) { await financeTab(p, width, label); break; }
      const more = p.locator('nav[aria-label] button[aria-expanded="false"]'); if (await more.count()) { await more.first().click(); await wait(p, 300); }
      if (await p.locator('nav[aria-label] button', { hasText: new RegExp(`^${label}$`) }).count()) { await p.locator('nav[aria-label] button', { hasText: new RegExp(`^${label}$`) }).first().click(); await wait(p, 1000); break; }
    }
    show('R5 Maya page lines', (await textOf(p.locator('main'))).filter((t) => RX.test(t) || /PUL HARA/i.test(t)).slice(0, 8));
    show('alive', await p.evaluate(() => window.__alive === 1));
  }

  if (part === 'roles') {
    for (const email of ['sahib@shoomla.az', 'muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az']) {
      const p = await start(browser, '/registry/categories', width, email);
      const main = p.locator('main');
      const sel = (name) => (width < 768 ? cardByName(p, name) : rowByName(p, name));
      const user = sel('QA-Sığorta');
      show(`${email} head`, { h1: await main.locator('h1').innerText().catch(() => null), primary: await main.getByRole('button', { name: 'Yeni kateqoriya' }).count(), url: p.url().replace(/^.*5173/, '') });
      show(`${email} user row controls`, (await user.count()) ? await user.locator('button, [role="switch"]').evaluateAll((bs) => bs.map((b) => `${b.getAttribute('role') ?? 'button'}:${b.getAttribute('aria-label') ?? b.title ?? b.innerText}|disabled=${b.disabled}`)) : '(no row)');
      for (const name of ['QA-Sığorta', 'Kommunal']) {
        const row = sel(name);
        if (!(await row.count())) continue;
        await (width < 768 ? row.locator('button').first() : row.locator('td').first()).click(); await wait(p, 900);
        if (await p.getByRole('dialog').count()) { show(`${email} detail «${name}»`, (await textOf(dlg(p))).slice(0, 14)); await p.keyboard.press('Escape'); await wait(p, 400); }
      }
      const sw = user.getByRole('switch');
      if ((await sw.count()) && !(await sw.isDisabled())) {
        show(`${email} switch off`, await toggleRow(p, width, 'QA-Sığorta'));
        await sw.click(); await wait(p, 600); show(`${email} switch on`, { title: await sw.getAttribute('title'), toast: await toasts(p) }); await clearToasts(p);
      }
      if (await main.getByRole('button', { name: 'Yeni kateqoriya' }).count()) {
        await main.getByRole('button', { name: 'Yeni kateqoriya' }).first().click(); await wait(p, 400);
        await dlg(p).getByLabel(/^Ad/).fill('QA-Silinən');
        await btnInModal(p, 'Əlavə et').click();
        show(`${email} add «QA-Silinən»`, await toastAfter(p)); await clearToasts(p);
        await openEdit(p, width, 'QA-Silinən');
        const del = btnInModal(p, 'Sil');
        show(`${email} edit «Sil»`, await del.count());
        if (await del.count()) {
          await del.click(); await wait(p, 700);
          show(`${email} delete dialog`, (await textOf(dlg(p))).slice(0, 5));
          await btnInModal(p, 'Sil').click();
          show(`${email} delete`, { toast: await toastAfter(p), row: await sel('QA-Silinən').count() }); await clearToasts(p);
        } else { await p.keyboard.press('Escape'); await wait(p, 300); }
      }
      await p.context().close();
    }
  }

  if (part === 'allfarms') {
    const p = await start(browser, '/registry/categories', width);
    await pickFarm(p, 'Bütün bağlar');
    show('B tab', { primary: await p.locator('main').getByRole('button', { name: 'Yeni kateqoriya' }).count(), switches: await p.locator('main [role="switch"]').count(), pencils: await p.locator('main button[title^="Redaktə"], main button[aria-label^="Redaktə"]').count(), lines: (await textOf(p.locator('main'))).slice(0, 8) });
    for (const [tab, btn, ph] of [['Məsrəf', 'Yeni məsrəf', 'kateqoriya axtar…'], ['Sərmayə', 'Sərmayə əlavə et', 'kateqoriya axtar və seçin…']]) {
      await financeTab(p, width, tab);
      const open = p.getByRole('button', { name: btn, exact: true }).first();
      show(`B ${tab} button`, { count: await open.count(), disabled: (await open.count()) ? await open.isDisabled() : null });
      if (!(await open.count()) || (await open.isDisabled())) continue;
      await open.click(); await wait(p, 900);
      const inp = dlg(p).getByPlaceholder(ph).first();
      if (await inp.count()) {
        await inp.click(); await inp.fill('QA-Bütün'); await wait(p, 400);
        const add = p.locator('[role="listbox"]').locator('xpath=..').getByRole('button').first();
        show(`B ${tab} picker add row`, (await add.count()) ? `${await add.innerText()}|disabled=${await add.isDisabled()}|title=${await add.getAttribute('title')}` : null);
        show(`B ${tab} drawer farm field`, (await textOf(dlg(p))).filter((t) => /Bağ|bağ/.test(t)).slice(0, 4));
        if (tab === 'Məsrəf') {
          // Q266 a: the quick add writes to the drawer's «Bağ» orchard.
          const farmSel = dlg(p).locator('select').filter({ has: p.locator('option', { hasText: 'Şamaxı Bağı' }) }).first();
          show('B Məsrəf farm select before', await farmSel.evaluate((s) => s.selectedOptions[0]?.text).catch(() => null));
          await farmSel.selectOption({ label: 'Şamaxı Bağı' }); await wait(p, 600);
          await inp.click(); await inp.fill('QA-Bütün'); await wait(p, 400);
          await p.locator('[role="listbox"]').locator('xpath=..').getByRole('button').first().click(); await wait(p, 900);
          show('B Məsrəf quick add on Şamaxı', { toast: await toasts(p), value: await inp.inputValue() });
          await clearToasts(p);
        }
      } else show(`B ${tab} picker`, '(no search box)');
      await p.keyboard.press('Escape'); await wait(p, 500);
      if (await p.getByRole('dialog').count()) { await p.keyboard.press('Escape'); await wait(p, 400); }
      if (await p.getByRole('dialog').count()) { const leave = dlg(p).getByRole('button', { name: /Çıx|Bəli|Bağla/ }).first(); if (await leave.count()) await leave.click(); await wait(p, 400); }
    }
    for (const farm of ['Şamaxı Bağı', 'Quba Bağı']) {
      await registryTab(p, width, 'categories');
      await pickFarm(p, farm);
      show(`B registry ${farm} has «QA-Bütün»`, (await textOf(p.locator('main'))).some((t) => /QA-Bütün/.test(t)));
    }
  }
} finally {
  await browser.close();
}
