// Gate BG1a round 1, checker D: app «Reyestr › Materiallar» (MSW mock). One fresh context per part.
// Usage: node scripts/parity/gates/bg1a/D-mat-app.mjs [width=1280] [part=all]
// Parts: table, add, numbers, dup, edit, detail, delete, cascade, roles, allfarms
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (n) => part === 'all' || part === n;
const phone = width < 768;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();

const view = (p) => p.evaluate(() => {
  const main = document.querySelector('main');
  const table = main.querySelector('table');
  const kind = (td, i) => {
    const sw = td.querySelector('[role="switch"]');
    if (sw) return `switch(${sw.getAttribute('aria-checked')}${sw.disabled ? ',disabled' : ''})`;
    const b = [...td.querySelectorAll('button')];
    if (b.length && i > 0) return b.map((x) => x.innerText.trim() || x.getAttribute('aria-label')).join('+');
    return td.innerText.trim();
  };
  const rows = table ? [...table.querySelectorAll('tbody tr')] : [];
  return {
    h1: [main.querySelector('h1')?.innerText, main.querySelector('h1')?.nextElementSibling?.innerText],
    th: table ? [...table.querySelectorAll('th')].map((t) => t.innerText.trim()) : [],
    rows: rows.map((tr) => `${getComputedStyle(tr).opacity !== '1' ? `[op ${getComputedStyle(tr).opacity}] ` : ''}${[...tr.querySelectorAll('td')].map(kind).join(' ¦ ')}`),
    cards: [...main.querySelectorAll('ul[aria-label] > li')].map((li) => `${Math.round(li.getBoundingClientRect().width)}x${Math.round(li.getBoundingClientRect().height)} ${li.innerText.split('\n').map((t) => t.trim()).filter(Boolean).join(' | ')}`),
    buttons: [...main.querySelectorAll('button')].map((b) => b.innerText.trim()).filter((t) => /Yeni|İmport|İxrac/.test(t)),
    banner: [...main.querySelectorAll('[role="status"], [role="note"]')].map((e) => e.innerText.trim()).slice(0, 3),
    hScroll: document.documentElement.scrollWidth > window.innerWidth,
  };
});
const modal = (p) => p.evaluate(() => {
  const card = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter((e) => e.getClientRects().length).at(-1);
  if (!card) return null;
  const b = card.getBoundingClientRect();
  return {
    box: `${Math.round(b.width)}x${Math.round(b.height)}`,
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    fields: [...card.querySelectorAll('input, select')].map((i) => (i.tagName === 'SELECT' ? `select=${i.selectedOptions[0]?.text}[${[...i.options].map((o) => o.text).join('/')}]` : `${i.type}|${i.inputMode}=${i.value}|${i.placeholder}`)),
    buttons: [...card.querySelectorAll('button')].filter((x) => x.innerText.trim()).map((x) => `${x.innerText.trim()}|${getComputedStyle(x).backgroundColor}|${x.disabled ? 'disabled' : 'on'}`),
  };
});
const toasts = (p) => p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
const clearToasts = (p) => p.evaluate(() => document.querySelectorAll('[data-toaster] > *').forEach((t) => t.click())).then(() => wait(p, 300));
const dlg = (p) => p.locator('[role="dialog"], [role="alertdialog"]').last();
const field = (p, label) => dlg(p).getByLabel(label).first();
const save = (p) => dlg(p).getByRole('button', { name: /^(Əlavə et|Yadda saxla)$/ });
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rowByName = (p, name) => p.locator('main table tbody tr').filter({ has: p.locator('td:first-child', { hasText: new RegExp(`^${esc(name)}$`) }) }).first();
const act = async (p, fn, ms = 800) => { await clearToasts(p); await fn(); await wait(p, ms); return toasts(p); };
const after = async (p, tag) => show(tag, { modal: await modal(p), toast: await toasts(p) });
const closeAll = async (p) => { for (let i = 0; i < 3 && (await modal(p)); i += 1) { const b = dlg(p).getByRole('button', { name: 'Ləğv et', exact: true }); if (await b.count()) await b.click(); else await p.keyboard.press('Escape'); await wait(p); } };
const reqs = [];

async function openMaterials(email = 'sahib@shoomla.az', farm = null) {
  const p = await openApp(browser, '/registry/customers', width, 900, email);
  p.on('request', (r) => { if (/\/v1\/(materials\/catalog|units)/.test(r.url()) && r.method() !== 'GET') reqs.push(`${r.method()} ${r.url().replace(/.*\/v1/, '')} ${r.postData() ?? ''}`); });
  await wait(p, 600);
  if (farm) {
    await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
    await p.getByText(farm, { exact: true }).last().click();
    await wait(p, 900);
  }
  if (phone) await p.locator('#registry-section').selectOption('materials');
  else await p.locator('nav a[href="/registry/materials"]').click();
  await wait(p, 1000);
  return p;
}
const openAdd = async (p) => { await p.locator('main').getByRole('button', { name: 'Yeni material', exact: true }).click(); await wait(p, 600); };
const openEdit = async (p, name) => { await rowByName(p, name).getByRole('button', { name: `Redaktə et: ${name}` }).click(); await wait(p, 600); };
const openDetail = async (p, name) => {
  if (phone) await p.locator('main ul[aria-label] > li').filter({ hasText: new RegExp(`^${esc(name)}`) }).first().click();
  else await rowByName(p, name).locator('td').first().click();
  await wait(p, 700);
};

try {
  if (on('table')) {
    const p = await openMaterials();
    show('T view', await view(p));
    if (!phone) {
      show('T name cell', await rowByName(p, 'Anker').locator('td').first().evaluate((e) => { const t = e.querySelector('button') ?? e; const c = getComputedStyle(t); return [c.fontSize, c.fontWeight, c.color, c.cursor]; }));
      await clearToasts(p);
      await rowByName(p, 'Anker').getByRole('switch').click(); await wait(p, 400);
      show('T Anker off confirm', await modal(p));
      const ok = dlg(p).getByRole('button', { name: /Deaktiv/ });
      if (await ok.count()) { await ok.click(); await wait(p, 800); }
      show('T Anker off', { toast: await toasts(p), row: (await view(p)).rows.find((r) => r.startsWith('[op') && r.includes('Anker')) ?? null });
    } else {
      await openDetail(p, 'Anker'); await after(p, 'T phone detail Anker');
      await closeAll(p);
      await openAdd(p); show('T phone add', await modal(p));
      await field(p, /^Kateqoriya/).selectOption({ label: 'Gübrə-dərman' }); await wait(p, 300);
      show('T phone add prep', (await modal(p)).box);
    }
    await p.context().close();
  }

  if (on('add')) {
    const p = await openMaterials();
    await openAdd(p);
    show('A open', await modal(p));
    for (const v of ['', 'A', ' D ', 'Dm']) { await field(p, /^Ad/).fill(v); await wait(p, 150); show(`A name «${v}»`, (await modal(p)).buttons.find((b) => b.startsWith('Əlavə'))); }
    await field(p, /^Kateqoriya/).selectOption({ label: 'Ting' }); await wait(p, 300);
    show('A Ting', (await modal(p)).fields);
    await field(p, /^Kateqoriya/).selectOption({ label: 'Gübrə-dərman' }); await wait(p, 300);
    show('A prep', await modal(p));
    // Escape / outside click on a filled form
    await p.keyboard.press('Escape'); await wait(p, 300);
    show('A after Escape open', Boolean(await modal(p)));
    if (!(await modal(p))) await openAdd(p);
    await p.mouse.click(5, 5); await wait(p, 300);
    show('A after outside click open', Boolean(await modal(p)));
    await p.context().close();
  }

  if (on('numbers')) {
    const p = await openMaterials();
    await openAdd(p);
    await field(p, /^Ad/).fill('Gate D prep');
    await field(p, /^Kateqoriya/).selectOption({ label: 'Gübrə-dərman' }); await wait(p, 300);
    const phi = field(p, /^PHI/);
    for (const v of ['-', '-3', 'abc', '14 gün', '1,5', '.', '0']) {
      await phi.fill(v); await wait(p, 150);
      const m = await modal(p);
      show(`N PHI «${v}»`, { value: await phi.inputValue(), save: m.buttons.find((b) => b.startsWith('Əlavə')), err: m.text.filter((t) => /mənfi|tam|rəqəm|ədəd/i.test(t)) });
    }
    await phi.fill('1,5');
    show('N save PHI 1,5', { toast: await act(p, () => save(p).click()), modal: (await modal(p))?.text.filter((t) => /tam|rəqəm|gün/i.test(t)) });
    await phi.fill('0');
    const dose = field(p, /^Doza norması/);
    await dose.fill('1.2.3');
    show('N save dose 1.2.3', { toast: await act(p, () => save(p).click()), err: (await modal(p))?.text.filter((t) => /rəqəm|ədəd|müsbət/i.test(t)) });
    await dose.fill('0,5');
    await field(p, /^Minimum/).fill('2,5');
    show('N save ok', { toast: await act(p, () => save(p).click(), 1200), open: Boolean(await modal(p)) });
    show('N row', (await view(p)).rows.find((r) => r.startsWith('Gate D prep')) ?? null);
    if (!phone) { await openDetail(p, 'Gate D prep'); await after(p, 'N detail'); await closeAll(p); }
    // double click on save
    await openAdd(p); await field(p, /^Ad/).fill('Gate D dbl');
    await save(p).dblclick(); await wait(p, 1500);
    show('N dbl rows', (await view(p)).rows.filter((r) => r.startsWith('Gate D dbl')).length);
    show('N dbl modal', Boolean(await modal(p)));
    show('N writes', reqs.splice(0));
    await p.context().close();
  }

  if (on('dup')) {
    const p = await openMaterials();
    for (const n of ['anker', 'ANKER', 'Anker', 'məftil', 'Yeşik', 'Plastik yeşik qutusu', 'Topaz 100ec']) {
      await openAdd(p); await field(p, /^Ad/).fill(n); await wait(p, 900);
      const pre = await modal(p);
      show(`D «${n}» before save`, pre.text.filter((t) => /Oxşar|tara|artıq/i.test(t)));
      const tst = await act(p, () => save(p).click(), 1000);
      show(`D «${n}» save`, { toast: tst, modal: (await modal(p))?.text.filter((t) => /artıq|var/i.test(t)) ?? null });
      await closeAll(p);
    }
    show('D writes', reqs.splice(0));
    await p.context().close();
  }

  if (on('edit')) {
    const p = await openMaterials();
    show('E rows', (await view(p)).rows);
    await openEdit(p, 'Topaz 100 EC');
    show('E Topaz open', await modal(p));
    await field(p, /^Kateqoriya/).selectOption({ label: 'İnventar' }); await wait(p, 300);
    await clearToasts(p);
    await save(p).click(); await wait(p, 600);
    show('E confirm', await modal(p));
    await dlg(p).getByRole('button', { name: 'Ləğv et', exact: true }).click(); await wait(p, 400);
    show('E after cancel confirm', { modal: (await modal(p))?.text?.[0], writes: reqs.splice(0) });
    await closeAll(p);
    await openEdit(p, 'Əlcək');
    for (const n of ['Anker', 'anker', 'Karbamid ']) { await field(p, /^Ad/).fill(n); show(`E rename «${n}»`, { toast: await act(p, () => save(p).click(), 900), modal: (await modal(p))?.text.filter((t) => /artıq|var|dəyiş/i.test(t)) ?? null }); }
    await field(p, /^Ad/).fill('Əlcək 2');
    show('E rename ok', { toast: await act(p, () => save(p).click(), 900), open: Boolean(await modal(p)) });
    show('E writes', reqs.splice(0));
    await p.context().close();
  }

  if (on('detail')) {
    const p = await openMaterials();
    for (const n of ['Anker', 'Topaz 100 EC', 'Əlcək', 'Alma tingi (M9)', 'Mis kuporosu']) {
      await openDetail(p, n); await after(p, `X ${n}`);
      await p.keyboard.press('Escape'); await wait(p, 300); show(`X ${n} after Escape`, Boolean(await modal(p)));
      await closeAll(p);
    }
    await p.context().close();
  }

  if (on('delete')) {
    const p = await openMaterials();
    for (const n of ['Əlcək', 'Mis kuporosu', 'Karbamid']) {
      await openEdit(p, n);
      const del = dlg(p).getByRole('button', { name: 'Sil', exact: true });
      if (!(await del.count())) { show(`R ${n}`, 'no Sil in edit'); await closeAll(p); continue; }
      await del.click(); await wait(p, 900);
      show(`R ${n} dialog`, await modal(p));
      const conf = dlg(p).getByRole('button', { name: 'Sil', exact: true });
      if (await conf.isDisabled()) { await conf.click({ force: true }).catch(() => {}); await wait(p, 500); show(`R ${n} disabled Sil force-click`, { open: (await modal(p))?.text?.[0] ?? null, writes: reqs.length }); await closeAll(p); continue; }
      show(`R ${n} confirm`, { toast: await act(p, () => conf.click(), 1000), modal: (await modal(p))?.text ?? null });
      await closeAll(p);
    }
    show('R rows', (await view(p)).rows.map((r) => r.split(' ¦ ')[0]));
    show('R writes', reqs.splice(0));
    await p.context().close();
  }

  if (on('cascade')) {
    const p = await openMaterials();
    await rowByName(p, 'Anker').getByRole('switch').click(); await wait(p, 400);
    const ok = dlg(p).getByRole('button', { name: /Deaktiv/ });
    if (await ok.count()) { await ok.click(); await wait(p, 800); }
    await openAdd(p); await field(p, /^Ad/).fill('Gate D yeni'); await act(p, () => save(p).click(), 1000);
    await p.locator('nav a[href="/materials"], aside a[href^="/materials"]').first().click(); await wait(p, 1200);
    const buy = p.getByRole('button', { name: /Alış|Yeni alış|alış/ }).first();
    show('C buy button', await buy.innerText().catch(() => null));
    await buy.click().catch(() => {}); await wait(p, 900);
    const box = p.getByRole('combobox').filter({ hasNot: p.locator('option') }).first();
    await box.click().catch(() => {}); await wait(p, 500);
    show('C picker options', await p.locator('[role="option"], [role="listbox"] li').allInnerTexts());
    await box.fill('ank').catch(() => {}); await wait(p, 400);
    show('C picker «ank»', await p.locator('[role="option"]').allInnerTexts());
    show('C popup text «ank»', await p.locator('[role="listbox"]').first().evaluate((e) => e.parentElement.innerText).catch(() => null));
    const addRow = p.getByRole('button', { name: /Yeni material əlavə et/ }).or(p.getByText(/Yeni material əlavə et/)).first();
    show('C add row', { text: await addRow.innerText().catch(() => null), disabled: await addRow.isDisabled().catch(() => null) });
    await addRow.click().catch(() => {}); await wait(p, 700);
    show('C add row opens', (await modal(p))?.text?.slice(0, 3) ?? null);
    await p.context().close();
  }

  if (on('roles')) {
    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az', 'aqronom@shoomla.az', 'operator@shoomla.az']) {
      const p = await openApp(browser, '/registry/materials', width, 900, email);
      await wait(p, 1200);
      show(`O ${email} url`, p.url());
      const v = await view(p).catch(() => null);
      show(`O ${email} view`, v && { h1: v.h1, th: v.th, n: v.rows.length, first: v.rows.slice(0, 2), last: v.rows.at(-1), buttons: v.buttons, cards: v.cards.slice(0, 2) });
      if (v && v.rows.length && !phone) { await rowByName(p, 'Əlcək').locator('td').first().click().catch(() => {}); await wait(p, 600); show(`O ${email} detail buttons`, (await modal(p))?.buttons ?? null); }
      await p.context().close();
    }
  }

  if (on('allfarms')) {
    for (const [email, farm] of [['sahib@shoomla.az', 'Bütün bağlar'], ['teskilat@shoomla.az', 'Bütün bağlar'], ['teskilat@shoomla.az', null], ['yeni@shoomla.az', null]]) {
      const p = await openMaterials(email, farm);
      const v = await view(p);
      show(`F ${email} ${farm} view`, { h1: v.h1, th: v.th, rows: v.rows, buttons: v.buttons, farm: await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().innerText().catch(() => null) });
      if (!phone && v.rows.length) { await p.locator('main table tbody tr td').first().click().catch(() => {}); await wait(p, 600); show(`F ${email} detail`, (await modal(p))?.buttons ?? null); await closeAll(p); }
      const add = p.locator('main').getByRole('button', { name: 'Yeni material', exact: true });
      if (await add.count()) { show(`F ${email} add`, { toast: await act(p, () => add.click(), 700), modal: (await modal(p))?.text?.[0] ?? null }); await closeAll(p); }
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
