// Group RC slice RC6 («Materiallar», registry tab `materials`), app side (MSW mock, `npx vite` on 5173). Counterpart of
// rc6-proto.mjs: the same parts and tags where the app has the state, the same measures (view rows as cell kinds, modal
// geometry and fields, texts, toasts, the tara box style, the phone cards).
// Parts: table, add, numbers, edit, detail, delete, cascade, roles, allfarms, phone (390), readers (purchase drawer form).
// Each part logs in on a fresh context; inside a part only clicks, no goto (a reload resets the MSW data).
// Answer-dependent rows differ on purpose (inventory docs/inventory/drafts/registry-catalog-materials-rc6.md): the
// orchard's own mock list (no owner user rows: Topaz 100 EC, Bordo qarışığı, Karbamid, Alma tingi (M9), Əlcək, Mis
// kuporosu), numbers checked by the backend on their field (Q253 a), PHI 0 shown (Q254 a), a duplicate toasts in both
// spellings (Q255 a), app number format and state labels (Q256 a), the clearing confirm (Q257 a), this orchard's stock
// (Q258 a), «Bütün bağlar» view only (Q259 a), the purchase form wired (Q260 a), the switch-off confirm (owner rule).
// Usage: node scripts/parity/s3-rc/rc6-app.mjs [width=1280] [part=all]
//   (APP_URL overrides http://localhost:5173; outputs saved by the caller as out/rc6-app-{width}-{part}.txt)
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const phone = width < 768;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();

const st = (loc, props) =>
  loc.evaluate((e, props) => {
    const c = getComputedStyle(e);
    const b = e.getBoundingClientRect();
    return { box: `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`, ...Object.fromEntries(props.map((k) => [k, c[k]])) };
  }, props);
const view = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main');
    const table = main.querySelector('table');
    const kind = (td, i) => {
      if (td.querySelector('[role="switch"]')) return 'switch';
      const b = td.querySelector('button');
      if (b && i > 0) return b.innerText.trim() ? `btn[${b.innerText.trim()}]` : 'pencil';
      return td.innerText.trim();
    };
    const rows = table ? [...table.querySelectorAll('tbody tr')] : [];
    return {
      head: [main.querySelector('h1')?.innerText, main.querySelector('h1')?.nextElementSibling?.innerText],
      th: table ? [...table.querySelectorAll('th')].map((t) => t.innerText.trim()) : [],
      rowCount: rows.length,
      rows: rows.map((tr) => `${getComputedStyle(tr).opacity !== '1' ? `[op ${getComputedStyle(tr).opacity}] ` : ''}${[...tr.querySelectorAll('td')].map(kind).join(' ¦ ')}`),
      cards: [...main.querySelectorAll('ul[aria-label] > li')].map((li) => li.innerText.split('\n').map((t) => t.trim()).filter(Boolean).join(' | ')),
      hScroll: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
const modal = (p) =>
  p.evaluate(() => {
    const card = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter((e) => e.getClientRects().length).at(-1);
    if (!card) return null;
    const b = card.getBoundingClientRect();
    return {
      box: `${Math.round(b.width)}x${Math.round(b.height)}`,
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      fields: [...card.querySelectorAll('input, select')].map((i) => (i.tagName === 'SELECT' ? `select=${i.selectedOptions[0]?.text}[${[...i.options].map((o) => o.text).join('/')}]` : `${i.type}|${i.inputMode}=${i.value}|${i.placeholder}`)),
      buttons: [...card.querySelectorAll('button')].filter((x) => x.innerText.trim()).map((x) => `${x.innerText.trim()}|${getComputedStyle(x).backgroundColor}|disabled=${x.disabled}`),
      error: [...card.querySelectorAll('[id$="-error"]')].map((e) => e.innerText),
    };
  });
const toasts = (p) => p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
const clearToasts = (p) => p.evaluate(() => document.querySelectorAll('[data-toaster] > *').forEach((t) => t.click())).then(() => wait(p, 400));
const dlg = (p) => p.locator('[role="dialog"], [role="alertdialog"]').last();
const btnInModal = (p, text) => dlg(p).getByRole('button', { name: text, exact: true });
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rowByName = (p, name) => p.locator('main table tbody tr').filter({ has: p.locator('td:first-child', { hasText: new RegExp(`^${esc(name)}$`) }) }).first();
const cardByName = (p, name) => p.locator('main ul[aria-label] > li').filter({ hasText: new RegExp(`^${esc(name)}`) }).first();
const closeModal = async (p) => { for (let i = 0; i < 3 && (await modal(p)); i += 1) { const b = btnInModal(p, 'Ləğv et'); if (await b.count()) await b.click(); else await p.keyboard.press('Escape'); await wait(p); } };
const act = async (p, fn, ms = 700) => { await clearToasts(p); await fn(); await wait(p, ms); return toasts(p); };
const field = (p, label) => dlg(p).getByLabel(label).first();
const save = (p) => dlg(p).getByRole('button', { name: /^(Əlavə et|Yadda saxla)$/ });

async function pickFarm(p, name) {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 800);
}
async function openMaterials(email = 'sahib@shoomla.az', farm = null) {
  const p = await openApp(browser, '/registry/customers', width, 900, email);
  await wait(p, 600);
  if (farm) await pickFarm(p, farm);
  if (phone) await p.locator('#registry-section').selectOption('materials');
  else await p.locator('nav a[href="/registry/materials"]').click();
  await wait(p, 900);
  return p;
}
const openAdd = async (p) => { await p.locator('main').getByRole('button', { name: 'Yeni material', exact: true }).click(); await wait(p, 500); };
const openEdit = async (p, name) => { await rowByName(p, name).getByRole('button', { name: `Redaktə et: ${name}` }).click(); await wait(p, 500); };
const openDetail = async (p, name) => { await (phone ? cardByName(p, name) : rowByName(p, name).getByRole('button', { name, exact: true })).click(); await wait(p, 600); };
const after = async (p, tag, extra = {}) => show(tag, { open: Boolean(await modal(p)), error: (await modal(p))?.error ?? null, toast: await toasts(p), ...extra });

try {
  if (on('table')) {
    const p = await openMaterials();
    show('T view', await view(p));
    show('T primary', await p.locator('main').getByRole('button', { name: 'Yeni material', exact: true }).innerText().catch(() => null));
    show('T Anker td', await st(rowByName(p, 'Anker').locator('td').nth(0).locator('button').first(), ['color', 'fontWeight', 'fontSize', 'cursor']));
    show('T Anker level td', await st(rowByName(p, 'Anker').locator('td').nth(2), ['color', 'fontSize']));
    show('T Əlcək action buttons', await rowByName(p, 'Əlcək').locator('td').last().locator('button').evaluateAll((a) => a.map((b) => b.getAttribute('aria-label'))));
    const sw = rowByName(p, 'Anker').getByRole('switch');
    await sw.click(); await wait(p, 300);
    show('T Anker off confirm', (await modal(p))?.text);
    show('T Anker off', { toast: await act(p, () => btnInModal(p, 'Deaktiv et').click()), row: (await view(p)).rows.find((r) => r.includes('Anker ')) });
    show('T Anker on', { toast: await act(p, () => sw.click()), row: (await view(p)).rows.find((r) => r.includes('Anker ')) });
    await p.locator('main th', { hasText: 'Vahid' }).first().click(); await wait(p, 300);
    show('T sort Vahid asc', (await view(p)).rows.map((r) => r.split(' ¦ ').slice(0, 2).join('·')));
    const search = p.locator('main input[type="search"], main input[placeholder*="xtar"]').first();
    for (const q of ['metr', 'istifadəçi', 'Cərgə', 'zzz']) { await search.fill(q); await wait(p, 300); show(`T search «${q}»`, (await view(p)).rowCount); }
  }

  if (on('add')) {
    const p = await openMaterials();
    await openAdd(p);
    show('A open', await modal(p));
    for (const v of ['', 'A', ' D ', 'Dm']) { await field(p, /^Ad/).fill(v); await wait(p, 150); show(`A name «${v}»`, (await modal(p)).buttons[0]); }
    await field(p, /^Kateqoriya/).selectOption({ label: 'Ting' }); await wait(p, 300);
    show('A Ting', await modal(p));
    await field(p, /^Kateqoriya/).selectOption({ label: 'Gübrə-dərman' }); await wait(p, 300);
    show('A Gübrə-dərman', await modal(p));
    await field(p, /^Vahid/).selectOption({ label: '+ Yeni vahid əlavə et' }); await wait(p, 200);
    show('A unit new inputs', (await modal(p)).fields.filter((f) => f.includes('vahid') || f.includes('qısaltma')));
    await field(p, /^Vahid/).selectOption({ label: 'ədəd' });
    await field(p, /^Kateqoriya/).selectOption({ label: 'İnventar' }); await wait(p, 200);
    for (const n of ['Plastik qab', 'Bim', 'Plastik yeşik qutusu', 'Yeşiklər', 'Paletka']) { await field(p, /^Ad/).fill(n); await wait(p, 700); show(`A tara-like «${n}»`, (await modal(p)).text.filter((t) => /tara növü/.test(t))); }
    await field(p, /^Ad/).fill('Plastik yeşik qutusu'); await wait(p, 700);
    const why = dlg(p).getByPlaceholder('səbəb (məs. satış üçün yeni partiya)');
    show('A tara box style', await st(why.locator('xpath=..'), ['backgroundColor', 'borderTopColor', 'borderRadius', 'padding']));
    show('A tara text style', await st(why.locator('xpath=..').locator('p').first(), ['fontSize', 'color', 'lineHeight']));
    show('A tara input style', await st(why, ['minHeight', 'borderTopColor', 'borderRadius', 'padding', 'fontSize']));
    for (const r of ['ab', ' ab ', 'abc']) { await why.fill(r); await wait(p, 150); show(`A tara reason «${r}»`, (await modal(p)).buttons[0]); }
    await field(p, /^Kateqoriya/).selectOption({ label: 'Gübrə-dərman' }); await wait(p, 300);
    show('A tara-like on Gübrə-dərman', (await modal(p)).text.some((t) => /tara növü kimi/.test(t)));
    await field(p, /^Kateqoriya/).selectOption({ label: 'İnventar' }); await wait(p, 600);
    show('A tara reason kept after category round trip', await why.inputValue().catch(() => null));
    show('A tara save', { toast: await act(p, () => save(p).click()), open: Boolean(await modal(p)), row: (await view(p)).rows.find((r) => r.startsWith('Plastik yeşik qutusu')) });
    for (const n of ['anker', 'ANKER', 'Anker', 'Parsinka stolba', 'əlcək', 'mis kuporosu']) {
      await openAdd(p); await field(p, /^Ad/).fill(n);
      await after(p, `A dup «${n}»`, { toast2: await act(p, () => save(p).click()) });
      await closeModal(p);
    }
    await openAdd(p); await field(p, /^Ad/).fill('anker');
    await field(p, /^Vahid/).selectOption({ label: '+ Yeni vahid əlavə et' });
    await dlg(p).getByLabel('Yeni vahid adı').fill('kisə'); await dlg(p).getByLabel('Qısaltma').fill('ks');
    show('A dup «anker» + new unit', { toast: await act(p, () => save(p).click()), open: Boolean(await modal(p)) });
    await closeModal(p);
    const create = async (tag, fill) => { await openAdd(p); await fill(); show(tag, { toast: await act(p, () => save(p).click()), open: Boolean(await modal(p)) }); await closeModal(p); };
    await create('A create Damcı borusu 20', async () => { await field(p, /^Ad/).fill('Damcı borusu 20'); await field(p, /^Vahid/).selectOption({ label: 'metr' }); await field(p, /^Minimum/).fill('100'); });
    await create('A create Ting Armud', async () => { await field(p, /^Ad/).fill('Ting Armud'); await field(p, /^Kateqoriya/).selectOption({ label: 'Ting' }); await field(p, /^Hansı bitkinin/).selectOption({ label: 'Armud' }); });
    await create('A create Topaz test', async () => {
      await field(p, /^Ad/).fill('Topaz test'); await field(p, /^Vahid/).selectOption({ label: 'litr' }); await field(p, /^Kateqoriya/).selectOption({ label: 'Gübrə-dərman' });
      for (const [l, v] of [[/^PHI/, '0'], [/^Sahəyə çıxış — əl/, '7'], [/^Sahəyə çıxış — maşın/, '3'], [/^Suvarma/, '6'], [/^Doza norması/, '30'], [/^Minimum/, '2,5']]) await field(p, l).fill(v);
      await field(p, /^Doza vahidi/).selectOption({ label: 'l/ha' });
    });
    await create('A create Karbamid test', async () => { await field(p, /^Ad/).fill('Karbamid test'); await field(p, /^Kateqoriya/).selectOption({ label: 'Gübrə-dərman' }); await field(p, /^PHI/).fill('1,5'); await field(p, /^Doza norması/).fill('0'); });
    await create('A create Mis kuporosu 2', async () => { await field(p, /^Ad/).fill('Mis kuporosu 2'); await field(p, /^Kateqoriya/).selectOption({ label: 'Gübrə-dərman' }); });
    show('A rows after', (await view(p)).rows.map((r) => r.split(' ¦ ').slice(0, 3).join(' · ')));
    for (const n of ['Topaz test', 'Karbamid test', 'Mis kuporosu 2', 'Ting Armud', 'Damcı borusu 20']) { await openDetail(p, n); show(`A detail ${n}`, (await modal(p))?.text); await p.keyboard.press('Escape'); await wait(p, 200); await closeModal(p); }
    await openAdd(p); await p.keyboard.press('Escape'); await wait(p, 200); const e1 = Boolean(await modal(p));
    await p.mouse.click(5, 5); await wait(p, 200);
    show('A add modal open after Escape / outside', [e1, Boolean(await modal(p))]);
    await closeModal(p);
  }

  if (on('numbers')) {
    const p = await openMaterials();
    await openAdd(p);
    await field(p, /^Ad/).fill('Topaz num'); await field(p, /^Kateqoriya/).selectOption({ label: 'Gübrə-dərman' });
    const phi = field(p, /^PHI/);
    for (const v of ['-', '-3', '3-', 'abc', '14 gün', '1,5', '1.5', '.', ',', '1,234,5', '1.2.3', '0']) { await phi.fill(''); await phi.type(v); await wait(p, 120); const m = await modal(p); show(`N PHI typed «${v}»`, { value: await phi.inputValue(), error: m.error, save: m.buttons[0] }); }
    const hand = field(p, /^Sahəyə çıxış — əl/);
    for (const v of ['-2', 'abc']) { await hand.fill(''); await hand.type(v); show(`N reiH typed «${v}»`, await hand.inputValue()); }
    await hand.fill('');
    for (const v of ['.', ',', '1.2.3']) { await phi.fill(v); await after(p, `N PHI «${v}» + save`, { toast2: await act(p, () => save(p).click()) }); }
    await phi.fill('');
    for (const [l, tag] of [[/^Sahəyə çıxış — əl/, 'reiH'], [/^Sahəyə çıxış — maşın/, 'reiM'], [/^Suvarma/, 'wash'], [/^Doza norması/, 'dozaN'], [/^Minimum/, 'minQ']]) { await field(p, l).fill('.'); await after(p, `N ${tag} «.» + save`, { toast2: await act(p, () => save(p).click()) }); await field(p, l).fill(''); }
    await field(p, /^Suvarma/).fill('.'); await field(p, /^Minimum/).fill(',');
    await after(p, 'N two bad (wash «.», minQ «,»)', { toast2: await act(p, () => save(p).click()) });
  }

  if (on('edit')) {
    const p = await openMaterials();
    for (const n of ['Topaz 100 EC', 'Əlcək', 'Alma tingi (M9)']) { await openEdit(p, n); show(`E open ${n}`, await modal(p)); await closeModal(p); }
    await openEdit(p, 'Bordo qarışığı');
    for (const n of ['Anker', 'anker', 'Əlcək', 'elcek ', 'Topaz 100 EC']) { await field(p, /^Ad/).fill(n); await after(p, `E rename Bordo «${n}»`, { toast2: await act(p, () => save(p).click()) }); }
    await closeModal(p);
    await openEdit(p, 'Əlcək');
    await field(p, /^Ad/).fill('Əlcək 2'); await field(p, /^Minimum/).fill('12');
    show('E rename Əlcək 2 + min 12', { toast: await act(p, () => save(p).click()), row: (await view(p)).rows.find((r) => r.startsWith('Əlcək 2')) });
    await openEdit(p, 'Topaz 100 EC');
    await field(p, /^Kateqoriya/).selectOption({ label: 'İnventar' });
    show('E Topaz to İnventar', { toast: await act(p, () => save(p).click()), confirm: await modal(p) });
    await btnInModal(p, 'Ləğv et').click(); await wait(p, 300);
    show('E after cancel', { open: (await modal(p))?.text?.[0] });
    show('E Topaz to İnventar confirmed', { toast: await act(p, async () => { await save(p).click(); await wait(p, 600); await btnInModal(p, 'Sil və saxla').click(); }) });
    await openDetail(p, 'Topaz 100 EC'); show('E detail after İnventar', (await modal(p))?.text); await p.keyboard.press('Escape'); await closeModal(p);
    await openEdit(p, 'Bordo qarışığı'); await field(p, /^Ad/).fill('Plastik yeşik qutusu');
    show('E tara-like on edit', (await modal(p)).text.some((t) => /tara növü kimi/.test(t)));
    await closeModal(p);
  }

  if (on('detail')) {
    const p = await openMaterials();
    for (const n of ['Anker', 'Parsinka (stolba)', 'Məftil', 'Tros', 'Topaz 100 EC', 'Karbamid', 'Əlcək', 'Mis kuporosu', 'Alma tingi (M9)']) { await openDetail(p, n); show(`D ${n}`, await modal(p)); await p.keyboard.press('Escape'); await wait(p, 200); const stays = Boolean(await modal(p)); await p.mouse.click(5, 5); await wait(p, 200); show(`D ${n} Escape / outside keep`, [stays, Boolean(await modal(p))]); await closeModal(p); }
    await pickFarm(p, 'Şamaxı Bağı');
    show('D Şamaxı rows', (await view(p)).rows.map((r) => r.split(' ¦ ').slice(0, 3).join(' · ')));
    await openDetail(p, 'Topaz 100 EC'); show('D Şamaxı Topaz', (await modal(p))?.text); await closeModal(p);
  }

  if (on('delete')) {
    const p = await openMaterials();
    for (const n of ['Topaz 100 EC', 'Karbamid', 'Əlcək']) {
      await openEdit(p, n); await btnInModal(p, 'Sil').click(); await wait(p, 600);
      const m = await modal(p);
      const sil = btnInModal(p, 'Sil');
      show(`X ${n} delete dialog`, { ...m, sil: await st(sil, ['backgroundColor', 'cursor']).catch(() => null) });
      if (n === 'Əlcək') show('X Əlcək delete', { toast: await act(p, () => sil.click()), row: (await view(p)).rows.find((r) => r.startsWith('Əlcək')) ?? null });
      else { await sil.click({ force: true }).catch(() => {}); await wait(p, 300); show(`X ${n} Sil click`, { open: Boolean(await modal(p)), toast: await toasts(p) }); await closeModal(p); }
    }
  }

  if (on('cascade')) {
    const p = await openMaterials();
    const sw = rowByName(p, 'Anker').getByRole('switch');
    await sw.click(); await wait(p, 300);
    show('C Anker off', await act(p, () => btnInModal(p, 'Deaktiv et').click()));
    await p.locator('nav a[href="/materials"]').first().click(); await wait(p, 1000);
    await p.locator('main').getByRole('button', { name: 'Alış', exact: true }).first().click(); await wait(p, 800);
    const mat = dlg(p).getByLabel(/^Material/).first();
    await mat.click(); await wait(p, 400);
    show('C purchase material options (Anker, Mis kuporosu off)', await p.evaluate(() => [...document.querySelectorAll('[role="listbox"] [role="option"]')].map((o) => o.textContent)));
    show('C add row', await dlg(p).getByRole('button', { name: /Yeni material əlavə et/ }).evaluate((b) => `${b.innerText}|disabled=${b.disabled}`));
    await mat.fill('ank'); await wait(p, 300);
    show('C search «ank»', await p.evaluate(() => [...document.querySelectorAll('[role="listbox"] [role="option"]')].map((o) => o.textContent)));
  }

  if (on('readers')) {
    const p = await openApp(browser, '/materials', width, 900, 'sahib@shoomla.az');
    await wait(p, 1000);
    await p.locator('main').getByRole('button', { name: 'Alış', exact: true }).first().click(); await wait(p, 800);
    const mat = dlg(p).getByLabel(/^Material/).first();
    await mat.click(); await wait(p, 300);
    await dlg(p).getByRole('button', { name: /Yeni material əlavə et/ }).click(); await wait(p, 600);
    show('R form from the purchase', await modal(p));
    await field(p, /^Ad/).fill('Damcı borusu'); await field(p, /^Vahid/).selectOption({ label: 'metr' });
    show('R save', { toast: await act(p, () => save(p).click(), 1200), purchaseMaterial: await mat.inputValue() });
    await mat.click(); await wait(p, 300);
    await dlg(p).getByRole('button', { name: /Yeni material əlavə et/ }).click(); await wait(p, 600);
    await field(p, /^Ad/).fill('anker');
    show('R duplicate', { toast: await act(p, () => save(p).click(), 1200), purchaseMaterial: await mat.inputValue() });
  }

  if (on('roles')) {
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az']) {
      const p = await openMaterials(email);
      const v = await view(p);
      show(`R ${email} view`, { th: v.th, rowCount: v.rowCount, primary: await p.locator('main').getByRole('button', { name: 'Yeni material' }).count() });
      await openDetail(p, 'Topaz 100 EC'); show(`R ${email} detail buttons`, (await modal(p))?.buttons);
      await p.context().close();
    }
  }

  if (on('allfarms')) {
    const p = await openMaterials('sahib@shoomla.az', 'Bütün bağlar');
    show('F view', await view(p));
    show('F banner', await p.locator('main').getByText(/Bütün bağlar/).first().innerText().catch(() => null));
    await openDetail(p, 'Topaz 100 EC'); show('F detail Topaz', await modal(p)); await closeModal(p);
  }

  if (on('phone') && phone) {
    const p = await openMaterials();
    const v = await view(p);
    show('P view', { rowCount: v.rowCount, cards: v.cards, hScroll: v.hScroll });
    show('P card style', await st(p.locator('main ul[aria-label] > li').first(), ['padding', 'borderRadius', 'borderTopColor']));
    show('P user card style', await st(cardByName(p, 'Əlcək'), ['padding', 'borderRadius']));
    await openDetail(p, 'Anker'); show('P card click → detail', await modal(p)); await closeModal(p);
    await openAdd(p); await field(p, /^Kateqoriya/).selectOption({ label: 'Gübrə-dərman' }); await wait(p, 300);
    show('P add modal Gübrə-dərman', await modal(p));
    show('P section select', await p.locator('#registry-section').evaluate((s) => [...s.options].map((o) => o.text)));
  }
} finally {
  await browser.close();
}
