// Group RC slice RC5 («Əməliyyatlar», registry tab `tasks`), app side (MSW mock, `npx vite` on 5173). Counterpart of
// rc5-proto.mjs / rc5-proto-actcell.mjs / rc5-proto-phone-cells.mjs: the same parts and tags where the app has the
// state, the same measures (banner, th / td styles, toggle, norm input, switch, detail and form texts, modal boxes).
// Parts: table, norm, detail, add, edit, roles, allfarms, phone (390), readers (plan drawer full form).
// Each part logs in on a fresh context; inside a part only clicks, no goto (a reload resets the MSW data).
// Answer-dependent rows differ on purpose (inventory docs/inventory/drafts/registry-catalog-tasks-rc5.md): the norm saves
// on Enter / leaving the field and refuses non-numbers (Q236 a, Q237 a), the banner names «+ Yeni əməliyyat» (Q243 b),
// the pencil with «Sil» in the modal (Q244 b), «Fertiqasiya» a system row (Q239 a), duplicates as the field error
// (Q246 a, Q248 a), no unit on a refused task (Q247 a), the observation detail (Q242 a), «Bütün bağlar» view only
// (Q238 a), a used task not deleted (Q276 a), the switch-off confirm (owner rule).
// Usage: node scripts/parity/s3-rc/rc5-app.mjs [width=1280] [part=all]
//   (APP_URL overrides http://localhost:5173; outputs saved by the caller as out/rc5-app-{width}-{part}.txt)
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
/** Rows as the prototype script prints them: text cells, `btn[label]`, `input[value|ph]`, `switch`, `pencil`. */
const view = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main');
    const table = main.querySelector('table');
    const kind = (td, i) => {
      const input = td.querySelector('input');
      if (input) return `input[${input.value}|${input.placeholder}]`;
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
      cards: main.querySelectorAll('ul[aria-label] > li').length,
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
      fields: [...card.querySelectorAll('input, select')].map((i) => (i.tagName === 'SELECT' ? `select=${i.selectedOptions[0]?.text}[${[...i.options].map((o) => o.text).join('/')}]` : `${i.type}=${i.value}|${i.placeholder}`)),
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
const closeModal = async (p) => { const b = btnInModal(p, 'Ləğv et'); if (await b.count()) await b.click(); else await p.keyboard.press('Escape'); await wait(p); };
const act = async (p, fn, ms = 700) => { await clearToasts(p); await fn(); await wait(p, ms); return toasts(p); };

async function pickFarm(p, name) {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 800);
}
async function tab(p) {
  if (phone) await p.locator('#registry-section').selectOption('tasks');
  else await p.locator('nav a[href="/registry/tasks"]').click();
  await wait(p, 800);
}
async function openTasks(email = 'sahib@shoomla.az', farm = null) {
  const p = await openApp(browser, '/registry/customers', width, 900, email);
  await wait(p, 600);
  if (farm) await pickFarm(p, farm);
  await tab(p);
  return p;
}
const openDetail = async (p, name) => { await rowByName(p, name).getByRole('button', { name, exact: true }).click(); await wait(p, 600); };

try {
  if (on('table')) {
    const p = await openTasks();
    const v = await view(p);
    show('T view', { head: v.head, th: v.th, rowCount: v.rowCount, rows: v.rows, cards: v.cards });
    show('T primary', await p.locator('main').getByRole('button', { name: 'Yeni əməliyyat', exact: true }).innerText().catch(() => null));
    const ban = p.locator('main span', { hasText: 'Norma necə' }).first();
    show('T banner box', await st(ban.locator('xpath=..'), ['backgroundColor', 'borderTopColor', 'borderRadius', 'padding', 'marginBottom', 'gap']));
    show('T banner text', await st(ban, ['fontSize', 'color', 'lineHeight']));
    show('T banner text verbatim', await ban.innerText());
    show('T banner b', await st(ban.locator('strong'), ['color', 'fontWeight']));
    show('T banner icon', await st(ban.locator('xpath=..').locator('svg').first(), ['color', 'width', 'height', 'marginTop']));
    show('T th', await st(p.locator('main table th').first(), ['fontSize', 'color', 'fontWeight', 'padding', 'textTransform', 'letterSpacing', 'cursor']));
    show('T th last (empty) cursor', await st(p.locator('main table th').last(), ['cursor']));
    const r = rowByName(p, 'Budama');
    const tds = r.locator('td');
    show('T Budama row', await st(r, ['borderTopColor', 'height']));
    show('T Budama td0', await st(tds.nth(0), ['color', 'fontWeight', 'fontSize', 'padding', 'cursor']));
    show('T Budama td1', await st(tds.nth(1), ['color', 'fontSize', 'padding', 'cursor']));
    show('T Budama toggle', await st(tds.nth(3).locator('button'), ['fontSize', 'fontWeight', 'borderRadius', 'padding', 'borderTopColor', 'backgroundColor', 'color', 'gap']));
    show('T Budama toggle icon', await st(tds.nth(3).locator('svg').first(), ['width', 'height']));
    show('T Budama input', await st(tds.nth(4).locator('input'), ['fontSize', 'borderTopColor', 'borderRadius', 'padding', 'maxWidth', 'color', 'width']));
    show('T Budama input attrs', await tds.nth(4).locator('input').evaluate((i) => [i.type, i.className.includes('tnum') ? 'tnum' : i.className, i.inputMode, i.getAttribute('maxlength')]));
    show('T Budama switch', await st(tds.nth(5).locator('[role="switch"]'), ['width', 'height', 'backgroundColor', 'borderRadius']));
    show('T Budama switch title', await tds.nth(5).locator('[role="switch"]').getAttribute('title'));
    show('T Dərmanlama material text', await st(rowByName(p, 'Dərmanlama').locator('td').nth(3), ['color', 'fontSize']));
    show('T Məhsul yığımı status', await st(rowByName(p, 'Məhsul yığımı').locator('td').nth(5), ['color', 'fontSize']));
    show('T Fertiqasiya status (Q239 a)', await rowByName(p, 'Fertiqasiya').locator('td').nth(5).innerText());
    show('T Scouting norm', await st(rowByName(p, 'Scouting').locator('td').nth(4), ['color', 'fontSize']));
    await r.hover(); await wait(p, 200);
    show('T Budama hover bg', await r.evaluate((e) => getComputedStyle(e).backgroundColor));
    const bsw = tds.nth(5).locator('[role="switch"]');
    await clearToasts(p);
    await bsw.click(); await wait(p, 400);
    show('T Budama off confirm', (await modal(p))?.text ?? null);
    await btnInModal(p, 'Deaktiv et').click().catch(() => {}); await wait(p, 700);
    show('T Budama off', { toast: await toasts(p), op: await r.evaluate((e) => getComputedStyle(e).opacity), title: await bsw.getAttribute('title') });
    show('T Budama on', { toast: await act(p, () => bsw.click()), op: await r.evaluate((e) => getComputedStyle(e).opacity) });
    const vahid = p.locator('main table th button', { hasText: /^Vahid/ });
    await vahid.click(); await wait(p, 300);
    show('T sort Vahid asc', (await view(p)).rows.map((x) => { const c = x.split(' ¦ '); return `${c[0]}·${c[2]}`; }));
    await vahid.click(); await wait(p, 200); await vahid.click(); await wait(p, 200);
    const q = p.getByRole('searchbox', { name: 'Siyahıda axtar' });
    for (const s of ['cərgə', 'tələb olunur', 'dərman', 'zzz']) { await q.fill(s); await wait(p, 300); const v2 = await view(p); show(`T search «${s}»`, { n: v2.rowCount, rows: v2.rows.map((x) => x.split(' ¦ ')[0]) }); }
    await q.fill(''); await wait(p, 400);
    show('X action cell buttons (Q244 b)', await rowByName(p, 'Kölgələmə toru').locator('td').last().locator('button').evaluateAll((bs) => bs.map((b) => `${b.getAttribute('aria-label')}|${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}|${getComputedStyle(b).borderTopColor}`)));
  }

  if (on('norm')) {
    const p = await openTasks();
    const inp = rowByName(p, 'Budama').locator('input');
    show('N Budama before', await inp.evaluate((i) => [i.value, i.placeholder]));
    await inp.focus(); await wait(p, 150);
    show('N focus + Tab (no typing)', { toast: await act(p, () => p.keyboard.press('Tab')) });
    for (const val of ['0', '.', ',', '-3', '-', 'abc', '12abc', '1,5', '1.5', '  ', '400', '400']) {
      const tl = await act(p, async () => { await inp.fill(val); await inp.press('Enter'); });
      const err = await rowByName(p, 'Budama').locator('[role="alert"]').innerText().catch(() => null);
      show(`N enter «${val}»`, { value: await inp.inputValue(), ph: await inp.getAttribute('placeholder'), invalid: await inp.getAttribute('aria-invalid'), error: err, toast: tl });
      await p.keyboard.press('Escape');
    }
    await inp.click();
    const tl = await act(p, () => inp.pressSequentially('7', { delay: 120 }));
    show('N type «7» per key (no save)', { value: await inp.inputValue(), toast: tl });
    show('N Escape in input', { toast: await act(p, () => p.keyboard.press('Escape')), value: await inp.inputValue() });
    show('N all norm cells', (await view(p)).rows.map((x) => { const c = x.split(' ¦ '); return `${c[0]} → ${c[4]}`; }));
    const tog = rowByName(p, 'Budama').locator('td').nth(3).locator('button');
    show('N toggle before', await tog.innerText());
    show('N toggle click', { toast: await act(p, () => tog.click()), label: await tog.innerText(), style: await st(tog, ['backgroundColor', 'color', 'borderTopColor']) });
    show('N toggle dblclick', { toast: await act(p, () => tog.dblclick(), 900), label: await tog.innerText() });
    show('N Quba Budama before switch', (await view(p)).rows.find((x) => x.startsWith('Budama')));
    await pickFarm(p, 'Şamaxı Bağı');
    await wait(p, 800);
    show('N Şamaxı rows', (await view(p)).rows);
  }

  if (on('detail')) {
    const p = await openTasks();
    const det = async (name) => {
      await openDetail(p, name);
      show(`D ${name}`, await modal(p));
      await p.keyboard.press('Escape'); await wait(p, 200);
      const escOpen = Boolean(await modal(p));
      await p.mouse.click(5, 450); await wait(p, 200);
      show(`D ${name} open after Escape / outside`, [escOpen, Boolean(await modal(p))]);
      if (await modal(p)) { await dlg(p).getByRole('button', { name: /Bağla|Close/ }).first().click().catch(() => p.keyboard.press('Escape')); await wait(p, 300); }
    };
    for (const n of ['Budama', 'Məhsul yığımı', 'Scouting', 'Fertiqasiya', 'Dərmanlama', 'Kölgələmə toru']) await det(n);
    await rowByName(p, 'Budama').locator('td').nth(1).click(); await wait(p, 300);
    show('D click on Qrup cell opens', Boolean(await modal(p)));
    await openDetail(p, 'Kölgələmə toru');
    await btnInModal(p, 'Redaktə et').click(); await wait(p, 400);
    show('D Kölgələmə toru → Redaktə et modal', await modal(p));
  }

  if (on('add')) {
    const p = await openTasks();
    const header = p.locator('main').getByRole('button', { name: 'Yeni əməliyyat', exact: true });
    await header.click(); await wait(p, 400);
    show('A open', await modal(p));
    show('A labels', await dlg(p).locator('label').evaluateAll((ls) => ls.map((l) => l.innerText.trim())));
    const name = dlg(p).getByLabel(/^Ad/);
    for (const s of ['', 'K', 'Kö', '  K  ', ' Kö ']) { await name.fill(s); await wait(p, 120); show(`A name «${s}»`, (await modal(p)).buttons); }
    await dlg(p).getByLabel(/^Vahid/).selectOption({ label: '+ Yeni vahid əlavə et' }); await wait(p, 200);
    show('A new unit open', await modal(p));
    const nu = dlg(p).getByRole('textbox', { name: 'Yeni vahid adı' });
    const ns = dlg(p).getByRole('textbox', { name: 'Qısaltma' });
    show('A new unit inputs style', [await st(nu, ['borderTopColor', 'backgroundColor', 'borderRadius', 'padding', 'fontSize', 'flexGrow']), await st(ns, ['flexGrow'])]);
    for (const [a, b] of [['', ''], ['b', ''], ['', 'b'], ['b', 'b'], [' ', 'b']]) { await nu.fill(a); await ns.fill(b); await wait(p, 100); show(`A new unit «${a}»/«${b}»`, (await modal(p)).buttons); }
    await name.fill('budama'); await nu.fill('bağlama2'); await ns.fill('bğ2');
    show('A dup «budama» + new unit', { toast: await act(p, () => btnInModal(p, 'Əlavə et').click()), modal: await modal(p) });
    await dlg(p).getByLabel(/^Vahid/).selectOption({ label: 'cərgə' });
    for (const s of ['Budama', 'İplə Bağlama', 'iple baglama', 'Ot-biçini', 'MƏHSUL YIĞIMI']) {
      await name.fill(s);
      show(`A dup «${s}»`, { toast: await act(p, () => btnInModal(p, 'Əlavə et').click()), error: (await modal(p))?.error, open: Boolean(await modal(p)) });
    }
    await closeModal(p);
    await header.click(); await wait(p, 400);
    await dlg(p).getByLabel(/^Ad/).fill('Kölgə toru 2');
    await dlg(p).getByLabel(/^Vahid/).selectOption({ label: 'metr' });
    await dlg(p).getByLabel(/^Qrup/).selectOption({ label: 'Dərman-gübrə' });
    await dlg(p).getByLabel(/^Norma/).fill('400');
    show('A valid Kölgə toru 2 (double click)', { toast: await act(p, () => btnInModal(p, 'Əlavə et').dblclick(), 900), open: Boolean(await modal(p)) });
    show('A row Kölgə toru 2', (await view(p)).rows.filter((x) => x.startsWith('Kölgə toru 2')));
    show('A rows count', (await view(p)).rowCount);
    await header.click(); await wait(p, 400);
    await dlg(p).getByLabel(/^Ad/).fill('Müşahidə turu');
    await dlg(p).getByLabel(/^Vahid/).selectOption({ label: 'müşahidə' });
    await dlg(p).getByLabel(/^Norma/).fill('5');
    show('A Müşahidə turu', { toast: await act(p, () => btnInModal(p, 'Əlavə et').click()), row: (await view(p)).rows.filter((x) => x.startsWith('Müşahidə turu')) });
    await header.click(); await wait(p, 400);
    await dlg(p).getByLabel(/^Ad/).fill('Norma hərf');
    await dlg(p).getByLabel(/^Norma/).fill('abc');
    show('A Norma hərf (Q236 a)', { toast: await act(p, () => btnInModal(p, 'Əlavə et').click()), error: (await modal(p))?.error });
    await dlg(p).getByLabel(/^Norma/).fill('1,5');
    show('A Norma onluq', { toast: await act(p, () => btnInModal(p, 'Əlavə et').click()), row: (await view(p)).rows.filter((x) => x.startsWith('Norma hərf')) });
    await header.click(); await wait(p, 400);
    await dlg(p).getByLabel(/^Ad/).fill('Tor qurma');
    await dlg(p).getByLabel(/^Vahid/).selectOption({ label: '+ Yeni vahid əlavə et' });
    await dlg(p).getByRole('textbox', { name: 'Yeni vahid adı' }).fill('bağlam');
    await dlg(p).getByRole('textbox', { name: 'Qısaltma' }).fill('bğm');
    show('A new unit valid', { toast: await act(p, () => btnInModal(p, 'Əlavə et').click()) });
    await header.click(); await wait(p, 400);
    show('A unit options after', (await modal(p)).fields.find((f) => f.startsWith('select=cərgə')));
    await closeModal(p);
    await openDetail(p, 'Kölgə toru 2');
    show('A detail Kölgə toru 2', (await modal(p)).text);
    await btnInModal(p, 'Sil').click(); await wait(p, 600);
    show('A detail Sil → dialog', await modal(p));
    show('A delete', { toast: await act(p, () => btnInModal(p, 'Sil').click()), rows: (await view(p)).rows.filter((x) => x.startsWith('Kölgə toru 2')).length });
  }

  if (on('edit')) {
    const p = await openTasks('sahib@shoomla.az', 'Şamaxı Bağı');
    show('E Tor çəkmə row', (await view(p)).rows.filter((x) => x.startsWith('Tor çəkmə')));
    await rowByName(p, 'Tor çəkmə').getByRole('button', { name: 'Redaktə et: Tor çəkmə' }).click(); await wait(p, 400);
    show('E edit modal (locked unit)', await modal(p));
    show('E lock box', await st(dlg(p).locator('div', { hasText: /^metr — dəyişmir/ }).last(), ['borderTopColor', 'backgroundColor', 'borderRadius', 'padding', 'fontSize', 'color', 'minHeight']));
    const name = dlg(p).getByLabel(/^Ad/);
    for (const s of ['Budama', 'budama', 'Torpaq yumşaltma']) {
      await name.fill(s);
      show(`E rename → «${s}»`, { toast: await act(p, () => btnInModal(p, 'Yadda saxla').click()), error: (await modal(p))?.error, open: Boolean(await modal(p)) });
    }
    await name.fill('Tor çəkmə');
    show('E save unchanged', { toast: await act(p, () => btnInModal(p, 'Yadda saxla').click()), open: Boolean(await modal(p)) });
    await rowByName(p, 'Tor çəkmə').getByRole('button', { name: 'Redaktə et: Tor çəkmə' }).click(); await wait(p, 400);
    await btnInModal(p, 'Sil').click(); await wait(p, 700);
    show('E edit Sil → delete dialog (2 entries, Q276 a)', await modal(p));
    await closeModal(p); await closeModal(p);
    await rowByName(p, 'Tor çəkmə').getByRole('button', { name: 'Redaktə et: Tor çəkmə' }).click(); await wait(p, 400);
    await dlg(p).getByLabel(/^Ad/).fill('Tor çəkmə 2');
    await dlg(p).getByLabel(/^Norma/).fill('450');
    show('E rename + norm 450', { toast: await act(p, () => btnInModal(p, 'Yadda saxla').click()), row: (await view(p)).rows.filter((x) => x.startsWith('Tor çəkmə')) });
    await rowByName(p, 'Tor çəkmə 2').getByRole('button', { name: 'Redaktə et: Tor çəkmə 2' }).click(); await wait(p, 400);
    show('E renamed edit modal (lock by id, Q249 b)', (await modal(p)).text.slice(0, 6));
    await closeModal(p);
    await pickFarm(p, 'Quba Bağı');
    const tog = rowByName(p, 'Baxış işi').locator('td').nth(3).locator('button');
    show('E Baxış işi toggle before', await tog.innerText());
    await act(p, () => tog.click());
    show('E Baxış işi toggle after', await tog.innerText());
    await rowByName(p, 'Baxış işi').getByRole('button', { name: 'Redaktə et: Baxış işi' }).click(); await wait(p, 400);
    show('E Baxış işi edit (unit free)', (await modal(p)).fields);
    await dlg(p).getByLabel(/^Material/).selectOption({ label: 'Tələb olunmur' });
    await dlg(p).getByLabel(/^Vahid/).selectOption({ label: 'ədəd' });
    show('E Baxış işi save material=olunmur unit=ədəd (Q240 a)', { toast: await act(p, () => btnInModal(p, 'Yadda saxla').click()), row: (await view(p)).rows.filter((x) => x.startsWith('Baxış işi')) });
    await rowByName(p, 'Baxış işi').getByRole('button', { name: 'Redaktə et: Baxış işi' }).click(); await wait(p, 400);
    await dlg(p).getByLabel(/^Qrup/).selectOption({ label: 'Dərman-gübrə' });
    await dlg(p).getByLabel(/^Norma/).fill('');
    show('E Baxış işi group dg + norm cleared', { toast: await act(p, () => btnInModal(p, 'Yadda saxla').click()), row: (await view(p)).rows.filter((x) => x.startsWith('Baxış işi')) });
  }

  if (on('roles')) {
    for (const [email, farm] of [['muhasib@shoomla.az', null], ['baxis@shoomla.az', 'Şamaxı Bağı']]) {
      const p = await openTasks(email, farm);
      show(`R ${email} view`, await view(p));
      show(`R ${email} primary count`, await p.locator('main').getByRole('button', { name: 'Yeni əməliyyat', exact: true }).count());
      await openDetail(p, 'Budama');
      show(`R ${email} detail Budama`, await modal(p));
      await p.context().close();
    }
    for (const email of ['operator@shoomla.az', 'aqronom@shoomla.az']) {
      const p = await openApp(browser, '/', width, 900, email);
      await wait(p, 600);
      show(`R ${email} nav`, await p.locator('nav a').evaluateAll((as) => as.filter((a) => a.getClientRects().length).map((a) => a.innerText.trim())));
      await p.context().close();
    }
  }

  if (on('allfarms')) {
    const p = await openTasks('sahib@shoomla.az', 'Bütün bağlar');
    const v = await view(p);
    show('F view', { head: v.head, th: v.th, rowCount: v.rowCount, rows: v.rows });
    show('F banners', await p.locator('main').evaluate((m) => [...m.querySelectorAll('[class*="rounded-callout"]')].map((e) => e.innerText.slice(0, 60))));
    show('F primary count', await p.locator('main').getByRole('button', { name: 'Yeni əməliyyat', exact: true }).count());
    await openDetail(p, 'Budama');
    show('F detail Budama', await modal(p));
  }

  if (on('phone')) {
    const p = await openTasks();
    const v = await view(p);
    show('P view', { head: v.head, rowCount: v.rowCount, cards: v.cards, pageHScroll: v.hScroll });
    show('P section select', await st(p.locator('#registry-section'), ['height', 'fontSize', 'borderRadius']));
    const tds = rowByName(p, 'Budama').locator('td');
    show('P Budama tds', await tds.evaluateAll((ts) => ts.map((t) => `${Math.round(t.getBoundingClientRect().x)}+${Math.round(t.getBoundingClientRect().width)}`)));
    show('P Budama toggle', await st(tds.nth(3).locator('button'), ['fontSize']));
    show('P Budama input', await st(tds.nth(4).locator('input'), ['fontSize']));
    show('P table scroll parent', await p.locator('main table').evaluate((t) => { const d = t.parentElement; return `${d.tagName} overflowX ${getComputedStyle(d).overflowX} client ${d.clientWidth} scroll ${d.scrollWidth}`; }));
    await openDetail(p, 'Budama');
    show('P detail Budama', await modal(p));
    await p.keyboard.press('Escape'); await wait(p, 300);
    if (await modal(p)) await dlg(p).getByRole('button', { name: /Bağla|Close/ }).first().click().catch(() => {});
    await wait(p, 300);
    await p.locator('main').getByRole('button', { name: 'Yeni əməliyyat', exact: true }).click(); await wait(p, 400);
    show('P add modal', await modal(p));
  }

  if (on('readers')) {
    const p = await openApp(browser, '/field-work', width, 900, 'sahib@shoomla.az');
    await wait(p, 800);
    await p.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
    await wait(p, 800);
    const picker = p.locator('[role="dialog"] input[role="combobox"][id*="-task-"]').first();
    await picker.click(); await wait(p, 300);
    show('W task options', await p.locator('[role="dialog"] [role="option"]').allInnerTexts());
    const full = p.getByRole('button', { name: /Yeni əməliyyat növü… \(tam forma\)/ });
    show('W full-form row', { text: await full.innerText(), disabled: await full.isDisabled() });
    await full.click(); await wait(p, 500);
    show('W full form', (await modal(p))?.text.slice(0, 3));
    await dlg(p).getByLabel(/^Ad/).fill('Tor qurma');
    show('W save', { toast: await act(p, () => btnInModal(p, 'Əlavə et').click(), 1200), line: await picker.inputValue() });
  }
} finally {
  await browser.close();
}
