// Group RC slice RC4 («Sortlar», registry tab `varieties`), app side (MSW mock, `npx vite` on 5173). Counterpart of
// rc4-varieties.mjs: the same parts and tags where the app has the state, the same measures (view with the palette
// cell, rows as cell kinds, modal geometry, texts, toasts). Parts: view, palette, add, base, user, switch, detail,
// allfarms, ro, readers, drawer (Q275 a: the planting drawer «Digər sort…» with a base sort's full name). No «extra» part: sorts seen only in plantings do not exist in the app (owner Q230 a, planned).
// Each part logs in on a fresh context; inside a part only clicks, no goto (a reload resets the MSW data).
// Answer-dependent rows differ on purpose: the orchard's own backend list (Q217 a pattern: Quba has 9 base sorts, no
// Williams / Mədrəsə / Bayanşirə), the 409 field error instead of a toast (Q215 a), the rename check (Q231 a), a used
// sort not deleted (Q230 a), «Bütün bağlar» view only (Q227 a), no import / export (Q233 b), the switch-off confirm
// (owner rule), the phone card switch (Q271 a), the base hint (Q235 a).
// Usage: node scripts/parity/s3-rc/rc4-app.mjs [width=1280] [part=all]
//   (APP_URL overrides http://localhost:5173; outputs saved by the caller as out/rc4-app-{width}-{part}.txt)
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const phone = width < 768;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const BASE = /^(Golden Delicious|Fuji|Gala|Mədrəsə|Bayanşirə|Rozblov|Cresthaven|Redhaven|Elegant Lady|Konfrans|Williams|Gülöyşə) /;

/** The list in the prototype script's shape: head, primary, th, rows (palette / switch / pencil as kinds), cards. */
const view = (p, nRows = 40) => p.evaluate((nRows) => {
  const main = document.querySelector('main');
  const r = (e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; };
  const visible = (e) => e && e.getClientRects().length > 0;
  const table = main.querySelector('table');
  const kind = (td) => {
    const pal = td.querySelector('[role="group"]');
    if (pal) return `PAL[${[...pal.querySelectorAll('button[aria-pressed="true"]')].map((b) => b.title).join(',')}]`;
    const dot = td.querySelector('[role="img"]');
    if (dot) return `DOT[${dot.title}]`;
    const sw = td.querySelector('[role="switch"]');
    if (sw) return sw.getAttribute('aria-checked') === 'true' ? 'SW-on' : 'SW-off';
    const b = td.querySelector('button');
    if (b && !b.innerText.trim()) return 'ED';
    return td.innerText.trim();
  };
  const rows = visible(table) ? [...table.querySelectorAll('tbody tr')] : [];
  const primary = [...main.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Yeni sort' && visible(b));
  return {
    head: [main.querySelector('h1')?.innerText, main.querySelector('h1')?.nextElementSibling?.innerText],
    primary: primary ? `${primary.innerText.trim()}|${r(primary)}` : null,
    th: visible(table) ? [...table.querySelectorAll('th')].map((t) => t.innerText.trim()) : [],
    rowCount: rows.length,
    rows: rows.slice(0, nRows).map((tr) => `${getComputedStyle(tr).opacity !== '1' ? `[op ${getComputedStyle(tr).opacity}] ` : ''}${[...tr.querySelectorAll('td')].map(kind).join(' ¦ ')}`),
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
const header = (p) => p.locator('main').getByRole('button', { name: 'Yeni sort', exact: true });
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rowByName = (p, name) => p.locator('main table tbody tr').filter({ has: p.locator('td:first-child', { hasText: new RegExp(`^${esc(name)}$`) }) }).first();
const cardByName = (p, name) => p.locator('main ul[aria-label] > li').filter({ has: p.locator('span:first-child', { hasText: new RegExp(`^${esc(name)}$`) }) }).first();
const closeModal = async (p) => { const b = btnInModal(p, 'Ləğv et'); if (await b.count()) await b.click(); else await p.keyboard.press('Escape'); await wait(p); };
const rowsOf = async (p) => (await view(p)).rows;
const after = async (p, tag, extra = {}) => show(tag, { open: Boolean(await modal(p)), error: (await modal(p))?.error ?? null, toast: await toasts(p), rows: (await rowsOf(p)).filter((r) => !BASE.test(r)), ...extra });

async function navTo(p, href) {
  if (phone) { await p.getByRole('button', { name: 'Menyunu aç' }).click(); await wait(p, 400); }
  await p.locator(`nav a[href^="${href}"]:visible`).first().click();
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
async function openVarieties(email = 'sahib@shoomla.az', farm = null) {
  const p = await openApp(browser, '/registry/customers', width, 900, email);
  await wait(p, 600);
  if (farm) await pickFarm(p, farm);
  await tab(p, 'varieties');
  return p;
}
async function addSort(p, { name, product, ripen, keep, dbl } = {}) {
  await clearToasts(p);
  await header(p).click(); await wait(p, 300);
  await dlg(p).getByLabel(/^Sort adı/).fill(name);
  if (product) await dlg(p).getByLabel(/^Məhsul/).selectOption({ label: product });
  if (ripen != null) await dlg(p).getByLabel(/^Yetişmə/).fill(ripen);
  if (keep != null) await dlg(p).getByLabel(/^Saxlama/).fill(keep);
  await wait(p, 150);
  const b = btnInModal(p, 'Əlavə et');
  if (dbl) await b.dblclick(); else await b.click();
  await wait(p, 600);
}
const openEdit = async (p, n) => {
  if (!phone) await rowByName(p, n).getByRole('button', { name: `Redaktə et: ${n}` }).click();
  else await cardByName(p, n).getByRole('button', { name: 'Redaktə', exact: true }).click();
  await wait(p, 400);
};
const openDetail = async (p, n) => {
  if (!phone) await rowByName(p, n).locator('td').nth(1).click();
  else await cardByName(p, n).locator('button').first().click();
  await wait(p, 700);
};
const save = async (p) => { await clearToasts(p); await btnInModal(p, 'Yadda saxla').click(); await wait(p, 600); };
/** The backend answers «used, blocked» for a variety's delete impact (worker override, as gate-im `mswUse`). */
const blockedImpact = (p) => p.evaluate(async () => {
  const src = await (await fetch('/src/mocks/handlers/parties.ts')).text();
  const url = /from\s+["'](\/node_modules\/\.vite\/deps\/msw\.js[^"']*)["']/.exec(src)?.[1];
  const { http, HttpResponse } = await import(url);
  const main = await (await fetch('/src/main.tsx')).text();
  const browserUrl = /import\(["'](\/src\/mocks\/browser\.ts[^"']*)["']\)/.exec(main)?.[1];
  const { worker } = await import(browserUrl);
  worker.use(http.get('*/v1/varieties/:id/delete-impact', () => HttpResponse.json({ data: { linkedCount: 2, blocked: true } })));
});

try {
  if (on('view')) {
    const p = await openVarieties();
    show('V view', await view(p));
    show('V header buttons', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && b.getBoundingClientRect().y < 160).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()}|${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}|${b.title}`; })));
    if (!phone) show('V palette cell', await rowByName(p, 'Fuji').evaluate((tr) => { const box = tr.querySelector('[role="group"]'); const cb = getComputedStyle(box); const r = box.getBoundingClientRect(); return { box: `${cb.display}|gap ${cb.gap}|wrap ${cb.flexWrap}|maxw ${cb.maxWidth}|${Math.round(r.width)}x${Math.round(r.height)}`, swatches: [...box.querySelectorAll('button')].map((s) => { const c = getComputedStyle(s); return `${s.title}|${s.offsetWidth}x${s.offsetHeight}|${c.borderRadius}|${c.cursor}${c.boxShadow !== 'none' ? `|${c.boxShadow}` : ''}`; }) }; }));
    if (phone) show('V card style', await p.evaluate(() => { const c = [...document.querySelectorAll('main ul[aria-label] > li')].find((li) => li.getClientRects().length); const cs = getComputedStyle(c); return { pad: cs.padding, border: cs.borderTopColor, buttons: [...c.querySelectorAll('button, [role="switch"]')].map((b) => `${b.innerText || b.getAttribute('aria-label')}|${b.offsetWidth}x${b.offsetHeight}`) }; }));
    await pickFarm(p, 'Şamaxı Bağı');
    show('V Şamaxı rows', { head: (await view(p)).head, rows: await rowsOf(p) });
  }

  if (on('palette') && !phone) {
    const p = await openVarieties();
    const pick = async (row, hex, tag) => { await clearToasts(p); await rowByName(p, row).getByRole('button', { name: hex, exact: true }).click(); await wait(p, 600); show(tag, { toast: await toasts(p), ring: (await rowsOf(p)).find((r) => r.startsWith(`${row} `)) }); };
    await pick('Fuji', '#7c3aed', 'P Fuji → #7c3aed');
    await pick('Fuji', '#7c3aed', 'P Fuji same colour again');
    await pick('Golden Delicious', '#ef4444', 'P Golden Delicious → #ef4444');
    await clearToasts(p); await rowByName(p, 'Gala').getByRole('button', { name: '#2563eb', exact: true }).dblclick(); await wait(p, 600);
    show('P Gala double click', { toast: await toasts(p), ring: (await rowsOf(p)).find((r) => r.startsWith('Gala ')) });
    await pickFarm(p, 'Şamaxı Bağı');
    show('P Şamaxı Golden Delicious ring (one colour per name)', (await rowsOf(p)).find((r) => r.startsWith('Golden Delicious ')));
  }

  if (on('readers')) {
    // R-2 / R-3: the land list band (VarietyBand) and the planting strip read the variety colour from their own
    // endpoints; read them first (cached), pick Fuji #7c3aed in the registry, come back without a reload.
    const purple = (p) => p.evaluate(() => [...document.querySelectorAll('main [style*="background"]')].filter((e) => e.getClientRects().length && /124, 58, 237/.test(e.getAttribute('style'))).length);
    const p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
    await wait(p, 1200);
    show('X Kvartallar purple segments before', await purple(p));
    await navTo(p, '/registry'); await tab(p, 'varieties');
    if (!phone) { await rowByName(p, 'Fuji').getByRole('button', { name: '#7c3aed', exact: true }).click(); await wait(p, 700); }
    await navTo(p, '/orchards'); await wait(p, 1000);
    show('X Kvartallar purple segments after the Fuji pick', await purple(p));
    await navTo(p, '/registry'); await tab(p, 'varieties');
    const sw = (phone ? cardByName(p, 'Gala') : rowByName(p, 'Gala')).getByRole('switch');
    await sw.click(); await wait(p, 300); if (await modal(p)) { await btnInModal(p, 'Deaktiv et').click(); await wait(p, 700); }
    await navTo(p, '/plantings'); await wait(p, 800);
    await p.getByRole('button', { name: 'Yeni əkmə' }).first().click(); await wait(p, 800);
    const sel = dlg(p).getByLabel(/^Sort/).first();
    await sel.click().catch(() => {}); await wait(p, 300);
    show('X drawer sort options after Gala off', await p.evaluate(() => [...document.querySelectorAll('[role="listbox"] [role="option"]')].map((o) => o.textContent)));
  }

  if (on('drawer')) {
    // Q275 a: «Golden Delicious» typed in «Digər sort…» on Alma is the base sort «Golden»; the planting is written with it.
    const p = await openApp(browser, '/plantings', width, 900, 'sahib@shoomla.az');
    await wait(p, 1200);
    const count = () => p.evaluate(() => (document.querySelector('main').innerText.match(/Golden/g) ?? []).length);
    show('D «Golden» on the plantings page before', await count());
    await p.getByRole('button', { name: 'Yeni əkmə' }).first().click(); await wait(p, 800);
    const pickIn = async (label, option) => { await dlg(p).getByLabel(label).first().click(); await wait(p, 300); await p.getByRole('option', { name: option, exact: true }).click(); await wait(p, 400); };
    await pickIn(/^Kvartal/, 'Alma bağı · 3-cü kvartal');
    await pickIn(/^Məhsul/, 'Alma');
    await pickIn(/^Sort\s*\*?$/, 'Digər sort…');
    await dlg(p).getByPlaceholder('Sortun adını yazın — məs. Qırmızı Gala').fill('Golden Delicious');
    await dlg(p).getByLabel('başlanğıc', { exact: true }).fill('43');
    await dlg(p).getByLabel('son', { exact: true }).fill('44');
    await dlg(p).getByLabel('ağac/cərgə', { exact: true }).fill('5'); await wait(p, 900);
    show('D drawer box', await dlg(p).evaluate((e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.width)}x${Math.round(b.height)}`; }));
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Əkməni yarat' }).click(); await wait(p, 1500);
    show('D after save', { open: Boolean(await modal(p)), error: (await modal(p))?.error ?? null, toast: await toasts(p) });
    show('D «Golden» on the plantings page after', await count());
    await navTo(p, '/registry'); await tab(p, 'varieties');
    show('D registry rows / cards with «Golden»', await p.evaluate(() => [...document.querySelectorAll('main table tbody tr, main ul[aria-label] > li')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /Golden/.test(t))));
  }

  if (on('add')) {
    const p = await openVarieties();
    await header(p).click(); await wait(p, 300);
    show('A open', await modal(p));
    for (const v of ['', 'Q', ' Q ', 'Qı', '   ']) { await dlg(p).getByLabel(/^Sort adı/).fill(v); await wait(p, 150); show(`A name «${v}»`, (await modal(p)).buttons[0]); }
    await dlg(p).getByLabel(/^Sort adı/).focus(); for (let i = 0; i < 3; i += 1) await p.keyboard.press('Tab');
    show('A Tab x3 focus', await p.evaluate(() => `${document.activeElement.tagName}|${document.activeElement.placeholder ?? ''}`));
    await p.keyboard.press('Escape'); await wait(p, 200); show('A Escape open', Boolean(await modal(p)));
    if (await modal(p)) { await p.mouse.click(5, 5); await wait(p, 200); show('A outside click open', Boolean(await modal(p))); }
    if (await modal(p)) await closeModal(p);
    for (const [n, pr] of [['golden delicious', 'Alma'], ['GOLDEN-DELICIOUS', 'Alma'], ['Golden', 'Alma'], ['gulöyşe', 'Nar'], ['Fuji', 'Alma']]) { await addSort(p, { name: n, product: pr }); await after(p, `A dup «${n}» on ${pr}`); if (await modal(p)) await closeModal(p); }
    await addSort(p, { name: 'Fuji', product: 'Armud' }); await after(p, 'A «Fuji» on Armud');
    await addSort(p, { name: 'fuji', product: 'Armud' }); await after(p, 'A «fuji» on Armud again'); if (await modal(p)) await closeModal(p);
    await addSort(p, { name: 'Konfrans', product: 'Şaftalı' }); await after(p, 'A «Konfrans» on Şaftalı');
    await addSort(p, { name: 'Gala', product: 'Fındıq' }); await after(p, 'A «Gala» on Fındıq');
    await addSort(p, { name: '  Qızıl Əhmədi  ', product: 'Alma', ripen: '  Payız ', keep: '4,5' }); await after(p, 'A valid «  Qızıl Əhmədi  » ripen «  Payız » keep «4,5»');
    await addSort(p, { name: 'Sarı Aport', product: 'Alma', keep: '-3', dbl: true }); await after(p, 'A «Sarı Aport» keep «-3» double click', { overlay: (await modal(p))?.text?.slice(0, 3) });
    if (await modal(p)) await p.keyboard.press('Escape');
    await tab(p, 'products');
    show('A Məhsullar Sortlar after adds', (await p.evaluate(() => [...document.querySelectorAll('main table tbody tr')].slice(0, 5).map((tr) => [...tr.querySelectorAll('td')].slice(0, 4).map((td) => td.innerText.trim()).join(' ¦ ')))));
  }

  if (on('base')) {
    const p = await openVarieties();
    await openEdit(p, 'Golden Delicious');
    show('B modal', await modal(p));
    await dlg(p).getByLabel(/^Yetişmə/).fill('Qış'); await dlg(p).getByLabel(/^Saxlama/).fill('');
    await save(p);
    show('B save ripen «Qış», keep empty', { toast: await toasts(p), row: (await rowsOf(p)).find((r) => r.startsWith('Golden Delicious ')) });
    await openDetail(p, 'Golden Delicious');
    show('B detail after override', (await modal(p))?.text); await p.keyboard.press('Escape'); await closeModal(p);
    await pickFarm(p, 'Şamaxı Bağı');
    show('B Şamaxı row', (await rowsOf(p)).find((r) => r.startsWith('Golden Delicious ')));
    await pickFarm(p, 'Quba Bağı');
    await openEdit(p, 'Golden Delicious'); show('B modal prefilled', (await modal(p)).fields);
    await dlg(p).getByLabel(/^Yetişmə/).fill('Payız'); await dlg(p).getByLabel(/^Saxlama/).fill('6-8');
    await save(p);
    show('B back to the seed values', { toast: await toasts(p), row: (await rowsOf(p)).find((r) => r.startsWith('Golden Delicious ')) });
    await openEdit(p, 'Rozblov'); await dlg(p).getByLabel(/^Saxlama/).fill('2'); await save(p);
    show('B Rozblov keep «2» (seed «—»)', { toast: await toasts(p), row: (await rowsOf(p)).find((r) => r.startsWith('Rozblov ')) });
    await openEdit(p, 'Rozblov'); await save(p);
    show('B Rozblov save again unchanged', { toast: await toasts(p) });
  }

  if (on('user')) {
    const p = await openVarieties();
    await addSort(p, { name: 'QA-Aport', product: 'Alma', ripen: 'Payız', keep: '3-4' });
    show('U rows', (await rowsOf(p)).filter((r) => !BASE.test(r)));
    await openEdit(p, 'QA-Aport'); show('U modal', await modal(p));
    await dlg(p).getByLabel(/^Sort adı/).fill('Fuji'); await save(p);
    show('U rename onto «Fuji»', { open: Boolean(await modal(p)), error: (await modal(p))?.error, toast: await toasts(p) });
    await dlg(p).getByLabel(/^Sort adı/).fill('QA-Aport2'); await dlg(p).getByLabel(/^Məhsul/).selectOption({ label: 'Armud' });
    await save(p);
    show('U rename + product', { toast: await toasts(p), rows: (await rowsOf(p)).filter((r) => /QA-Aport/.test(r)) });
    await openEdit(p, 'QA-Aport2'); await btnInModal(p, 'Sil').click(); await wait(p, 700);
    show('U delete dialog (free)', await modal(p));
    await clearToasts(p); await btnInModal(p, 'Sil').click(); await wait(p, 600);
    show('U delete confirm', { toast: await toasts(p), rows: (await rowsOf(p)).filter((x) => /QA-/.test(x)) });
    await addSort(p, { name: 'QA-Used', product: 'Alma' });
    await blockedImpact(p);
    await openEdit(p, 'QA-Used'); await btnInModal(p, 'Sil').click(); await wait(p, 700);
    show('U delete dialog (used, override)', await modal(p));
  }

  if (on('switch')) {
    const p = await openVarieties();
    await clearToasts(p);
    const sw = (n) => (phone ? cardByName(p, n) : rowByName(p, n)).getByRole('switch');
    await sw('Golden Delicious').click(); await wait(p, 300);
    const confirm = (await modal(p))?.text ?? null;
    if (confirm) { await btnInModal(p, 'Deaktiv et').click(); await wait(p, 700); }
    show('W Golden Delicious off (Quba)', { confirm, toast: await toasts(p), row: (await rowsOf(p)).find((r) => r.includes('Golden Delicious')), card: (await view(p)).cards.find((c) => c.includes('Golden Delicious')) });
    await sw('Fuji').click(); await wait(p, 300); if (await modal(p)) { await btnInModal(p, 'Deaktiv et').click(); await wait(p, 700); }
    await tab(p, 'products');
    show('W Quba Məhsullar Alma', await p.evaluate(() => [...document.querySelectorAll('main table tbody tr')][0]?.innerText.replace(/\s+/g, ' ')));
    await pickFarm(p, 'Şamaxı Bağı');
    show('W Şamaxı Məhsullar Alma (no leak)', await p.evaluate(() => [...document.querySelectorAll('main table tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ')).find((t) => t.startsWith('Alma'))));
  }

  if (on('detail')) {
    const p = await openVarieties();
    for (const n of ['Fuji', 'Golden Delicious', 'Konfrans']) {
      await openDetail(p, n);
      show(`T detail «${n}»`, await modal(p));
      await p.keyboard.press('Escape'); await wait(p, 200); show(`T «${n}» Escape open`, Boolean(await modal(p)));
      if (await modal(p)) { await p.mouse.click(5, 5); await wait(p, 200); show(`T «${n}» outside open`, Boolean(await modal(p))); }
      if (await modal(p)) { await dlg(p).getByRole('button', { name: /Bağla|Close/ }).first().click(); await wait(p, 300); }
    }
    await openDetail(p, 'Fuji');
    await btnInModal(p, 'Redaktə et').click(); await wait(p, 400);
    show('T detail Fuji → Redaktə et', (await modal(p))?.text);
  }

  if (on('allfarms')) {
    const p = await openVarieties('teskilat@shoomla.az', 'Bütün bağlar');
    const v = await view(p);
    show('F view', { head: v.head, th: v.th, rows: v.rows, cards: v.cards.slice(0, 3), primary: v.primary });
    await openDetail(p, 'Fuji');
    show('F detail Fuji', await modal(p));
  }

  if (on('ro')) {
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az']) {
      const p = await openVarieties(email);
      show(`R ${email}`, { v: await view(p, 3) });
      await openDetail(p, 'Fuji'); show(`R ${email} detail Fuji`, await modal(p));
    }
  }
} finally {
  await browser.close();
}
