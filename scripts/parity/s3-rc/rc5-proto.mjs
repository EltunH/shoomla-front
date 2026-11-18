// Group RC, slice RC5 (Reyestr › Əməliyyatlar, `tasks`) on the prototype with the owner data: banner, rows and cell
// styles, material toggle, per-orchard norm input (edge inputs), detail + median, add / edit forms («+ Yeni vahid»,
// duplicates, unit lock on «QA-Tor çəkmə» of QA-Bağ, which has completed entries), delete dialog, roles, «Bütün bağlar».
// Map: wiki/prototype/Registry Catalog Logic.md §4. Inventory: docs/inventory/drafts/registry-catalog-tasks-rc5.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-rc/rc5-proto.mjs [width] [part]
//   part: table | norm | detail | add | edit | roles | allfarms   (outputs: scripts/parity/s3-rc/out/rc5-proto-<width>-<part>.txt by redirect)
// Writes happen only inside the throw-away browser context.
import { chromium, openAs, tab, farm, show, wait, toasts, act, writes, toastStyles, view, modal, header, M, closeModal, rowByName, st } from './rc56-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'table';
const browser = await chromium.launch();
const saveBtn = (p, label = 'Əlavə et') => M(p).locator('button', { hasText: new RegExp(`^${label}$`) }).last();
const nameIn = (p) => M(p).locator('input').first();
// Close whatever modal is open: «Ləğv et», else the × (the first text-less button of the card).
async function closeAny(p) { for (let i = 0; i < 3 && (await modal(p)); i += 1) { const c = M(p).locator('button', { hasText: /^Ləğv et$/ }).last(); if (await c.count()) await c.click(); else await M(p).last().locator('button').filter({ hasNotText: /\S/ }).first().click().catch(() => {}); await wait(p, 300); } }
const sel = (p, opt) => M(p).locator('select').filter({ has: p.locator('option', { hasText: opt }) }).first();

try {
  const p = await openAs(browser, width);
  await tab(p, width, 'tasks');

  if (part === 'table') {
    show('T view', await view(p));
    show('T primary', await header(p).innerText().catch(() => null));
    const ban = p.locator('main span', { hasText: 'Norma necə' }).first();
    show('T banner box', await st(ban.locator('xpath=..'), ['backgroundColor', 'borderTopColor', 'borderRadius', 'padding', 'marginBottom', 'gap']));
    show('T banner text', await st(ban, ['fontSize', 'color', 'lineHeight']));
    show('T banner b', await st(ban.locator('b'), ['color', 'fontWeight']));
    show('T banner icon', await st(ban.locator('xpath=..').locator('svg, i').first(), ['color', 'width', 'height', 'marginTop']).catch(() => null));
    const th = p.locator('main table th').first();
    show('T th', await st(th, ['fontSize', 'color', 'fontWeight', 'padding', 'textTransform', 'letterSpacing', 'cursor']));
    show('T th last (empty) cursor', await st(p.locator('main table th').last(), ['cursor']));
    const r = rowByName(p, 'Budama');
    const tds = r.locator('td');
    show('T Budama row', await st(r, ['borderTopColor', 'height']));
    show('T Budama td0', await st(tds.nth(0), ['color', 'fontWeight', 'fontSize', 'padding', 'cursor']));
    show('T Budama td1', await st(tds.nth(1), ['color', 'fontSize', 'padding']));
    show('T Budama toggle', await st(tds.nth(3).locator('button'), ['fontSize', 'fontWeight', 'borderRadius', 'padding', 'borderTopColor', 'backgroundColor', 'color', 'gap']));
    show('T Budama toggle icon', await st(tds.nth(3).locator('svg').first(), ['width', 'height']).catch(() => null));
    show('T Budama input', await st(tds.nth(4).locator('input'), ['fontSize', 'borderTopColor', 'borderRadius', 'padding', 'maxWidth', 'color', 'width']));
    show('T Budama input attrs', await tds.nth(4).locator('input').evaluate((i) => [i.type, i.className, i.inputMode, i.getAttribute('maxlength')]));
    show('T Budama switch', await st(tds.nth(5).locator('button'), ['width', 'height', 'backgroundColor', 'borderRadius']));
    show('T Budama switch title', await tds.nth(5).locator('button').getAttribute('title'));
    const d = rowByName(p, 'Dərmanlama').locator('td');
    show('T Dərmanlama material text', await st(d.nth(3), ['color', 'fontSize']));
    show('T Məhsul yığımı status', await st(rowByName(p, 'Məhsul yığımı').locator('td').nth(5), ['color', 'fontSize']));
    show('T Scouting norm', await st(rowByName(p, 'Scouting').locator('td').nth(4), ['color', 'fontSize']));
    // hover a row
    await r.hover(); await wait(p, 200);
    show('T Budama hover bg', await r.evaluate((e) => getComputedStyle(e).backgroundColor));
    // Fertiqasiya switch (sysTasks): dims, toast; back
    const fsw = rowByName(p, 'Fertiqasiya').locator('td').nth(5).locator('button');
    show('T Fertiqasiya off', { toast: await act(p, () => fsw.click()), op: await rowByName(p, 'Fertiqasiya').evaluate((e) => e.style.opacity), styles: await toastStyles(p) });
    show('T Fertiqasiya on', { toast: await act(p, () => fsw.click()), op: await rowByName(p, 'Fertiqasiya').evaluate((e) => e.style.opacity) });
    // Budama off: row dims, toast; back on
    const bsw = tds.nth(5).locator('button');
    show('T Budama off', { toast: await act(p, () => bsw.click()), op: await r.evaluate((e) => e.style.opacity), title: await bsw.getAttribute('title') });
    show('T Budama on', { toast: await act(p, () => bsw.click()), op: await r.evaluate((e) => e.style.opacity) });
    // sort by Vahid
    await p.locator('main table th', { hasText: /^Vahid/ }).click(); await wait(p, 300);
    show('T sort Vahid asc', (await view(p)).rows.map((x) => x.cells[0] + '·' + x.cells[2]));
    await p.locator('main table th', { hasText: /^Vahid/ }).click(); await wait(p, 300);
    await p.locator('main table th', { hasText: /^Vahid/ }).click(); await wait(p, 300);
    // search
    const q = p.locator('main input[placeholder="bu siyahıda axtar…"]');
    for (const s of ['cərgə', 'tələb olunur', 'dərman', 'zzz']) { await q.fill(s); await wait(p, 250); const v = await view(p); show(`T search «${s}»`, { n: v.rowCount, rows: v.rows.map((x) => x.cells[0]) }); }
    await q.fill('');
  }

  if (part === 'norm') {
    const r = rowByName(p, 'Budama');
    const inp = r.locator('input');
    show('N Budama before', await inp.evaluate((i) => [i.value, i.placeholder]));
    await inp.focus(); await wait(p, 150);
    show('N focus + Tab (no typing)', { toast: await act(p, () => p.keyboard.press('Tab')), focused: await p.evaluate(() => document.activeElement?.tagName + '|' + (document.activeElement?.innerText || '').slice(0, 30)) });
    for (const v of ['0', '1,5', '1.5', '.', ',', '-3', '-', 'abc', '12abc', '  ', '400', '400']) {
      const tl = await act(p, () => inp.fill(v), 300);
      show(`N fill «${v}»`, { value: await inp.inputValue(), ph: await inp.getAttribute('placeholder'), toast: tl });
      }
    await inp.fill(''); await wait(p, 3300);
    show('N after clear', { value: await inp.inputValue(), ph: await inp.getAttribute('placeholder') });
    // typing per keystroke
    await inp.click();
    const tl = await act(p, () => inp.pressSequentially('25', { delay: 120 }), 300);
    show('N type «25» per key', { value: await inp.inputValue(), toast: tl });
    // Escape inside the input
    show('N Escape in input', { toast: await act(p, () => p.keyboard.press('Escape')), value: await inp.inputValue() });
    await inp.fill(''); await wait(p, 3300);
    // every row's norm cell at Quba Bağı
    show('N all norm cells', (await view(p)).rows.map((x) => `${x.cells[0]} → ${x.cells[4]}`));
    // material toggle: single and double click
    const tog = r.locator('button', { hasText: /Tələb olunur|Tələb olunmur/ });
    show('N toggle before', await tog.innerText());
    show('N toggle click', { toast: await act(p, () => tog.click()), label: await tog.innerText(), style: await st(tog, ['backgroundColor', 'color', 'borderTopColor']) });
    show('N toggle dblclick', { toast: await act(p, () => tog.dblclick(), 500), label: await tog.innerText() });
    // QA-SEZON: own norms, toggle on a farm key
    await farm(p, 'QA-SEZON');
    await tab(p, width, 'tasks');
    show('N QA-SEZON rows', (await view(p)).rows.map((x) => x.cells.join(' ¦ ')));
    const r2 = rowByName(p, 'QA-S Torpaq yumşaltma');
    show('N QA-S Torpaq yumşaltma input', await r2.locator('input').evaluate((i) => [i.value, i.placeholder]));
    // inheritance: a norm typed on QA-Bağ for Ot biçini shows on another orchard as placeholder
    await farm(p, 'QA-Bağ');
    await tab(p, width, 'tasks');
    show('N QA-Bağ rows', (await view(p)).rows.map((x) => x.cells.join(' ¦ ')));
  }

  if (part === 'detail') {
    const det = async (name) => {
      const r = rowByName(p, name);
      if (!(await r.count())) return show(`D ${name}`, 'row not found');
      await r.locator('td').first().click(); await wait(p, 400);
      show(`D ${name}`, await modal(p));
      await p.keyboard.press('Escape'); await wait(p, 200);
      const esc = Boolean(await modal(p));
      await p.mouse.click(5, 450); await wait(p, 200);
      show(`D ${name} open after Escape / outside`, [esc, Boolean(await modal(p))]);
      if (await modal(p)) { await M(p).locator('button').filter({ hasNotText: /\S/ }).first().click().catch(() => {}); await wait(p, 300); }
      if (await modal(p)) await closeModal(p);
    };
    for (const n of ['Budama', 'Məhsul yığımı', 'Scouting', 'Fertiqasiya', 'Dərmanlama']) await det(n);
    // other cells open the detail? (only the first cell has `open`)
    await rowByName(p, 'Budama').locator('td').nth(1).click(); await wait(p, 300);
    show('D click on Qrup cell opens', Boolean(await modal(p)));
    if (await modal(p)) await closeModal(p);
    await farm(p, 'QA-SEZON'); await tab(p, width, 'tasks');
    for (const n of ['Məhsul yığımı', 'Budama', 'Dərmanlama', 'Suvarma', 'QA-S Seyrəltmə', 'QA-S Torpaq yumşaltma']) await det(n);
    await farm(p, 'QA-Bağ'); await tab(p, width, 'tasks');
    for (const n of ['QA-Tor çəkmə', 'Məhsul yığımı', 'QA-Baxış işi']) await det(n);
    // detail «Redaktə et» → edit without «Sil»
    await rowByName(p, 'QA-Tor çəkmə').locator('td').first().click(); await wait(p, 400);
    const ed = M(p).locator('button', { hasText: /^Redaktə et$/ });
    if (await ed.count()) { await ed.click(); await wait(p, 400); show('D QA-Tor çəkmə → Redaktə et modal', await modal(p)); await closeModal(p); }
  }

  if (part === 'add') {
    await header(p).click(); await wait(p, 400);
    show('A open', await modal(p));
    show('A card', await st(M(p).last().locator('xpath=./*[1]'), ['width', 'borderRadius', 'padding', 'maxWidth']));
    show('A labels', await M(p).last().locator('label').evaluateAll((a) => a.map((l) => l.innerText.replace(/\n/g, ' '))));
    for (const v of ['', 'K', 'Kö', '  K  ', ' Kö ']) { await nameIn(p).fill(v); await wait(p, 150); show(`A name «${v}»`, (await modal(p)).buttons); }
    const unit = sel(p, 'cərgə');
    await unit.selectOption({ label: '+ Yeni vahid əlavə et' }); await wait(p, 250);
    await nameIn(p).fill('Kölgə işi');
    show('A new unit open', await modal(p));
    const nu = M(p).locator('input[placeholder^="yeni vahid adı"]'); const ns = M(p).locator('input[placeholder^="qısaltma"]');
    show('A new unit inputs style', [await st(nu, ['borderTopColor', 'backgroundColor', 'borderRadius', 'padding', 'fontSize', 'flexGrow']), await st(ns, ['flexGrow'])]);
    for (const [a, b] of [['', ''], ['b', ''], ['', 'b'], ['b', 'b'], [' ', 'b']]) { await nu.fill(a); await ns.fill(b); await wait(p, 150); show(`A new unit «${a}»/«${b}»`, (await modal(p)).buttons); }
    // duplicate by _nrmNm with a new unit: is the unit written?
    await nameIn(p).fill('budama'); await nu.fill('bağlama'); await ns.fill('bğl'); await wait(p, 150);
    show('A dup «budama» + new unit', { toast: await act(p, () => saveBtn(p).click(), 400), open: Boolean(await modal(p)), rows: (await view(p)).rowCount });
    // exact same name: silent close
    await header(p).click(); await wait(p, 400);
    await nameIn(p).fill('Budama');
    show('A dup exact «Budama»', { toast: await act(p, () => saveBtn(p).click(), 400), open: Boolean(await modal(p)), rows: (await view(p)).rowCount });
    // spelling variants
    for (const v of ['İplə Bağlama', 'iple baglama', 'Ot-biçini', 'MƏHSUL YIĞIMI']) {
      await header(p).click(); await wait(p, 300); await nameIn(p).fill(v);
      show(`A dup «${v}»`, { toast: await act(p, () => saveBtn(p).click(), 400), open: Boolean(await modal(p)) });
      if (await modal(p)) await closeModal(p);
      }
    // valid: Dərman-gübrə group + norm 400 on metr
    await header(p).click(); await wait(p, 400);
    await nameIn(p).fill('Kölgələmə toru');
    await sel(p, 'cərgə').selectOption({ label: 'metr' });
    await sel(p, 'Adi iş').selectOption({ label: 'Dərman-gübrə' });
    await M(p).locator('input[placeholder^="məs. 400"]').fill('400');
    // Escape / outside click on the add modal
    await p.keyboard.press('Escape'); await wait(p, 200); const e1 = Boolean(await modal(p));
    await p.mouse.click(5, 450); await wait(p, 200);
    show('A add modal open after Escape / outside', [e1, Boolean(await modal(p))]);
    show('A valid Kölgələmə toru', { toast: await act(p, () => saveBtn(p).dblclick(), 500), open: Boolean(await modal(p)) });
    show('A row Kölgələmə toru', await rowByName(p, 'Kölgələmə toru').evaluate((r) => [...r.querySelectorAll('td')].map((td) => { const i = td.querySelector('input'); return i ? `input[${i.value}|${i.placeholder}]` : td.innerText.trim(); })).catch(() => null));
    show('A rows count', (await view(p)).rowCount);
    show('A modal after the double click', await modal(p));
    await closeAny(p);
    // observation + norm (not saved), norm «0», «abc», «1,5»
    for (const [nm, un, norm, need] of [['Müşahidə turu', 'müşahidə', '5', 'Tələb olunmur'], ['Norma sıfır', 'ədəd', '0', 'Tələb olunur'], ['Norma hərf', 'kq', 'abc', 'Tələb olunmur'], ['Norma onluq', 'ha', '1,5', 'Tələb olunmur'], ['Yarpaq çiləmə', 'cərgə', '', 'Tələb olunmur']]) {
      await header(p).click(); await wait(p, 300);
      await nameIn(p).fill(nm);
      await sel(p, 'cərgə').selectOption({ label: un });
      await sel(p, 'Tələb olunmur').selectOption({ label: need });
      if (norm) await M(p).locator('input[placeholder^="məs. 400"]').fill(norm);
      const tl = await act(p, () => saveBtn(p).click(), 400);
      show(`A ${nm}`, { toast: tl, row: await rowByName(p, nm).evaluate((r) => [...r.querySelectorAll('td')].map((td) => { const i = td.querySelector('input'); const b = td.querySelector('button'); return i ? `input[${i.value}|${i.placeholder}]` : (b ? `btn[${b.innerText.trim() || b.title}]` : td.innerText.trim()); })).catch(() => null) });
      }
    // the new unit «bağlama» (written by the duplicate save?) in the unit list and the Vahidlər tab
    await header(p).click(); await wait(p, 300);
    show('A unit options after', (await modal(p)).fields.filter((f) => f.startsWith('select'))[0]);
    await closeModal(p);
    await tab(p, width, 'units');
    show('A units tab after', (await view(p)).rows.map((x) => x.cells.slice(0, 3).join(' · ')));
    await tab(p, width, 'tasks');
    // detail of a user task + delete through the pencil
    await rowByName(p, 'Kölgələmə toru').locator('td').first().click(); await wait(p, 400);
    show('A detail Kölgələmə toru', await modal(p));
    await M(p).locator('button', { hasText: /^Sil$/ }).click(); await wait(p, 300);
    show('A detail Sil → dialog', await modal(p));
    show('A delete', { toast: await act(p, () => M(p).locator('button', { hasText: /^Sil$/ }).last().click(), 400), row: await rowByName(p, 'Kölgələmə toru').count() });
  }

  if (part === 'edit') {
    await farm(p, 'QA-Bağ'); await tab(p, width, 'tasks');
    const r = rowByName(p, 'QA-Tor çəkmə');
    show('E QA-Bağ QA-Tor çəkmə row', await r.innerText());
    await r.locator('button[title="Redaktə et"]').click(); await wait(p, 400);
    show('E edit modal (locked unit)', await modal(p));
    const lock = M(p).locator('div', { hasText: /dəyişmir: bu növdə/ }).last();
    show('E lock box', await st(lock, ['borderTopColor', 'backgroundColor', 'borderRadius', 'padding', 'fontSize', 'color', 'minHeight']));
    show('E edit modal has «Sil»', await M(p).locator('button', { hasText: /^Sil$/ }).count());
    await closeModal(p);
    // the row's own trash button (task rows keep `isAct`: pencil + trash, P:9958; the P:10052 rewrite is not on this path)
    await r.locator('button[title="Sil"]').click(); await wait(p, 300);
    show('E row trash → delete dialog (2 entries)', await modal(p));
    await closeModal(p);
    // rename onto an existing task
    for (const v of ['Budama', 'budama', 'QA-Baxış işi']) {
      await r.locator('button[title="Redaktə et"]').click(); await wait(p, 300);
      await nameIn(p).fill(v);
      show(`E rename → «${v}»`, { toast: await act(p, () => saveBtn(p, 'Yadda saxla').click(), 400), open: Boolean(await modal(p)) });
      if (await modal(p)) await closeModal(p);
      }
    // save with no change
    await r.locator('button[title="Redaktə et"]').click(); await wait(p, 300);
    show('E save unchanged', { toast: await act(p, () => saveBtn(p, 'Yadda saxla').click(), 400), open: Boolean(await modal(p)) });
    // rename + norm: norm map moves to the new name, off key moves
    await rowByName(p, 'QA-Tor çəkmə').locator('button[title="Redaktə et"]').click(); await wait(p, 300);
    show('E prefill', (await modal(p)).fields);
    await nameIn(p).fill('QA-Tor çəkmə 2');
    await M(p).locator('input[placeholder^="məs. 400"]').fill('450');
    show('E rename + norm 450', { toast: await act(p, () => saveBtn(p, 'Yadda saxla').click(), 400), row: await rowByName(p, 'QA-Tor çəkmə 2').evaluate((r2) => [...r2.querySelectorAll('td')].map((td) => { const i = td.querySelector('input'); return i ? `input[${i.value}|${i.placeholder}]` : td.innerText.trim(); })).catch(() => null) });
    // after the rename the unit is no longer locked (entries keep the old name)
    await rowByName(p, 'QA-Tor çəkmə 2').locator('button[title="Redaktə et"]').click(); await wait(p, 300);
    show('E renamed edit modal', (await modal(p)).fields);
    await closeModal(p);
    // QA-SEZON: per-farm toggle key vs the edit form needMat (P:16506 drops only the global key)
    await farm(p, 'QA-SEZON'); await tab(p, width, 'tasks');
    const s = rowByName(p, 'QA-S Seyrəltmə');
    const tog = s.locator('button', { hasText: /Tələb olunur|Tələb olunmur/ });
    show('E Seyrəltmə toggle before', await tog.innerText());
    await tog.click(); await wait(p, 300);
    show('E Seyrəltmə toggle after', await tog.innerText());
    await s.locator('button[title="Redaktə et"]').click(); await wait(p, 300);
    show('E Seyrəltmə edit (unit free)', await modal(p));
    await sel(p, 'Tələb olunmur').selectOption({ label: 'Tələb olunmur' });
    await sel(p, 'cərgə').selectOption({ label: 'ədəd' });
    show('E Seyrəltmə save needMat=olunmur unit=ədəd', { toast: await act(p, () => saveBtn(p, 'Yadda saxla').click(), 400), row: await s.innerText() });
    // group Dərman-gübrə on edit
    await s.locator('button[title="Redaktə et"]').click(); await wait(p, 300);
    await sel(p, 'Adi iş').selectOption({ label: 'Dərman-gübrə' });
    await M(p).locator('input[placeholder^="məs. 400"]').fill('');
    show('E Seyrəltmə group dg + norm cleared', { toast: await act(p, () => saveBtn(p, 'Yadda saxla').click(), 400), row: await s.evaluate((r2) => [...r2.querySelectorAll('td')].map((td) => { const i = td.querySelector('input'); return i ? `input[${i.value}|${i.placeholder}]` : td.innerText.trim(); })) });
    // edit in «Bütün bağlar»: which orchard gets the norm
    await farm(p, 'Bütün bağlar'); await tab(p, width, 'tasks');
    const a = rowByName(p, 'QA-S Torpaq yumşaltma');
    show('E all farms user row', await a.innerText().catch(() => null));
    const pen = a.locator('button[title="Redaktə et"]');
    if (await pen.count()) {
      await pen.click(); await wait(p, 300);
      show('E all farms edit modal', await modal(p));
      await M(p).locator('input[placeholder^="məs. 400"]').fill('3');
      show('E all farms save norm 3', { toast: await act(p, () => saveBtn(p, 'Yadda saxla').click(), 400), row: await a.innerText() });
    }
  }

  if (part === 'roles') {
    for (const email of ['test@agroshefa.az', 'qa-baxis@qa.az', 'kamran@agroshefa.az']) {
      const q = await openAs(browser, width, email, false);
      if (width < 820) { await q.locator('button:visible').first().click(); await wait(q, 500); }
      const navs = await q.locator('.agri-nav').evaluateAll((a) => a.map((x) => x.innerText.trim()));
      show(`R ${email} nav`, navs);
      if (!navs.some((x) => /Reyestr/.test(x))) continue;
      await q.locator('.agri-nav', { hasText: 'Reyestr' }).first().click(); await wait(q, 800);
      await tab(q, width, 'tasks');
      show(`R ${email} farm`, await q.locator('header button, button').filter({ hasText: /Quba Bağı|Şamaxı|Bütün bağlar|QA-|qa-bağ|^Test/ }).first().innerText().catch(() => null));
      show(`R ${email} view`, await view(q));
      show(`R ${email} primary count`, await q.locator('main button.agri-btn').count());
      await rowByName(q, 'Budama').locator('td').first().click(); await wait(q, 400);
      show(`R ${email} detail Budama`, await modal(q));
      await q.keyboard.press('Escape');
    }
  }

  if (part === 'phone') {
    const v = await view(p);
    show('P view', { ...v, rows: v.rows.slice(0, 3) });
    show('P section select', await st(p.locator('select').filter({ has: p.locator('option[value="customers"]') }), ['height', 'fontSize', 'borderRadius']));
    const r = rowByName(p, 'Budama');
    if (await r.count()) {
      show('P Budama toggle', await st(r.locator('td').nth(3).locator('button'), ['fontSize']));
      show('P Budama input', await st(r.locator('td').nth(4).locator('input'), ['fontSize']));
      show('P table scroll parent', await p.locator('main table').last().evaluate((t) => { let e = t.parentElement; while (e && getComputedStyle(e).overflowX === 'visible') e = e.parentElement; return e ? `${e.tagName} overflowX ${getComputedStyle(e).overflowX} client ${e.clientWidth} scroll ${e.scrollWidth}` : 'none'; }));
      await r.locator('td').first().click(); await wait(p, 400);
      show('P detail Budama', await modal(p));
      await closeAny(p);
    }
    await header(p).click(); await wait(p, 400);
    show('P add modal', await modal(p));
    await closeAny(p);
  }

  if (part === 'allfarms') {
    await farm(p, 'Bütün bağlar'); await tab(p, width, 'tasks');
    show('F view', await view(p));
    show('F + click', { toast: await act(p, () => header(p).click(), 400), modal: Boolean(await modal(p)) });
    const r = rowByName(p, 'Budama');
    const tog = r.locator('button', { hasText: /Tələb olunur|Tələb olunmur/ });
    show('F toggle Budama', { toast: await act(p, () => tog.click()), label: await tog.innerText() });
    show('F switch Budama', { toast: await act(p, () => r.locator('td').nth(5).locator('button').click()), op: await r.evaluate((e) => e.style.opacity) });
    await r.locator('td').first().click(); await wait(p, 400);
    show('F detail Budama', await modal(p));
    await p.keyboard.press('Escape'); await closeModal(p);
    if (await modal(p)) await M(p).locator('button').first().click().catch(() => {});
    // after the global writes: what Quba Bağı shows
    await farm(p, 'Quba Bağı'); await tab(p, width, 'tasks');
    show('F back on Quba Bağı Budama', await rowByName(p, 'Budama').evaluate((r2) => [r2.style.opacity, ...[...r2.querySelectorAll('td')].map((td) => td.innerText.trim())]));
  }
} finally {
  await browser.close();
}
