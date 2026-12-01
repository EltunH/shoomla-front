// Gate BG1a round 1, checker D: app «Reyestr › Maliyyə kateqoriyaları» + the finance drawer pickers (MSW mock).
// Usage: node scripts/parity/gates/bg1a/D-fin-app.mjs [width=1280] [part=all]
// Parts: tab, add, edit, detail, switch (registry switch → Məsrəf picker in the same session), drawers, gelir, roles, farms
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (n) => part === 'all' || part === n;
const phone = width < 768;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const reqs = [];

const view = (p) => p.evaluate(() => {
  const main = document.querySelector('main');
  const table = main.querySelector('table');
  const kind = (td, i) => {
    const sw = td.querySelector('[role="switch"]');
    if (sw) return `switch(${sw.getAttribute('aria-checked')})`;
    const b = [...td.querySelectorAll('button')];
    if (b.length && i > 0) return b.map((x) => x.innerText.trim() || x.getAttribute('aria-label')).join('+');
    return td.innerText.trim();
  };
  const rows = table ? [...table.querySelectorAll('tbody tr')] : [];
  return {
    h1: [main.querySelector('h1')?.innerText, main.querySelector('h1')?.nextElementSibling?.innerText],
    chips: [...(main.querySelector('[role="group"]')?.querySelectorAll('button') ?? [])].map((b) => `${b.innerText.trim()}${b.getAttribute('aria-pressed') === 'true' ? '*' : ''}`),
    th: table ? [...table.querySelectorAll('th')].map((t) => t.innerText.trim()) : [],
    rows: rows.map((tr) => `${getComputedStyle(tr).opacity !== '1' ? '[off] ' : ''}${[...tr.querySelectorAll('td')].map(kind).join(' ¦ ')}`),
    cards: [...main.querySelectorAll('ul[aria-label] > li')].map((li) => `${Math.round(li.getBoundingClientRect().width)}x${Math.round(li.getBoundingClientRect().height)} ${li.innerText.split('\n').map((t) => t.trim()).filter(Boolean).join(' | ')}`),
    buttons: [...main.querySelectorAll('button')].map((b) => b.innerText.trim()).filter((t) => /^Yeni/.test(t)),
  };
});
const modal = (p) => p.evaluate(() => {
  const card = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter((e) => e.getClientRects().length).at(-1);
  if (!card) return null;
  const b = card.getBoundingClientRect();
  return {
    box: `${Math.round(b.width)}x${Math.round(b.height)}`,
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 30),
    buttons: [...card.querySelectorAll('button')].filter((x) => x.innerText.trim()).map((x) => `${x.innerText.trim()}|${x.disabled ? 'disabled' : 'on'}`),
  };
});
const toasts = (p) => p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter((t) => t && t !== '✓' && t !== '×' && t !== '!'));
const clearToasts = (p) => p.evaluate(() => document.querySelectorAll('[data-toaster] > *').forEach((t) => t.click())).then(() => wait(p, 300));
const dlg = (p) => p.locator('[role="dialog"], [role="alertdialog"]').last();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rowByName = (p, name) => p.locator('main table tbody tr').filter({ has: p.locator('td:first-child', { hasText: new RegExp(`^${esc(name)}$`) }) }).first();
const act = async (p, fn, ms = 900) => { await clearToasts(p); await fn(); await wait(p, ms); return toasts(p); };
const closeAll = async (p) => { for (let i = 0; i < 4 && (await modal(p)); i += 1) { const b = dlg(p).getByRole('button', { name: 'Ləğv et', exact: true }); if (await b.count()) await b.click(); else await p.keyboard.press('Escape'); await wait(p); } };
const saveBtn = (p) => dlg(p).getByRole('button', { name: /^(Əlavə et|Yadda saxla)$/ });

async function openTab(email = 'sahib@shoomla.az', farm = null) {
  const p = await openApp(browser, '/registry/customers', width, 900, email);
  p.on('request', (r) => { if (/\/v1\/(fin-categories|finance\/categories)/.test(r.url()) && r.method() !== 'GET') reqs.push(`${r.method()} ${r.url().replace(/.*\/v1/, '')} ${r.postData() ?? ''}`); });
  await wait(p, 600);
  if (farm) { await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click(); await p.getByText(farm, { exact: true }).last().click(); await wait(p, 900); }
  if (phone) await p.locator('#registry-section').selectOption('categories');
  else await p.locator('nav a[href="/registry/categories"]').click();
  await wait(p, 1000);
  return p;
}
async function toFinance(p, tabLabel) {
  await p.locator('a[href^="/finance"]').first().click(); await wait(p, 1200);
  await p.locator('main').getByRole('link', { name: tabLabel, exact: true }).or(p.locator('main').getByRole('tab', { name: tabLabel, exact: true })).or(p.locator('main').getByRole('button', { name: tabLabel, exact: true })).first().click().catch(() => {});
  await wait(p, 1000);
}
async function pickerList(p, ph, q) {
  const inp = p.getByPlaceholder(ph).first();
  await inp.click(); await inp.fill(q); await wait(p, 500);
  return p.locator('[role="listbox"]').first().evaluate((e) => e.parentElement.innerText.split('\n').filter(Boolean)).catch(() => null);
}

try {
  if (on('tab')) {
    const p = await openTab();
    show('T view', await view(p));
    for (const c of ['Gəlir', 'Xərc', 'Sərmayə', 'Sərmayə']) {
      await p.locator('main [role="group"] button', { hasText: new RegExp(`^${c}`) }).first().click(); await wait(p, 300);
      const v = await view(p); show(`T chip ${c}`, { chips: v.chips, n: v.rows.length || v.cards.length });
    }
    await p.context().close();
  }

  if (on('add')) {
    const p = await openTab();
    await p.locator('main').getByRole('button', { name: 'Yeni kateqoriya', exact: true }).click(); await wait(p, 500);
    show('A open', await modal(p));
    const nm = dlg(p).getByLabel(/^Ad/);
    for (const v of ['', 'S', ' S ', 'Sı']) { await nm.fill(v); await wait(p, 150); show(`A gate «${v}»`, (await modal(p)).buttons[0]); }
    for (const [tip, v] of [['Xərc', 'əmək'], ['Xərc', 'E M E K'], ['Gəlir', 'Əmək'], ['Gəlir', 'Kommunal'], ['Xərc', 'yanacaq'], ['Xərc', 'Aylıq maaş']]) {
      await dlg(p).getByLabel(/^Tip/).selectOption({ label: tip }); await nm.fill(v); await wait(p, 700);
      const pre = (await modal(p)).text.filter((t) => /Oxşar|artıq/.test(t));
      const tst = await act(p, () => saveBtn(p).click());
      const m = await modal(p);
      show(`A ${tip} «${v}»`, { pre, toast: tst, open: Boolean(m), err: m?.text.filter((t) => /artıq|var/.test(t)) ?? null });
      if (!m) await p.locator('main').getByRole('button', { name: 'Yeni kateqoriya', exact: true }).click(), await wait(p, 500);
    }
    await nm.fill('Gate D xərc');
    await dlg(p).getByLabel(/^Tip/).selectOption({ label: 'Xərc' });
    await saveBtn(p).dblclick(); await wait(p, 1300);
    show('A dbl rows', (await view(p)).rows.filter((r) => r.startsWith('Gate D xərc')));
    show('A writes', reqs.splice(0));
    await p.context().close();
  }

  if (on('edit')) {
    const p = await openTab();
    show('E rows', (await view(p)).rows.filter((r) => r.includes('Redaktə')));
    for (const [row, to] of [['QA-Sığorta', 'Kommunal'], ['QA-Sığorta', 'qa-sığorta '], ['QA-Sığorta', 'dwawd'], ['dwawd', 'dwawd2'], ['QA-Sığorta', 'əmək']]) {
      const b = rowByName(p, row).getByRole('button', { name: `Redaktə et: ${row}` });
      if (!(await b.count())) { show(`E ${row}`, 'no pencil'); continue; }
      await b.click(); await wait(p, 500);
      if (to === 'Kommunal' || to === 'dwawd2') show('E open', await modal(p));
      await dlg(p).getByLabel(/^Ad/).fill(to);
      show(`E ${row} → «${to}»`, { toast: await act(p, () => saveBtn(p).click()), err: (await modal(p))?.text.filter((t) => /artıq|var/.test(t)) ?? null });
      await closeAll(p);
    }
    show('E writes', reqs.splice(0));
    await p.context().close();
  }

  if (on('detail')) {
    const p = await openTab();
    const names = (await view(p)).rows.map((r) => r.split(' ¦ ')[0].replace('[off] ', ''));
    for (const n of [names[0], 'Əmək', 'Aylıq maaş', 'QA-Sığorta', names.at(-1)]) {
      if (!n) continue;
      await rowByName(p, n).locator('td').first().click(); await wait(p, 800);
      show(`X ${n}`, await modal(p));
      const del = dlg(p).getByRole('button', { name: 'Sil', exact: true });
      if (await del.count()) { await del.click(); await wait(p, 900); show(`X ${n} delete dialog`, await modal(p)); }
      await closeAll(p);
    }
    await p.context().close();
  }

  if (on('switch')) {
    const p = await openTab();
    await rowByName(p, 'Kommunal').getByRole('switch').click(); await wait(p, 400);
    const ok = dlg(p).getByRole('button', { name: /Deaktiv/ });
    if (await ok.count()) await ok.click();
    await wait(p, 800);
    show('S Kommunal row', (await view(p)).rows.find((r) => r.includes('Kommunal')));
    await p.locator('main').getByRole('button', { name: 'Yeni kateqoriya', exact: true }).click(); await wait(p, 500);
    await dlg(p).getByLabel(/^Ad/).fill('Gate D yeni xərc');
    await act(p, () => saveBtn(p).click());
    await toFinance(p, 'Məsrəf');
    await p.getByRole('button', { name: 'Yeni məsrəf', exact: true }).first().click(); await wait(p, 1000);
    show('S Məsrəf picker (empty q)', await pickerList(p, 'kateqoriya axtar…', ''));
    show('S picker «kommunal»', await pickerList(p, 'kateqoriya axtar…', 'kommunal'));
    show('S picker «aylıq»', await pickerList(p, 'kateqoriya axtar…', 'aylıq'));
    await p.context().close();
  }

  if (on('drawers')) {
    const p = await openApp(browser, '/finance?tab=opex', width, 900);
    p.on('request', (r) => { if (/\/v1\/(fin-categories|finance\/categories)/.test(r.url()) && r.method() !== 'GET') reqs.push(`${r.method()} ${r.url().replace(/.*\/v1/, '')} ${r.postData() ?? ''}`); });
    await p.getByRole('button', { name: 'Yeni məsrəf', exact: true }).first().click(); await wait(p, 1000);
    const ph = 'kateqoriya axtar…';
    show('D value at open', await p.getByPlaceholder(ph).first().inputValue());
    for (const q of ['Sı', 'kommunal', 'KOMMUNAL', 'Kommunal.', 'zzzz']) show(`D q «${q}»`, await pickerList(p, ph, q));
    await pickerList(p, ph, 'Gate D tez');
    show('D quick add', { toast: await act(p, () => p.getByText(/Gate D tez.*yeni kateqoriya kimi əlavə et/).first().click(), 1200), value: await p.getByPlaceholder(ph).first().inputValue(), drawer: (await modal(p))?.text?.[0] });
    await pickerList(p, ph, 'Kommunal.');
    show('D quick «Kommunal.»', { toast: await act(p, () => p.getByText(/Kommunal\..*yeni kateqoriya kimi əlavə et/).first().click(), 1200), value: await p.getByPlaceholder(ph).first().inputValue(), pre: null });
    await pickerList(p, ph, '');
    await p.getByRole('button', { name: '+ Yeni kateqoriya əlavə et…' }).first().click().catch(() => {}); await wait(p, 500);
    show('D full form', await modal(p));
    const nm = dlg(p).getByLabel(/^Ad/);
    await nm.fill('kommunal');
    show('D full dup', { toast: await act(p, () => saveBtn(p).click()), modal: (await modal(p))?.text?.slice(0, 4), value: await p.getByPlaceholder(ph).first().inputValue() });
    show('D writes', reqs.splice(0));
    await p.context().close();
  }

  if (on('gelir')) {
    const p = await openApp(browser, '/finance?tab=income', width, 900);
    await p.getByRole('button', { name: 'Yeni gəlir', exact: true }).first().click(); await wait(p, 900);
    const d = p.getByRole('dialog').last();
    await d.getByRole('button', { name: 'Xidmət / Digər gəlir' }).click().catch(() => {}); await wait(p, 400);
    const sel = d.locator('select').filter({ has: p.locator('option', { hasText: /Yeni gəlir kateqoriyası/ }) }).first();
    show('G options', await sel.evaluate((s) => [...s.options].map((o) => `${o.text}${o.disabled ? '(disabled)' : ''}`)).catch(() => null));
    await sel.selectOption({ label: '+ Yeni gəlir kateqoriyası…' }).catch(() => {}); await wait(p, 500);
    show('G form', await modal(p));
    await dlg(p).getByLabel(/^Ad/).fill('xidmət');
    show('G dup', { toast: await act(p, () => saveBtn(p).click()), modal: (await modal(p))?.text?.slice(0, 4) });
    await dlg(p).getByLabel(/^Ad/).fill('Gate D subsidiya');
    show('G save', { toast: await act(p, () => saveBtn(p).click()), value: await sel.evaluate((s) => s.selectedOptions[0]?.text).catch(() => null) });
    await p.context().close();
  }

  if (on('roles')) {
    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az']) {
      const p = await openTab(email);
      const v = await view(p);
      show(`O ${email}`, { th: v.th, n: v.rows.length, buttons: v.buttons, firstUser: v.rows.find((r) => r.includes('Redaktə')) ?? null });
      const u = v.rows.find((r) => r.includes('Redaktə'));
      if (u) { await rowByName(p, u.split(' ¦ ')[0]).locator('td').first().click(); await wait(p, 700); show(`O ${email} detail buttons`, (await modal(p))?.buttons); await closeAll(p); }
      await p.context().close();
    }
  }

  if (on('farms')) {
    for (const [email, farm] of [['sahib@shoomla.az', 'Bütün bağlar'], ['yeni@shoomla.az', null], ['teskilat@shoomla.az', null]]) {
      const p = await openTab(email, farm);
      const v = await view(p);
      show(`F ${email} ${farm}`, { h1: v.h1, chips: v.chips, th: v.th, n: v.rows.length, buttons: v.buttons, sample: v.rows.slice(0, 3) });
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
