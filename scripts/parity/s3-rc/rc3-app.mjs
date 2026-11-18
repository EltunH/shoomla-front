// Group RC slice RC3 («Məhsullar», registry tab `products`), app side (MSW mock, `npx vite` on 5173). Counterpart of
// rc3-products.mjs: the same parts and tags where the app has the state, the same measures (view with chip strip
// styles, rows as cell kinds, modal geometry, texts, toasts). Parts: view, chips, add, dup, edit, prodcat, detail,
// switch, allfarms, ro, readers (wizard / planting drawer product lists after a switch). Each part logs in on a fresh
// context; inside a part only clicks, no goto (a reload resets the MSW data). Answer-dependent rows differ on purpose:
// the rows are the backend's per-orchard list (Q216 a, Q217 a), the 409 field error instead of a toast (Q215 a), folded
// category match (Q218 a), rename checked (Q219 a), off names taken (Q220 a), «Bütün bağlar» view only (Q200 a, Q221 a),
// used category / product not deleted (Q222 a, Q274 a), the switch-off confirm (owner rule), the phone card switch (Q271 a).
// Usage: node scripts/parity/s3-rc/rc3-app.mjs [width=1280] [part=all]
//   (APP_URL overrides http://localhost:5173; outputs saved by the caller as out/rc3-app-{width}-{part}.txt)
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const phone = width < 768;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();

/** The list in the prototype script's shape: head, primary, caption, strip, chips with styles, th, rows, cards. */
const view = (p, nRows = 40) => p.evaluate((nRows) => {
  const main = document.querySelector('main');
  const r = (e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; };
  const visible = (e) => e && e.getClientRects().length > 0;
  const table = main.querySelector('table');
  const kind = (td) => {
    const sw = td.querySelector('[role="switch"]');
    if (sw) return `btn[${sw.title}|${getComputedStyle(sw).backgroundColor}|${sw.offsetWidth}x${sw.offsetHeight}]`;
    const b = td.querySelector('button');
    if (b && !b.innerText.trim()) return `btn[${b.title}|${getComputedStyle(b).backgroundColor}|${b.offsetWidth}x${b.offsetHeight}]`;
    return td.innerText.trim();
  };
  const rows = visible(table) ? [...table.querySelectorAll('tbody tr')] : [];
  const strip = main.querySelector('[role="group"][aria-label="Kateqoriyalar"]');
  const caption = strip?.querySelector('span[aria-hidden]');
  const primary = [...main.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Yeni məhsul' && visible(b));
  return {
    head: [main.querySelector('h1')?.innerText, main.querySelector('h1')?.nextElementSibling?.innerText],
    primary: primary ? `${primary.innerText.trim()}|${r(primary)}` : null,
    caption: caption ? (() => { const c = getComputedStyle(caption); return `${caption.innerText}|${c.fontSize}/${c.fontWeight}|${c.color}|ls ${c.letterSpacing}|${c.textTransform}|mr ${c.marginInlineEnd}`; })() : null,
    strip: strip ? (() => { const c = getComputedStyle(strip); return `${r(strip)}|gap ${c.gap}|mb ${c.marginBottom}|wrap ${c.flexWrap}`; })() : null,
    chips: strip ? [...strip.querySelectorAll('button')].map((b) => { const c = getComputedStyle(b); return `${b.innerText.trim() || b.title}|${r(b)}|${c.backgroundColor}|${c.color}|${c.borderTopColor} ${c.borderTopStyle}|${c.fontSize}/${c.fontWeight}|pad ${c.padding}|rad ${c.borderRadius}`; }) : null,
    th: visible(table) ? [...table.querySelectorAll('th')].map((t) => t.innerText.trim()) : [],
    rowCount: rows.length,
    rows: rows.slice(0, nRows).map((tr) => `${getComputedStyle(tr).opacity !== '1' ? `[op ${getComputedStyle(tr).opacity}] ` : ''}${[...tr.querySelectorAll('td')].map(kind).join(' ¦ ')}`),
    empty: visible(table) ? null : [...main.querySelectorAll('p, h2, h3')].map((e) => e.innerText).find((t) => /qeyd yoxdur|uyğun/.test(t)) ?? null,
    cards: [...main.querySelectorAll('ul[aria-label] > li')].filter(visible).slice(0, nRows).map((c) => `${r(c)}|${getComputedStyle(c).opacity}|${c.innerText.replace(/\n+/g, ' | ')}`),
    hScroll: document.documentElement.scrollWidth > window.innerWidth,
  };
}, nRows);

const modal = (p) => p.evaluate(() => {
  const card = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter((e) => e.getClientRects().length).at(-1);
  if (!card) return null;
  const b = card.getBoundingClientRect(); const cs = getComputedStyle(card);
  return {
    box: `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}|pad ${cs.padding}|rad ${cs.borderRadius}`,
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    fields: [...card.querySelectorAll('input, select, textarea')].map((i) => { const c = getComputedStyle(i); const bb = i.getBoundingClientRect(); const base = i.tagName === 'SELECT' ? `select=${i.selectedOptions[0]?.text}[${[...i.options].map((o) => o.text).join('/')}]` : `${i.type}=${i.value}|${i.placeholder}|max ${i.maxLength}`; return `${base}|${Math.round(bb.width)}x${Math.round(bb.height)}|${c.borderTopColor}|${c.backgroundColor}|${c.fontSize}`; }),
    buttons: [...card.querySelectorAll('button')].filter((x) => x.innerText.trim()).map((x) => { const c = getComputedStyle(x); const bb = x.getBoundingClientRect(); return `${x.innerText.trim()}|${c.backgroundColor}|${c.color}|${c.cursor}|${Math.round(bb.width)}x${Math.round(bb.height)}|disabled=${x.disabled}`; }),
    error: [...card.querySelectorAll('[id$="-error"]')].map((e) => e.innerText),
  };
});
const toasts = (p) => p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
const clearToasts = (p) => p.evaluate(() => document.querySelectorAll('[data-toaster] > *').forEach((t) => t.click())).then(() => wait(p, 400));
const dlg = (p) => p.locator('[role="dialog"], [role="alertdialog"]').last();
const btnInModal = (p, text) => dlg(p).getByRole('button', { name: text, exact: true });
const header = (p) => p.locator('main').getByRole('button', { name: 'Yeni məhsul', exact: true });
const strip = (p) => p.locator('main [role="group"][aria-label="Kateqoriyalar"]');
const chip = (p, name) => strip(p).getByRole('button', { name: new RegExp(`^${name} · \\d+$`) });
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rowByName = (p, name) => p.locator('main table tbody tr').filter({ has: p.locator('td:first-child', { hasText: new RegExp(`^${esc(name)}$`) }) }).first();
const cardByName = (p, name) => p.locator('main ul[aria-label] > li').filter({ has: p.locator('span:first-child', { hasText: new RegExp(`^${esc(name)}$`) }) }).first();
const closeModal = async (p) => { const b = btnInModal(p, 'Ləğv et'); if (await b.count()) await b.click(); else await p.keyboard.press('Escape'); await wait(p); };
const after = async (p, tag) => show(tag, { open: Boolean(await modal(p)), error: (await modal(p))?.error ?? null, toast: await toasts(p), rows: (await view(p)).rows });

async function navTo(p, href) {
  if (phone) { await p.getByRole('button', { name: 'Menyunu aç' }).click(); await wait(p, 400); }
  await p.locator(`nav a[href="${href}"]:visible`).first().click();
  await wait(p, 800);
}
async function tab(p, segment) {
  if (phone) await p.locator('#registry-section').selectOption(segment);
  else await p.locator(`nav a[href="/registry/${segment}"]`).click();
  await wait(p, 700);
}
async function pickFarm(p, name) {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 800);
}
async function openProducts(email = 'sahib@shoomla.az', farm = null) {
  const p = await openApp(browser, '/registry/customers', width, 900, email);
  await wait(p, 600);
  if (farm) await pickFarm(p, farm);
  await tab(p, 'products');
  return p;
}
async function addProduct(p, { name, cat, catNew, unit, dbl } = {}) {
  await clearToasts(p);
  await header(p).click(); await wait(p, 300);
  await dlg(p).getByLabel(/^Ad/).fill(name);
  if (cat) await dlg(p).getByLabel(/^Kateqoriya/).selectOption({ label: cat });
  if (catNew != null) { await dlg(p).getByLabel(/^Kateqoriya/).selectOption({ label: '+ Yeni kateqoriya əlavə et' }); await wait(p, 150); await dlg(p).getByPlaceholder(/^yeni kateqoriya/).fill(catNew); }
  if (unit != null) await dlg(p).getByPlaceholder('məs. kq / ton').fill(unit);
  await wait(p, 150);
  const b = btnInModal(p, 'Əlavə et');
  if (dbl) await b.dblclick(); else await b.click();
  await wait(p, 500);
}
const openEdit = async (p, n) => {
  if (!phone) await rowByName(p, n).locator('button[title="Redaktə et"]').click();
  else await cardByName(p, n).getByRole('button', { name: 'Redaktə', exact: true }).click();
  await wait(p, 400);
};
const openDetail = async (p, n) => {
  if (!phone) await rowByName(p, n).locator('td').first().click();
  else await cardByName(p, n).locator('button').first().click();
  await wait(p, 500);
};

try {
  if (on('view')) {
    const p = await openProducts();
    show('V view', await view(p));
    show('V icons', await strip(p).evaluate((s) => [...s.querySelectorAll('button svg')].map((v) => `${v.parentElement.title || v.parentElement.innerText}|${v.getBoundingClientRect().width}x${v.getBoundingClientRect().height}`)));
    if (phone) show('V card style', await p.evaluate(() => { const c = [...document.querySelectorAll('main ul[aria-label] > li')].find((li) => li.getClientRects().length); if (!c) return null; const cs = getComputedStyle(c); const st = [...c.querySelectorAll('span')].find((s) => /^(Aktiv|Deaktiv)$/.test(s.innerText.trim())); return { pad: cs.padding, border: cs.borderTopColor, st: st && [getComputedStyle(st).backgroundColor, getComputedStyle(st).color, getComputedStyle(st).fontSize], ed: [...c.querySelectorAll('button')].map((b) => `${b.innerText || b.getAttribute('aria-label')}|${b.offsetWidth}x${b.offsetHeight}`) }; }));
  }

  if (on('chips')) {
    const p = await openProducts();
    for (const c of ['Meyvə', 'Meyvə', 'Sirf test ucun', 'Hamısı']) {
      await chip(p, c).click(); await wait(p, 250);
      const v = await view(p);
      show(`C click «${c}»`, { head: v.head, chips: v.chips.map((x) => x.split('|').slice(0, 3).join('|')), rowCount: v.rowCount, cards: v.cards.length, empty: v.empty });
    }
    await chip(p, 'Sirf test ucun').dblclick(); await wait(p, 250);
    show('C dblclick «Sirf test ucun»', { rowCount: (await view(p)).rowCount, cards: (await view(p)).cards.length });
  }

  if (on('add')) {
    const p = await openProducts();
    await header(p).click(); await wait(p, 400);
    show('A open', await modal(p));
    await dlg(p).getByLabel(/^Ad/).focus(); await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
    show('A Tab x2 focus', await p.evaluate(() => `${document.activeElement.tagName}|${document.activeElement.placeholder ?? ''}`));
    for (const n of ['', 'A', ' A ', 'Al', '12', '   ']) {
      await dlg(p).getByLabel(/^Ad/).fill(n); await wait(p, 120);
      show(`A name «${n}»`, (await modal(p)).buttons.find((b) => b.startsWith('Əlavə et')));
    }
    await dlg(p).getByLabel(/^Kateqoriya/).selectOption({ label: '+ Yeni kateqoriya əlavə et' }); await wait(p, 200);
    show('A new cat open', await modal(p));
    await dlg(p).getByLabel(/^Ad/).fill('Limon');
    for (const n of ['', 'S', ' S ', 'Si']) {
      await dlg(p).getByPlaceholder(/^yeni kateqoriya/).fill(n); await wait(p, 120);
      show(`A new cat «${n}»`, (await modal(p)).buttons.find((b) => b.startsWith('Əlavə et')));
    }
    await p.keyboard.press('Escape'); await wait(p, 200);
    show('A Escape open', Boolean(await modal(p)));
    if (await modal(p)) { await p.mouse.click(5, 5); await wait(p, 200); show('A outside click open', Boolean(await modal(p))); }
    await closeModal(p);
    await addProduct(p, { name: '  Fındıq2  ', unit: '  kq  ' });
    await after(p, 'A valid «  Fındıq2  » unit «  kq  »');
    await addProduct(p, { name: 'Limon', catNew: 'MEYVƏ' });
    await after(p, 'A «Limon» new cat «MEYVƏ»');
    await addProduct(p, { name: 'Portağal', catNew: 'meyve' });
    await after(p, 'A «Portağal» new cat «meyve»');
    await addProduct(p, { name: 'Heyva2', catNew: 'sitrus' });
    await after(p, 'A «Heyva2» new cat «sitrus»');
    await addProduct(p, { name: 'Banan', catNew: 'Tropik' });
    await after(p, 'A «Banan» new cat «Tropik»');
    show('A chips', (await view(p)).chips.map((x) => x.split('|')[0]));
    await addProduct(p, { name: 'Ərik', dbl: true }); await wait(p, 500);
    show('A «Ərik» double click', { open: Boolean(await modal(p)), modal: (await modal(p))?.text?.[0] ?? null, toast: await toasts(p), rows: (await view(p)).rows.filter((r) => r.startsWith('Ərik')) });
  }

  if (on('dup')) {
    const p = await openProducts();
    for (const n of ['alma', 'ALMA', 'Armud', 'şaftalı', 'saftali', 'fındıq', 'Fin-diq', 'Nar ', 'üzüm', 'heyva']) {
      await addProduct(p, { name: n });
      show(`D «${n}»`, { open: Boolean(await modal(p)), error: (await modal(p))?.error, toast: await toasts(p) });
      await closeModal(p);
    }
    await addProduct(p, { name: 'Gilas' });
    show('D «Gilas» (another orchard’s product)', { open: Boolean(await modal(p)), toast: await toasts(p), rows: (await view(p)).rows.filter((r) => r.startsWith('Gilas')) });
  }

  if (on('edit')) {
    const p = await openProducts();
    await openEdit(p, 'Fındıq');
    show('E edit modal', await modal(p));
    await dlg(p).getByLabel(/^Ad/).fill('Alma'); await btnInModal(p, 'Yadda saxla').click(); await wait(p, 500);
    show('E rename «Alma»', { open: Boolean(await modal(p)), error: (await modal(p))?.error, toast: await toasts(p) });
    await dlg(p).getByLabel(/^Ad/).fill('Fındıq');
    await dlg(p).getByLabel(/^Kateqoriya/).selectOption({ label: 'Sirf test ucun' });
    await dlg(p).getByLabel(/^Vahid/).fill('');
    await btnInModal(p, 'Yadda saxla').click(); await wait(p, 600);
    await after(p, 'E cat «Sirf test ucun» unit empty');
    show('E chips', (await view(p)).chips.map((x) => x.split('|')[0]));
    await clearToasts(p);
    await openEdit(p, 'Fındıq'); await btnInModal(p, 'Yadda saxla').click(); await wait(p, 500);
    show('E unchanged save', { toast: await toasts(p) });
    await openEdit(p, 'Fındıq'); await btnInModal(p, 'Sil').click(); await wait(p, 600);
    show('E delete dialog', await modal(p));
    await btnInModal(p, 'Ləğv et').click(); await wait(p, 300);
    show('E after cancel', { open: Boolean(await modal(p)), row: (await view(p)).rows.filter((r) => r.startsWith('Fındıq')) });
    await clearToasts(p);
    await openEdit(p, 'Fındıq'); await btnInModal(p, 'Sil').click(); await wait(p, 600);
    await btnInModal(p, 'Sil').click(); await wait(p, 600);
    await after(p, 'E delete «Fındıq»');
  }

  if (on('prodcat')) {
    const p = await openProducts();
    await strip(p).getByRole('button', { name: 'Yeni kateqoriya' }).click(); await wait(p, 400);
    show('P add modal', await modal(p));
    for (const n of ['', 'A', ' A ', 'Ab']) {
      await dlg(p).getByLabel(/^Ad/).fill(n); await wait(p, 120);
      show(`P name «${n}»`, (await modal(p)).buttons.find((b) => b.startsWith('Əlavə et')));
    }
    for (const n of ['meyve', 'SIRF TEST UCUN', 'cekirdekli-meyve', 'Üzüm']) {
      await dlg(p).getByLabel(/^Ad/).fill(n); await btnInModal(p, 'Əlavə et').click(); await wait(p, 500);
      show(`P dup «${n}»`, { open: Boolean(await modal(p)), error: (await modal(p))?.error ?? null, toast: await toasts(p) });
      if (!(await modal(p))) { await strip(p).getByRole('button', { name: 'Yeni kateqoriya' }).click(); await wait(p, 300); }
    }
    await clearToasts(p);
    await dlg(p).getByLabel(/^Ad/).fill('  Tropik  '); await btnInModal(p, 'Əlavə et').click(); await wait(p, 500);
    show('P valid «  Tropik  »', { open: Boolean(await modal(p)), toast: await toasts(p), chips: (await view(p)).chips.map((x) => x.split('|')[0]) });
    await strip(p).getByRole('button', { name: 'Adı dəyiş: Tropik' }).click(); await wait(p, 400);
    show('P edit modal', await modal(p));
    await dlg(p).getByLabel(/^Ad/).fill('Meyvə'); await btnInModal(p, 'Yadda saxla').click(); await wait(p, 500);
    show('P rename «Tropik» → «Meyvə»', { open: Boolean(await modal(p)), error: (await modal(p))?.error ?? null });
    await dlg(p).getByLabel(/^Ad/).fill('Tropik2'); await btnInModal(p, 'Yadda saxla').click(); await wait(p, 500);
    show('P rename «Tropik» → «Tropik2»', { open: Boolean(await modal(p)), toast: await toasts(p), chips: (await view(p)).chips.map((x) => x.split('|')[0]) });
    await header(p).click(); await wait(p, 300);
    show('P product cat options after rename', (await modal(p)).fields.find((f) => f.startsWith('select')));
    await closeModal(p);
    await strip(p).getByRole('button', { name: 'Sil: Tropik2' }).click(); await wait(p, 600);
    show('P delete dialog (unused)', await modal(p));
    await btnInModal(p, 'Sil').click(); await wait(p, 600);
    show('P after delete', { toast: await toasts(p), chips: (await view(p)).chips.map((x) => x.split('|')[0]) });
    await addProduct(p, { name: 'Limon', catNew: 'Tropik' });
    await strip(p).getByRole('button', { name: 'Sil: Tropik' }).click(); await wait(p, 600);
    show('P delete dialog (used, Q222 a)', await modal(p));
    await closeModal(p);
  }

  if (on('detail')) {
    const p = await openProducts();
    for (const n of ['Alma', 'Nar', 'Fındıq']) {
      await openDetail(p, n);
      show(`T detail «${n}»`, await modal(p));
      await p.keyboard.press('Escape'); await wait(p, 200);
      show(`T «${n}» after Escape open`, Boolean(await modal(p)));
      if (await modal(p)) { await p.mouse.click(5, 5); await wait(p, 200); show(`T «${n}» after outside open`, Boolean(await modal(p))); }
      if (await modal(p)) { const x = dlg(p).getByRole('button', { name: /Bağla|Close/ }); if (await x.count()) await x.first().click(); else await p.keyboard.press('Escape'); await wait(p, 300); }
    }
    await openDetail(p, 'Fındıq');
    await btnInModal(p, 'Redaktə et').click(); await wait(p, 400);
    show('T detail Fındıq → Redaktə et', (await modal(p))?.text.slice(0, 2));
  }

  if (on('switch')) {
    const p = await openProducts();
    await clearToasts(p);
    const sw = phone ? cardByName(p, 'Nar').getByRole('switch') : rowByName(p, 'Nar').getByRole('switch');
    await sw.click(); await wait(p, 400);
    const confirm = (await modal(p))?.text ?? null;
    if (confirm) { await btnInModal(p, 'Deaktiv et').click(); await wait(p, 700); }
    show('S Nar off', { confirm, toast: await toasts(p), title: await sw.getAttribute('title'), row: (await view(p)).rows.filter((r) => r.includes('Nar')), cards: (await view(p)).cards.filter((c) => c.includes('Nar')) });
  }

  if (on('readers')) {
    const p = await openProducts();
    await (phone ? cardByName(p, 'Nar') : rowByName(p, 'Nar')).getByRole('switch').click(); await wait(p, 400);
    if (await modal(p)) { await btnInModal(p, 'Deaktiv et').click(); await wait(p, 700); }
    await navTo(p, '/orchards');
    await p.getByRole('button', { name: /Yeni kvartal|Kvartal əlavə/ }).first().click(); await wait(p, 800);
    await dlg(p).getByLabel(/Məhsul|Meyvə/).first().click(); await wait(p, 300);
    show('R wizard product list', await dlg(p).getByRole('listbox').getByRole('option').allInnerTexts());
    await p.keyboard.press('Escape'); await wait(p, 300); await closeModal(p);
    await navTo(p, '/plantings');
    await p.getByRole('button', { name: /Yeni əkmə|Əkmə əlavə/ }).first().click(); await wait(p, 800);
    await dlg(p).getByLabel(/^Məhsul/).first().click(); await wait(p, 300);
    show('R planting drawer product list', await dlg(p).getByRole('listbox').getByRole('option').allInnerTexts());
  }

  if (on('allfarms')) {
    const p = await openProducts('teskilat@shoomla.az', 'Bütün bağlar');
    show('F view', await view(p));
    show('F header «+»', await header(p).count());
    await openDetail(p, 'Gilas');
    show('F detail Gilas', await modal(p));
  }

  if (on('ro')) {
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az']) {
      const p = await openProducts(email);
      const v = await view(p);
      show(`R ${email} default`, v);
      await chip(p, 'Meyvə').click(); await wait(p, 250);
      show(`R ${email} chip click`, (await view(p)).chips.map((x) => x.split('|').slice(0, 3).join('|')));
      await openDetail(p, 'Alma');
      show(`R ${email} detail Alma`, await modal(p));
    }
  }
} finally {
  await browser.close();
}
