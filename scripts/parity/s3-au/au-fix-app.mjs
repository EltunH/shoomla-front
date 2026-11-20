// Slice AU-fix own live run (docs/inventory/drafts/au-pregate-readers.md AU-R1 / AU-R2, docs/inventory/drafts/
// bw8b-registry-catalogues.md BW8b1 unit text) on the app (MSW mock, the running `npx vite` at http://localhost:5173).
//   P  party pickers of the four `useQuickParty` forms (Gəlir, Məsrəf, Sərmayə, Saxlama lotu «Alış»): the full form
//      with a switched-off party's name (not on the lot form: it has no full form), the inline quick add with a
//      switched-off name, with another type's name and with a new name; Reyestr › Müştərilər «Yeni müştəri» with the
//      switched-off customer's name. «Yara Azerbaijan» (supplier) is switched off first in Reyestr › Təchizatçılar;
//      «Fermer Kooperativi» is the seed's switched-off customer (fixtures pty-c-05).
//   U  the task-type and material forms: unit options (text = value?), the default, a create with a system unit (the
//      POST body's `unit` and the list cell), the edit of «Əlcək» (stored «ədəd») and «Topaz 100 EC» (stored «L»).
// The page signs in in az, then switches the language with the top bar toggle when `lang` = en (no reload). A «RELOAD»
// line voids the run (rcx-lib); write the output outside the repo while running, copy it into out/ afterwards.
// Usage: node scripts/parity/s3-au/au-fix-app.mjs [width=1280] [lang=az] > <outside>/au-fix-app-<width>-<lang>.txt
import { chromium, start, show, wait, toasts, clearToasts, toggleRow } from '../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const lang = process.argv[3] ?? 'az';
const phone = width < 768;
const L = {
  az: {
    menu: 'Menyunu aç', add: 'Əlavə et', edit: 'Redaktə et', cardEdit: 'Redaktə',
    tabs: { income: 'Gəlir', opex: 'Məsrəf', capex: 'Sərmayə', lot: 'Saxlama lotları' },
    actions: { income: 'Yeni gəlir', opex: 'Yeni məsrəf', capex: 'Sərmayə əlavə et', lot: 'Yeni lot' },
    ph: { income: 'müştəri axtar və ya yeni ad yaz…', supplier: 'təchizatçı axtar və ya yeni ad yaz…', lot: 'təchizatçı axtar…' },
    full: { income: /Yeni müştəri əlavə et… \(tam forma\)/, supplier: /Yeni təchizatçı əlavə et… \(tam forma\)/ },
    quick: { income: /yeni müştəri kimi əlavə et/, supplier: /yeni təchizatçı kimi əlavə et/ },
    purchase: 'Alış (ticarət malı)', newCustomer: 'Yeni müştəri', name: /^Ad/,
    newTask: 'Yeni əməliyyat', newMaterial: 'Yeni material', unit: /^Vahid/,
    piece: 'əd', kilo: 'kq',
  },
  en: {
    menu: 'Open menu', add: 'Add', edit: 'Edit', cardEdit: 'Edit',
    tabs: { income: 'Income', opex: 'Expense', capex: 'Capex', lot: 'Storage lots' },
    actions: { income: 'New income', opex: 'New expense', capex: 'Add capex', lot: 'New lot' },
    ph: { income: 'search a customer or type a new name…', supplier: 'search supplier or type a new name…', lot: 'search supplier…' },
    full: { income: /Add a new customer… \(full form\)/, supplier: /Add a new supplier… \(full form\)/ },
    quick: { income: /add as a new customer/, supplier: /add as a new supplier/ },
    purchase: 'Purchase (trade goods)', newCustomer: 'New customer', name: /^Name/,
    newTask: 'New operation', newMaterial: 'New material', unit: /^Unit/,
    piece: 'pcs', kilo: 'kg',
  },
}[lang];

const browser = await chromium.launch();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const top = (p) => p.locator('[role=dialog]').last();
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((d) => d.getAttribute('aria-label') || d.querySelector('h2')?.innerText || d.innerText.slice(0, 30)));
const closeAll = async (p) => { for (let i = 0; i < 4 && (await dialogs(p)).length; i += 1) { await p.keyboard.press('Escape'); await wait(p, 300); } };
const overflow = (p) => p.evaluate(() => ({ docW: document.documentElement.scrollWidth, innerW: innerWidth }));

function watch(p, tag) {
  const log = { console: [], http: [] };
  p.on('console', (m) => { if (m.type() === 'error') log.console.push(m.text().slice(0, 160)); });
  p.on('pageerror', (e) => log.console.push(`pageerror ${String(e).slice(0, 160)}`));
  p.on('response', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/v1/') && r.status() >= 400) log.http.push(`${r.request().method()} ${u.pathname} ${r.status()}`);
  });
  return () => show(`${tag} watch`, log);
}

/** Sidebar link by href (phone: the menu first), language-independent. */
async function nav(p, href) {
  if (phone) { await p.getByRole('button', { name: L.menu }).click(); await wait(p, 400); }
  await p.locator(`nav a[href="${href}"]:visible`).first().click();
  await wait(p, 900);
}
/** Reyestr › tab (phone: the section select), with the menu label of the run's language. */
async function registryTab(p, segment) {
  if (!p.url().includes('/registry')) await nav(p, '/registry');
  if (phone) await p.locator('#registry-section').selectOption(segment);
  else await p.locator(`nav a[href="/registry/${segment}"]`).click();
  await wait(p, 800);
}
/** A catalogue row's edit form: the card's button on the phone (when the tab has cards), else the row pencil. */
async function openRowEdit(p, name) {
  const card = p.locator('main ul[aria-label] > li').filter({ hasText: name }).first();
  if (phone && (await card.count())) await card.getByRole('button', { name: L.cardEdit, exact: true }).click();
  else await p.locator('main table tbody tr').filter({ hasText: name }).first().locator(`button[title="${L.edit}"]`).click();
  await wait(p, 900);
}
async function financeTab(p, key) {
  if (!p.url().includes('/finance')) await nav(p, '/finance');
  const strip = p.locator('nav[aria-label]').filter({ has: p.locator('button[aria-pressed]') }).first();
  const btn = strip.getByRole('button', { name: L.tabs[key], exact: true });
  if (!(await btn.count())) { await strip.locator('button[aria-expanded]').first().click(); await wait(p, 400); }
  await btn.click(); await wait(p, 1000);
}
const toEnglish = async (p) => {
  if (lang !== 'en') return;
  await p.getByRole('button', { name: 'Dili dəyiş' }).click();
  await wait(p, 1200);
};
/** Clicks, waits for the answer, returns the toast stack, the open dialogs and the picker text. */
async function answer(p, click, box) {
  await clearToasts(p);
  await click();
  await wait(p, 1200);
  return { toasts: (await toasts(p)).filter((x) => x.length > 2), dialogs: await dialogs(p), picked: box ? await box.inputValue() : undefined };
}

const FORMS = [
  // key, placeholder, full form row, quick row, switched-off name, other type's name
  ['income', L.ph.income, L.full.income, L.quick.income, 'Fermer Kooperativi', 'AgroKimya MMC'],
  ['opex', L.ph.supplier, L.full.supplier, L.quick.supplier, 'Yara Azerbaijan', 'Aaf Meyvə MMC'],
  ['capex', L.ph.supplier, L.full.supplier, L.quick.supplier, 'Yara Azerbaijan', 'Aaf Meyvə MMC'],
  ['lot', L.ph.lot, null, L.quick.supplier, 'Yara Azerbaijan', 'Aaf Meyvə MMC'],
];

try {
  // P: parties
  {
    const p = await start(browser, '/registry/suppliers', width);
    const done = watch(p, 'P');
    // Set-up only: the party switch is in the table row, so the switch-off runs at 1280 on the phone run too.
    await step('P switch off Yara Azerbaijan', async () => {
      if (phone) await p.setViewportSize({ width: 1280, height: 900 });
      show('P switch off Yara Azerbaijan', await toggleRow(p, 1280, 'Yara Azerbaijan'));
      if (phone) { await p.setViewportSize({ width, height: 900 }); await wait(p, 600); }
    });
    await toEnglish(p);
    for (const [key, ph, full, quick, off, other] of FORMS) {
      await step(`P ${key}`, async () => {
        await closeAll(p);
        await financeTab(p, key);
        await p.locator('main').getByRole('button', { name: L.actions[key], exact: true }).first().click();
        await wait(p, 900);
        if (key === 'lot') { await top(p).getByRole('button', { name: L.purchase }).click(); await wait(p, 600); }
        const box = p.getByPlaceholder(ph).first();
        if (full) {
          await box.click(); await box.fill(''); await wait(p, 300);
          await p.getByText(full).first().click(); await wait(p, 600);
          const form = top(p);
          await form.getByLabel(L.name).first().fill(off.toLowerCase());
          show(`P ${key} full form «${off.toLowerCase()}» (switched off)`, await answer(p, () => form.getByRole('button', { name: L.add, exact: true }).click(), box));
          await p.keyboard.press('Escape'); await wait(p, 400);
        }
        for (const [what, name] of [['switched off', off], ['other type', other], ['new name', `AU-fix ${key} ${lang} ${width}`]]) {
          await box.click(); await box.fill(name); await wait(p, 500);
          const row = p.getByText(quick).first();
          if (!(await row.count())) { show(`P ${key} quick «${name}» (${what})`, 'no quick row'); continue; }
          show(`P ${key} quick «${name}» (${what})`, await answer(p, () => row.click(), box));
        }
        show(`P ${key} overflow`, await overflow(p));
        await closeAll(p);
      });
    }
    await step('P Reyestr customers', async () => {
      await registryTab(p, 'customers');
      await p.locator('main').getByRole('button', { name: L.newCustomer, exact: true }).first().click();
      await wait(p, 700);
      const form = top(p);
      await form.getByLabel(L.name).first().fill('FERMER KOOPERATIVI');
      show('P Reyestr «FERMER KOOPERATIVI»', await answer(p, () => form.getByRole('button', { name: L.add, exact: true }).click()));
      await closeAll(p);
    });
    done();
    await p.context().close();
  }

  // U: units in the task-type and material forms
  {
    const p = await start(browser, '/registry/tasks', width);
    const done = watch(p, 'U');
    const bodies = [];
    p.on('request', (r) => {
      const path = new URL(r.url()).pathname;
      if (r.method() === 'POST' && (path.endsWith('/v1/task-types') || path.endsWith('/v1/materials/catalog'))) bodies.push({ path, unit: r.postDataJSON()?.unit });
    });
    await toEnglish(p);
    const unitSelect = () => top(p).getByLabel(L.unit).first();
    const options = () => unitSelect().evaluate((s) => ({ value: s.value, selected: s.selectedOptions[0]?.text, options: [...s.options].map((o) => (o.text === o.value ? o.text : `${o.text}=${o.value}`)) }));
    for (const [tab, button, name, pick] of [
      ['tasks', L.newTask, `AU-fix task ${lang} ${width}`, L.piece],
      ['materials', L.newMaterial, `AU-fix mat ${lang} ${width}`, L.kilo],
    ]) {
      await step(`U ${tab} create`, async () => {
        await registryTab(p, tab);
        await p.locator('main').getByRole('button', { name: button, exact: true }).first().click();
        await wait(p, 900);
        show(`U ${tab} new form unit picker`, await options());
        await top(p).getByLabel(L.name).first().fill(name);
        await unitSelect().selectOption({ label: pick });
        await clearToasts(p);
        await top(p).getByRole('button', { name: L.add, exact: true }).click();
        await wait(p, 1200);
        const line = await p.locator('main').getByText(name, { exact: true }).first().evaluate((e) => (e.closest('tr') ?? e.closest('li'))?.innerText.replace(/\s+/g, ' ').trim()).catch(() => '(row not found)');
        show(`U ${tab} created «${name}» with «${pick}»`, { posted: bodies.at(-1), toasts: await toasts(p), row: line, dialogs: await dialogs(p) });
      });
    }
    for (const [tab, name] of [['materials', 'Əlcək'], ['materials', 'Topaz 100 EC'], ['tasks', 'Kölgələmə toru']]) {
      await step(`U ${tab} edit ${name}`, async () => {
        await registryTab(p, tab);
        await openRowEdit(p, name);
        show(`U ${tab} edit «${name}» unit picker`, await options());
        show(`U ${tab} edit «${name}» overflow`, await overflow(p));
        await closeAll(p);
      });
    }
    done();
    await p.context().close();
  }
} finally {
  await browser.close();
}
