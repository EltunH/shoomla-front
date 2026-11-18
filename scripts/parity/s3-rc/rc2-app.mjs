// Group RC slice RC2 («İtki səbəbləri», registry tab `losses`), app side (MSW mock, `npx vite` on 5173). Counterpart of
// rc2-proto.mjs: the same parts and tags, the same measures (rows as «cell/cell|op=..|status/action», modal geometry,
// texts, toasts), app selectors. Parts: list, add, edit, switch (incl. the tree-loss reason list, the reader), warn (a
// reason typed in the tree-loss dialog joins the tab; its delete dialog counts the record), allfarms, roles, readers
// (the tree-loss dialog list after a switch / rename / delete, at any width). Each part logs in on a fresh context;
// inside a part only clicks, no goto (a reload resets the MSW data). Answer-dependent rows differ on purpose: the
// switch-off confirm (owner rule), the 409 field error instead of a toast (Q215 a), off reasons caught (Q211 a), a
// case-only rename saved (Q212 a), «Bütün bağlar» view only (Q200 a).
// Usage: node scripts/parity/s3-rc/rc2-app.mjs [width=1280] [part=all]
//   (APP_URL overrides http://localhost:5173; outputs saved by the caller as out/rc2-app-{width}-{part}.txt)
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const phone = width < 768;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();

/** The list in the prototype script's shape: head, banners, columns, rows (cells by kind), phone cards. */
const view = (p, nRows = 30) => p.evaluate((nRows) => {
  const main = document.querySelector('main');
  const st = (e, ks) => { if (!e) return null; const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; for (const k of ks) o[k] = c[k]; return o; };
  const visible = (e) => e && e.getClientRects().length > 0;
  const table = main.querySelector('table');
  const kind = (td) => { const sw = td.querySelector('[role="switch"]'); const b = td.querySelector('button'); if (sw) return `btn[${sw.title}|${getComputedStyle(sw).backgroundColor}|${sw.offsetWidth}x${sw.offsetHeight}]`; if (b && !b.innerText.trim()) return `btn[${b.title}|${getComputedStyle(b).backgroundColor}|${b.offsetWidth}x${b.offsetHeight}]`; return td.innerText.trim(); };
  const rows = visible(table) ? [...table.querySelectorAll('tbody tr')] : [];
  const search = main.querySelector('input[type="search"]');
  const cards = [...main.querySelectorAll('ul[aria-label] > li')].filter(visible);
  return {
    head: [main.querySelector('h1')?.innerText, main.querySelector('h1')?.nextElementSibling?.innerText],
    banners: [...main.querySelectorAll('div')].filter((d) => /yalnız baxış|rolunuz|Rolunuz/.test(d.innerText) && d.children.length <= 3 && d.innerText.length < 260).map((d) => d.innerText.trim()).filter((v, i, a) => a.indexOf(v) === i).slice(0, 2),
    search: search ? st(search, ['fontSize', 'color', 'borderTopColor', 'borderRadius', 'padding']) : null,
    searchPh: search?.placeholder ?? null,
    th: visible(table) ? [...table.querySelectorAll('th')].map((t) => `${t.innerText.trim()}|${getComputedStyle(t.querySelector('button') ?? t).cursor}`) : [],
    thStyle: visible(table) ? st(table.querySelector('th'), ['fontSize', 'fontWeight', 'color', 'textTransform', 'letterSpacing', 'padding', 'backgroundColor']) : null,
    rowCount: rows.length,
    rows: rows.slice(0, nRows).map((r) => ({ op: getComputedStyle(r).opacity, cells: [...r.querySelectorAll('td')].map(kind) })),
    td0: rows[0] ? st(rows[0].querySelector('td'), ['fontSize', 'fontWeight', 'color', 'padding', 'cursor']) : null,
    td1: rows[0] && rows[0].querySelectorAll('td')[1] ? st(rows[0].querySelectorAll('td')[1], ['fontSize', 'fontWeight', 'color', 'padding', 'cursor']) : null,
    cardCount: cards.length,
    cards: cards.slice(0, nRows).map((c) => ({ text: c.innerText.replace(/\n+/g, ' | '), op: getComputedStyle(c).opacity, w: Math.round(c.getBoundingClientRect().width), h: Math.round(c.getBoundingClientRect().height) })),
    hScroll: document.documentElement.scrollWidth > window.innerWidth,
  };
}, nRows);
const names = async (p) => { const v = await view(p, 30); return !phone ? v.rows.map((r) => `${r.cells.slice(0, 2).join('/')}|op=${r.op}|${r.cells.slice(2).join('/')}`) : v.cards.map((c) => `${c.text}|op=${c.op}`); };

const modal = (p) => p.evaluate(() => {
  const card = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter((e) => e.getClientRects().length).at(-1);
  if (!card) return null;
  const r = card.getBoundingClientRect(); const cc = getComputedStyle(card);
  return {
    z: getComputedStyle(card.parentElement).zIndex,
    box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
    card: { radius: cc.borderRadius, padding: cc.padding, bg: cc.backgroundColor },
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    fields: [...card.querySelectorAll('input, select, textarea')].map((i) => { const c = getComputedStyle(i); const rr = i.getBoundingClientRect(); return `${i.type || 'textarea'}=${i.value}|ph=${i.placeholder}|max=${i.maxLength}|${Math.round(rr.width)}x${Math.round(rr.height)}|${c.fontSize}|${c.borderTopColor}|${c.borderRadius}|${c.padding}`; }),
    buttons: [...card.querySelectorAll('button')].map((b) => { const c = getComputedStyle(b); const rr = b.getBoundingClientRect(); return `${b.innerText.trim() || b.title || b.getAttribute('aria-label') || '(icon)'}|${c.backgroundColor}|${c.color}|${c.cursor}|${Math.round(rr.width)}x${Math.round(rr.height)}|${c.fontSize}/${c.fontWeight}|${c.borderTopColor}|${c.borderRadius}|${c.padding}|disabled=${b.disabled}`; }),
  };
});
const modalTexts = (p) => p.evaluate(() => {
  const card = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter((e) => e.getClientRects().length).at(-1);
  if (!card) return null;
  const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  return [...card.querySelectorAll('*')].filter((e) => own(e) && e.tagName !== 'BUTTON' && e.tagName !== 'OPTION').map((e) => { const c = getComputedStyle(e); return `${[...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ')}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.backgroundColor}|${c.lineHeight}`; });
});
const toasts = (p) => p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
const sleepToast = (p) => p.evaluate(() => document.querySelectorAll('[data-toaster] > *').forEach((t) => t.click())).then(() => wait(p, 400));
const dlg = (p) => p.locator('[role="dialog"], [role="alertdialog"]').last();
const btnInModal = (p, text) => dlg(p).getByRole('button', { name: text, exact: true });
const header = (p) => p.locator('main').getByRole('button', { name: 'Yeni səbəb', exact: true });
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rowByName = (p, name) => p.locator('main table tbody tr').filter({ has: p.locator('td:first-child', { hasText: new RegExp(`^${esc(name)}$`) }) }).first();
const cardByName = (p, name) => p.locator('main ul[aria-label] > li').filter({ has: p.locator('span:first-child', { hasText: new RegExp(`^${esc(name)}$`) }) }).first();
const fieldError = (p) => dlg(p).locator('[id$="-error"]').allInnerTexts().catch(() => []);
const closeModal = async (p) => { const b = btnInModal(p, 'Ləğv et'); if (await b.count()) await b.click(); else await p.keyboard.press('Escape'); await wait(p); };

/** Desktop: the sidebar; phone: the menu, then the link. */
async function navTo(p, href) {
  if (phone) { await p.getByRole('button', { name: 'Menyunu aç' }).click(); await wait(p, 400); }
  await p.locator(`nav a[href="${href}"]:visible`).first().click();
  await wait(p, 800);
}
async function tab(p, segment) {
  if (phone) await p.locator('#registry-section').selectOption(segment);
  else await p.locator(`nav a[href="/registry/${segment}"]`).click();
  await wait(p, 600);
}
async function pickFarm(p, name) {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 800);
}
async function openLosses(email = 'sahib@shoomla.az') {
  const p = await openApp(browser, '/registry/customers', width, 900, email);
  await wait(p, 600);
  await tab(p, 'losses');
  return p;
}
async function add(p, name) {
  if (!(await modal(p))) { await header(p).click(); await wait(p, 300); }
  await dlg(p).locator('input').first().fill(name); await wait(p, 150);
  await btnInModal(p, 'Əlavə et').click(); await wait(p, 500);
  return { open: Boolean(await modal(p)), error: await fieldError(p), toast: await toasts(p), rows: await names(p) };
}
const openEdit = async (p, n) => {
  if (!phone) await rowByName(p, n).locator('button[title="Redaktə et"]').click();
  else await cardByName(p, n).getByRole('button', { name: 'Redaktə', exact: true }).click();
  await wait(p, 400);
};
const switchOf = (p, n) => (phone ? cardByName(p, n) : rowByName(p, n)).getByRole('switch');
/** Switch a row off through the app's confirm (owner rule 2026-10-29), or on in one click. */
async function toggle(p, n) {
  await switchOf(p, n).click(); await wait(p, 400);
  const confirm = (await modal(p))?.text ?? null;
  if (confirm) { await btnInModal(p, 'Deaktiv et').click(); await wait(p, 600); }
  return { confirm, toast: await toasts(p), title: await switchOf(p, n).getAttribute('title') };
}

/** The tree-loss dialog reason list (Əkmələr › 1-ci kvartal › Fuji › «İtki / köçür»), then back to Reyestr › losses. */
async function lossReasons(p, typeCustom = null) {
  await navTo(p, '/plantings');
  const kv = p.getByRole('button', { name: '1-ci kvartal' }).first();
  if (await kv.count()) { await kv.click(); await wait(p, 800); }
  const lossBtn = p.getByRole('button', { name: 'İtki / köçür' }).first();
  if (!(await lossBtn.isVisible().catch(() => false))) { await p.getByRole('button', { name: /Fuji/ }).first().click(); await wait(p, 500); }
  await lossBtn.click(); await wait(p, 600);
  const m = p.getByRole('dialog', { name: 'Ağac itkisi / köçürmə' });
  const sel = m.getByLabel('Səbəb', { exact: true });
  await wait(p, 400);
  const opts = await sel.evaluate((s) => [...s.options].map((o) => o.text));
  const value = await sel.inputValue();
  let saved = null;
  if (typeCustom) {
    await m.getByLabel(/İtən ağac sayı/).fill('1');
    await sel.selectOption({ label: '+ Başqa səbəb…' }); await wait(p, 300);
    await m.getByPlaceholder(/Səbəbi yazın/).fill(typeCustom); await wait(p, 200);
    await m.getByRole('button', { name: 'İtkini qeyd et' }).click(); await wait(p, 800);
    saved = { open: await m.count(), toast: await toasts(p) };
    await sleepToast(p);
  } else {
    await m.getByRole('button', { name: 'İmtina' }).click(); await wait(p, 300);
  }
  await navTo(p, '/registry');
  await tab(p, 'losses');
  return { opts, value, saved };
}

try {
  if (on('list')) {
    const p = await openLosses();
    const v = await view(p, 30);
    show('L view', v);
    show('L primary', await header(p).innerText());
    if (!phone) {
      await rowByName(p, 'Quruma').locator('td').first().click(); await wait(p, 300);
      show('L row click → modal', await modal(p));
      show('L Quruma cells', await rowByName(p, 'Quruma').evaluate((r) => [...r.querySelectorAll('td')].map((td) => `${td.innerText.trim()}|${getComputedStyle(td).cursor}|${getComputedStyle(td).color}|${getComputedStyle(td).fontWeight}`)));
      show('L row height', await rowByName(p, 'Quruma').evaluate((r) => Math.round(r.getBoundingClientRect().height)));
    } else {
      await cardByName(p, 'Quruma').click(); await wait(p, 300);
      show('L card click → modal', await modal(p));
    }
  }

  if (on('add')) {
    const p = await openLosses();
    await header(p).click(); await wait(p, 400);
    show('A open', await modal(p));
    show('A texts', await modalTexts(p));
    const name = dlg(p).locator('input').first();
    for (const n of ['', 'D', 'Do', '  D  ', '12', '0', '1,5']) {
      await name.fill(n); await wait(p, 150);
      show(`A gate «${n}»`, (await modal(p))?.buttons.find((b) => /^Əlavə et/.test(b)));
    }
    await name.fill(''); await btnInModal(p, 'Əlavə et').click({ force: true }).catch(() => {}); await wait(p, 300);
    show('A grey click', { open: Boolean(await modal(p)), toast: await toasts(p) });
    await p.keyboard.press('Escape'); await wait(p, 200);
    show('A after Escape open', Boolean(await modal(p)));
    if (await modal(p)) { await p.mouse.click(5, 5); await wait(p, 200); show('A after outside click open', Boolean(await modal(p))); }
    for (const n of ['quruma', 'QURUMA', ' Quruma ', 'Quruma.', 'Şaxta/dolu', 'saxta dolu', 'Mexaniki-zədə']) {
      show(`A dup «${n}»`, await add(p, n));
    }
    await closeModal(p);
    show('A valid «Dolu test»', await add(p, 'Dolu test'));
    await sleepToast(p);
    show('A same again «Dolu test»', await add(p, 'Dolu test'));
    show('A case variant «DOLU TEST»', await add(p, 'DOLU TEST'));
    await closeModal(p);
    show('A trimmed «  Su basması  »', await add(p, '  Su basması  '));
    await sleepToast(p);
    await header(p).click(); await wait(p, 300);
    await dlg(p).locator('input').first().fill('Külək');
    const before = (await names(p)).length;
    await btnInModal(p, 'Əlavə et').dblclick(); await wait(p, 600);
    show('A double click', { open: Boolean(await modal(p)), toast: await toasts(p), before, after: (await names(p)).length });
  }

  if (on('edit')) {
    const p = await openLosses();
    await add(p, 'Dolu test'); await sleepToast(p);
    await add(p, 'Külək'); await sleepToast(p);
    await openEdit(p, 'Dolu test');
    show('E open', await modal(p));
    show('E texts', await modalTexts(p));
    await btnInModal(p, 'Yadda saxla').click(); await wait(p, 500);
    show('E same value save', { open: Boolean(await modal(p)), toast: await toasts(p), rows: await names(p) });
    await sleepToast(p);
    await openEdit(p, 'Dolu test');
    await dlg(p).locator('input').first().fill(''); await wait(p, 150);
    show('E emptied', (await modal(p))?.buttons.find((b) => /^Yadda saxla/.test(b)));
    for (const n of ['quruma', 'külək', 'DOLU TEST', 'Dolu testi']) {
      if (!(await modal(p))) await openEdit(p, n === 'Dolu testi' ? 'DOLU TEST' : 'Dolu test');
      await dlg(p).locator('input').first().fill(n); await wait(p, 150);
      await btnInModal(p, 'Yadda saxla').click(); await wait(p, 500);
      show(`E rename → «${n}»`, { open: Boolean(await modal(p)), error: await fieldError(p), toast: await toasts(p), rows: await names(p) });
      await sleepToast(p);
    }
    if (await modal(p)) await closeModal(p);
    await openEdit(p, 'Dolu testi');
    await btnInModal(p, 'Sil').click(); await wait(p, 500);
    show('E delete free', await modal(p));
    show('E delete texts', await modalTexts(p));
    await p.keyboard.press('Escape'); await wait(p, 200);
    show('E delete after Escape open', Boolean(await modal(p)));
    await btnInModal(p, 'Sil').click(); await wait(p, 600);
    show('E delete confirm', { open: Boolean(await modal(p)), toast: await toasts(p), rows: await names(p) });
  }

  if (on('switch')) {
    const p = await openLosses();
    show('W reasons before', (await lossReasons(p)).opts);
    show('W Quruma off', { ...(await toggle(p, 'Quruma')), rows: await names(p) });
    await sleepToast(p);
    show('W reasons with Quruma off', await lossReasons(p));
    await add(p, 'Dolu test'); await sleepToast(p);
    await toggle(p, 'Dolu test'); await sleepToast(p);
    show('W add same name while off', await add(p, 'Dolu test'));
    show('W add case variant while off', await add(p, 'dolu test'));
    if (await modal(p)) await closeModal(p);
    show('W reasons with Dolu test off', (await lossReasons(p)).opts);
    show('W Quruma on', { ...(await toggle(p, 'Quruma')), rows: await names(p) });
    await sleepToast(p);
    await switchOf(p, 'Quruma').dblclick(); await wait(p, 600);
    show('W double click switch', { toast: await toasts(p), confirm: (await modal(p))?.text?.[0] ?? null });
    if (await modal(p)) await closeModal(p);
    await pickFarm(p, 'Bütün bağlar'); await tab(p, 'losses');
    show('W all farms rows (view only, Q200 a)', await names(p));
    await pickFarm(p, 'Şamaxı Bağı'); await tab(p, 'losses');
    show('W Şamaxı rows (Quba switches do not reach it, Q210 a)', await names(p));
  }

  if (on('warn')) {
    const p = await openLosses();
    const r = await lossReasons(p, 'Su basması test');
    show('X custom reason saved', r);
    show('X losses rows', await names(p));
    show('X reasons now', (await lossReasons(p)).opts);
    await openEdit(p, 'Su basması test');
    await btnInModal(p, 'Sil').click(); await wait(p, 500);
    show('X delete warn', await modal(p));
    show('X delete warn texts', await modalTexts(p));
    await btnInModal(p, 'Sil').click(); await wait(p, 600);
    show('X delete confirm', { open: Boolean(await modal(p)), toast: await toasts(p), rows: await names(p) });
    await sleepToast(p);
    show('X reasons after delete', (await lossReasons(p)).opts);
  }

  if (on('allfarms')) {
    const p = await openLosses();
    await add(p, 'Dolu test'); await sleepToast(p);
    await pickFarm(p, 'Şamaxı Bağı'); await tab(p, 'losses');
    show('F Şamaxı rows', await names(p));
    await add(p, 'Şamaxı səbəbi'); await sleepToast(p);
    await pickFarm(p, 'Bütün bağlar'); await tab(p, 'losses');
    const v = await view(p, 30);
    show('F all farms view', { head: v.head, banners: v.banners, th: v.th, rows: await names(p) });
    show('F + present', await header(p).count());
    show('F switch present', await p.locator('main [role="switch"]').count());
    show('F pencil present', await p.locator('main button[title="Redaktə et"], main ul[aria-label] button').count());
  }

  if (on('roles')) {
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az']) {
      const p = await openLosses(email);
      const v = await view(p, 10);
      show(`R ${email}`, { th: v.th, rows: v.rows, cards: v.cards, banners: v.banners, primary: await header(p).count() });
      await p.context().close();
    }
  }

  if (on('readers')) {
    // The tree-loss list at this width after a catalogue switch, rename and delete (P:13606-13611).
    const p = await openLosses();
    await add(p, 'Külək'); await sleepToast(p);
    await toggle(p, 'Mexaniki zədə'); await sleepToast(p);
    await openEdit(p, 'Külək');
    await dlg(p).locator('input').first().fill('Külək 2');
    await btnInModal(p, 'Yadda saxla').click(); await wait(p, 500); await sleepToast(p);
    show('READER after off «Mexaniki zədə» + rename «Külək 2»', await lossReasons(p));
    await openEdit(p, 'Külək 2');
    await btnInModal(p, 'Sil').click(); await wait(p, 500);
    await btnInModal(p, 'Sil').click(); await wait(p, 600); await sleepToast(p);
    show('READER after delete «Külək 2»', (await lossReasons(p)).opts);
  }
} finally {
  await browser.close();
}
