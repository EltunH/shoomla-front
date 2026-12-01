// Group RS slices RS1a / RS1b (Registry «İşçilər», named staff), prototype side, owner data (Sahib, Quba Bağı unless
// named). Parts: list (banner, columns, cells, styles, row dim, primary), detail (monthly, hourly driver, leaver, daily
// driver on QA-SEZON, Escape / outside), add (form fields, Növ switch, driver modes, number / payday filters, gate,
// duplicates, double click, Escape / outside, focus + Tab, valid save + audit), edit (prefill, dates, leaver status
// past / future, rename onto another person, same value), delete (blocked by balance, warn, free + confirm), switch
// (off / on, double click, kassa cell), allfarms («Bütün bağlar»: rows, «Yeni işçi», save stop), roles (Mühasib),
// handover (Maliyyə salary card «İşçi əlavə et» with no staff, salary dialog «+ İşçi əlavə et (aylıq maaşlı)», the
// Məsrəf drawer person picker «+ Yeni işçi əlavə et… (tam forma)» and where the saved name goes), phone (390 cards).
// Writes happen only inside the throw-away browser context.
// Gate BG1b checker A: a copy of scripts/parity/s3-rs/rs1-proto.mjs that launches through the BG1b browser lock.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg1b/A-proto.mjs [width=1280] [part=all]
import {
  openAs, regTab, view, topModal, modalTexts, fillOv, selectOv, clickBtn, toasts, stored, lastAudit, styleOf,
  farm, show, wait, ovLoc, nav,
} from '../../s3-rs/rs-h.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
// «drawer» runs only the Məsrəf drawer half of «handover».
const on = (name) => part === 'all' || part === name || (name === 'handover' && part === 'drawer');
const browser = await launchLocked();

async function openStaff(email) {
  const p = await openAs(browser, width, email);
  await regTab(p, width, 'staff');
  return p;
}
const rowOf = (p, name) => p.locator('main table tbody tr').filter({ hasText: name }).first();
const saveBtn = async (p) => (await topModal(p))?.buttons.find((b) => /^(Əlavə et|Yadda saxla)\|/.test(b));
const staffCount = async (p) => ((await stored(p, 'userStaff')) || []).length;
async function run(name, fn) {
  if (!on(name)) return;
  try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 300)); }
}

try {
  await run('list', async () => {
    const p = await openStaff();
    show('L view', await view(p, 12));
    show('L banner', await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => /Adlı heyət/.test(d.innerText) && d.children.length >= 2 && getComputedStyle(d).borderRadius === '10px').map((d) => { const c = getComputedStyle(d); return { text: d.innerText.trim(), bg: c.backgroundColor, border: c.borderTopColor, pad: c.padding, mb: c.marginBottom, font: getComputedStyle(d.lastElementChild).fontSize, color: getComputedStyle(d.lastElementChild).color }; }).slice(-1)));
    show('L subtitle', await p.locator('main').getByText(/^Reyestr · \d+ qeyd$/).first().innerText().catch(() => null));
    show('L header buttons', await p.locator('main button.agri-btn, main button.agri-ghost').evaluateAll((a) => a.filter((b) => b.getBoundingClientRect().y < 200).map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${b.innerText.trim()}|${Math.round(r.width)}x${Math.round(r.height)}|${c.backgroundColor}|${c.color}|${c.fontSize}/${c.fontWeight}`; })));
    if (width >= 820) {
      const r = rowOf(p, 'Elnur Məmmədov');
      show('L Elnur cells style', await r.locator('td').evaluateAll((tds) => tds.map((td) => { const c = getComputedStyle(td); const r2 = td.getBoundingClientRect(); return `${td.innerText.trim().replace(/\n+/g, ' / ')}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.cursor}|${c.padding}|${Math.round(r2.width)}x${Math.round(r2.height)}`; })));
      show('L Elnur switch', await r.locator('td').nth(4).locator('button').first().evaluate((b) => { const c = getComputedStyle(b); const k = b.querySelector('span'); return { title: b.title, bg: c.backgroundColor, w: b.offsetWidth, h: b.offsetHeight, radius: c.borderRadius, knob: k ? `${k.offsetWidth}x${k.offsetHeight} left ${getComputedStyle(k).left} ${getComputedStyle(k).boxShadow}` : null }; }));
      show('L Elnur kassa', await styleOf(r.locator('td').nth(5).locator('button').first(), ['fontSize', 'fontWeight', 'color', 'padding', 'minHeight', 'textDecorationLine', 'cursor']));
      show('L Elnur kassa title', await r.locator('td').nth(5).locator('button').first().getAttribute('title'));
      show('L Elnur pencil', await styleOf(r.locator('td').nth(6).locator('button').first(), ['borderTopColor', 'borderRadius', 'backgroundColor', 'cursor']));
      show('L Nərmin status cell', await styleOf(rowOf(p, 'QA-Nərmin Testova').locator('td').nth(4), ['color', 'fontWeight', 'whiteSpace']));
      // Sort by «Ödəniş» (text compare: «2 ₼/motor-saat» vs «800 ₼/ay»), then the search.
      await p.locator('main table th', { hasText: /^Ödəniş$/i }).first().click(); await wait(p, 300);
      show('L sort Ödəniş asc', (await view(p, 12)).rows.map((r2) => r2.cells.slice(0, 3).join(' ¦ ')));
      await p.locator('main input[placeholder="bu siyahıda axtar…"]').fill('sürücü'); await wait(p, 300);
      show('L search «sürücü»', (await view(p, 12)).rows.map((r2) => r2.cells[0]));
      await p.locator('main input[placeholder="bu siyahıda axtar…"]').fill('çıxıb'); await wait(p, 300);
      show('L search «çıxıb» (status text)', (await view(p, 12)).rows.map((r2) => r2.cells[0]));
      await p.locator('main input[placeholder="bu siyahıda axtar…"]').fill(''); await wait(p, 300);
    }
    await farm(p, 'QA-SEZON');
    show('L QA-SEZON view', await view(p, 15));
    await farm(p, 'QA-SEZON-2');
    show('L QA-SEZON-2 (no staff) view', await view(p, 5));
    await p.context().close();
  });

  await run('detail', async () => {
    const p = await openStaff();
    for (const nm of ['Elnur Məmmədov', 'Mirzə Hüseynli', 'QA-Nərmin Testova', 'Bəxtiyar Vahabzadə']) {
      await p.locator('main').getByText(nm, { exact: true }).first().click(); await wait(p);
      show(`D ${nm}`, await topModal(p));
      if (nm === 'Elnur Məmmədov') {
        show('D texts', await modalTexts(p));
        await p.keyboard.press('Escape'); await wait(p, 250);
        show('D after Escape open', Boolean(await topModal(p)));
        await p.mouse.click(5, 300); await wait(p, 250);
        show('D after outside click open', Boolean(await topModal(p)));
      }
      await p.locator('[data-probe-ov] button').first().count();
      await (await ovLoc(p, 'button')).first().click(); await wait(p, 300);
    }
    // «Redaktə et» from the detail: the edit form, with or without «Sil».
    await p.locator('main').getByText('Elnur Məmmədov', { exact: true }).first().click(); await wait(p);
    await clickBtn(p, 'Redaktə et'); await wait(p);
    show('D → edit form buttons', (await topModal(p))?.buttons);
    await clickBtn(p, 'Ləğv et'); await wait(p);
    await farm(p, 'QA-SEZON');
    for (const nm of ['QA-S Kamran Sürücüyev', 'QA-S Fərid Saatçı', 'QA-S Aynur Qasımova']) {
      await p.locator('main').getByText(nm, { exact: true }).first().click(); await wait(p);
      show(`D QA-SEZON ${nm}`, (await topModal(p))?.text);
      await (await ovLoc(p, 'button')).first().click(); await wait(p, 300);
    }
    await p.context().close();
  });

  await run('add', async () => {
    const p = await openStaff();
    await clickBtn(p, 'Yeni işçi'); await wait(p);
    show('A form', await topModal(p));
    show('A texts', await modalTexts(p));
    show('A focus', await p.evaluate(() => `${document.activeElement?.tagName}|${document.activeElement?.innerText?.trim() ?? ''}|${document.activeElement?.placeholder ?? ''}`));
    await p.keyboard.press('Tab'); await wait(p, 150);
    show('A after Tab focus', await p.evaluate(() => `${document.activeElement?.tagName}|${document.activeElement?.innerText?.trim().slice(0, 30) ?? ''}|${document.activeElement?.placeholder ?? ''}`));
    await p.keyboard.press('Escape'); await wait(p, 250);
    show('A after Escape open', Boolean(await topModal(p)));
    await p.mouse.click(5, 300); await wait(p, 250);
    show('A after outside click open', Boolean(await topModal(p)));
    // Növ: Sürücü, the three pay modes, then Günəmuzd (category form), then back.
    await selectOv(p, 0, 'Sürücü');
    show('A Sürücü', await topModal(p));
    await selectOv(p, 2, 'Saatlıq (motor-saat)');
    show('A Sürücü + Saatlıq', (await topModal(p))?.fields);
    await selectOv(p, 2, 'Aylıq maaş');
    show('A Sürücü + Aylıq maaş', (await topModal(p))?.fields);
    await selectOv(p, 0, 'Günəmuzd');
    show('A Günəmuzd (category form)', await topModal(p));
    await selectOv(p, 0, 'Aylıq maaşlı');
    show('A back to Aylıq maaşlı', (await topModal(p))?.fields);
    // Gate and filters.
    for (const v of ['', 'Q', ' Q ', 'QA']) { await fillOv(p, 0, v); show(`A name «${v}» save`, await saveBtn(p)); }
    await fillOv(p, 0, 'QA-RS'); await fillOv(p, 1, 'Birinci');
    const inVal = async (i) => (await ovLoc(p, 'input:visible, textarea:visible')).nth(i).inputValue();
    await fillOv(p, 4, '5');
    for (const v of ['abc', '0', '-5', '12.5', '1,5', '800']) { await fillOv(p, 3, v); show(`A salary «${v}» (payday 5)`, { value: await inVal(3), save: await saveBtn(p) }); }
    for (const v of ['', 'Q', ' Q ', 'QA']) { await fillOv(p, 0, v); show(`A name «${v}» (salary 800, payday 5) save`, await saveBtn(p)); }
    await fillOv(p, 0, 'QA-RS');
    for (const v of ['', '0', '32', '9-3', '1-12', '1-9', '1-8', '5', 'a1–5x', '156-965', '1-', '-5', '05']) {
      await fillOv(p, 4, v);
      const m = await topModal(p);
      show(`A payday «${v}»`, { value: await inVal(4), err: m?.text.filter((t) => /^(Format|Gün 1|Aralı)/.test(t)), save: await saveBtn(p) });
    }
    show('A payday error style', await p.evaluate(() => { const e = [...document.querySelectorAll('div')].find((d) => /^(Format|Gün 1|Aralı)/.test(d.innerText?.trim() ?? '') && d.children.length === 0); return e ? `${getComputedStyle(e).fontSize}|${getComputedStyle(e).color}|${getComputedStyle(e).marginTop}` : null; }));
    await fillOv(p, 4, '1-5');
    await (await ovLoc(p, 'input[type="date"]')).first().fill('2026-09-01'); await wait(p, 200);
    const n0 = await staffCount(p);
    // Double click on «Əlavə et».
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().width > 0 && x.innerText.trim() === 'Əlavə et').at(-1); b?.click(); b?.click(); });
    await wait(p, 700);
    show('A double click: staff added / toast / audit', [(await staffCount(p)) - n0, await toasts(p), await lastAudit(p)]);
    show('A new row', (await view(p, 20)).rows.find((r) => /QA-RS Birinci/.test(r.cells[0])));
    show('A stored', ((await stored(p, 'userStaff')) || []).find((x) => x.name === 'QA-RS'));
    // Duplicates: exact, case / accents, a category name, a system user name.
    for (const [nm, sn] of [['QA-RS', 'Birinci'], ['qa-rs', 'BIRINCI'], ['Elnur', 'Memmedov'], ['Dəvəçidən', 'gələnlər'], ['Kamran', 'Vəliyev']]) {
      await clickBtn(p, 'Yeni işçi'); await wait(p);
      await fillOv(p, 0, nm); await fillOv(p, 1, sn); await fillOv(p, 3, '500'); await fillOv(p, 4, '5');
      const c0 = await staffCount(p);
      await clickBtn(p, 'Əlavə et'); await wait(p, 600);
      show(`A dup «${nm} ${sn}»: modal open / added / toast`, [Boolean(await topModal(p)), (await staffCount(p)) - c0, await toasts(p)]);
      if (await topModal(p)) await clickBtn(p, 'Ləğv et');
      await wait(p, 300);
    }
    // Daily driver without a rate: the gate.
    await clickBtn(p, 'Yeni işçi'); await wait(p);
    await selectOv(p, 0, 'Sürücü'); await fillOv(p, 0, 'QA-RS'); await fillOv(p, 1, 'Sürücü');
    show('A daily driver no rate save', await saveBtn(p));
    await fillOv(p, 2, '40');
    show('A daily driver 40 save', await saveBtn(p));
    await clickBtn(p, 'Əlavə et'); await wait(p, 600);
    show('A daily driver saved toast / audit / row', [await toasts(p), await lastAudit(p), (await view(p, 20)).rows.find((r) => /QA-RS Sürücü/.test(r.cells[0]))]);
    await p.context().close();
  });

  await run('edit', async () => {
    const p = await openStaff();
    const pencil = (nm) => rowOf(p, nm).locator('button[title="Redaktə et"]').first();
    await pencil('Elnur Məmmədov').click(); await wait(p);
    show('E form Elnur', await topModal(p));
    show('E texts', await modalTexts(p));
    // Same value save.
    const a0 = ((await stored(p, 'userAudit')) || []).length;
    await clickBtn(p, 'Yadda saxla'); await wait(p, 600);
    show('E same value: toast / audits added / audit', [await toasts(p), ((await stored(p, 'userAudit')) || []).length - a0, await lastAudit(p)]);
    // Leaver in the future, then in the past, then before the hire date.
    await pencil('Bəxtiyar Vahabzadə').click(); await wait(p);
    const dates = await ovLoc(p, 'input[type="date"]');
    show('E date fields', await dates.count());
    await dates.nth(1).fill('2026-12-31'); await wait(p, 200);
    await clickBtn(p, 'Yadda saxla'); await wait(p, 600);
    show('E leftOn future: toast / audit / row', [await toasts(p), await lastAudit(p), (await view(p, 20)).rows.find((r) => /Bəxtiyar/.test(r.cells[0]))]);
    await pencil('Bəxtiyar Vahabzadə').click(); await wait(p);
    await (await ovLoc(p, 'input[type="date"]')).nth(0).fill('2026-10-10');
    await (await ovLoc(p, 'input[type="date"]')).nth(1).fill('2026-10-01'); await wait(p, 200);
    await clickBtn(p, 'Yadda saxla'); await wait(p, 600);
    show('E leftOn < hiredOn: modal open / toast', [Boolean(await topModal(p)), await toasts(p)]);
    await (await ovLoc(p, 'input[type="date"]')).nth(1).fill('2026-11-01'); await wait(p, 200);
    await clickBtn(p, 'Yadda saxla'); await wait(p, 600);
    show('E leftOn past: toast / audit / row', [await toasts(p), await lastAudit(p), (await view(p, 20)).rows.find((r) => /Bəxtiyar/.test(r.cells[0]))]);
    // Rename onto another person (no duplicate check on edit, map §4).
    await pencil('Mirzə Hüseynli').click(); await wait(p);
    show('E form Mirzə (driver)', await topModal(p));
    await fillOv(p, 0, 'Elnur'); await fillOv(p, 1, 'Məmmədov');
    await clickBtn(p, 'Yadda saxla'); await wait(p, 600);
    show('E rename onto Elnur: modal open / toast / rows', [Boolean(await topModal(p)), await toasts(p), (await view(p, 20)).rows.map((r) => r.cells[0])]);
    if (await topModal(p)) await clickBtn(p, 'Ləğv et');
    await p.context().close();
  });

  await run('delete', async () => {
    const p = await openStaff();
    for (const nm of ['Elnur Məmmədov', 'Bəxtiyar Vahabzadə', 'QA-Nərmin Testova']) {
      await rowOf(p, nm).locator('button[title="Redaktə et"]').first().click(); await wait(p);
      await clickBtn(p, 'Sil'); await wait(p);
      show(`X ${nm}`, await topModal(p));
      await p.keyboard.press('Escape'); await wait(p, 200);
      show(`X ${nm} after Escape open`, Boolean(await topModal(p)));
      await clickBtn(p, 'Ləğv et'); await wait(p, 300);
    }
    // Free delete: a new person, confirm, double click.
    await clickBtn(p, 'Yeni işçi'); await wait(p);
    await fillOv(p, 0, 'QA-RS'); await fillOv(p, 1, 'Silinən'); await fillOv(p, 3, '500'); await fillOv(p, 4, '5');
    await clickBtn(p, 'Əlavə et'); await wait(p, 600);
    await p.locator('main').getByText('QA-RS Silinən', { exact: true }).first().click(); await wait(p);
    show('X detail new', (await topModal(p))?.buttons);
    await clickBtn(p, 'Sil'); await wait(p);
    show('X free dialog', await topModal(p));
    const c0 = await staffCount(p);
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().width > 0 && x.innerText.trim() === 'Sil').at(-1); b?.click(); b?.click(); });
    await wait(p, 700);
    show('X confirm (double click): removed / toast / audit', [c0 - (await staffCount(p)), await toasts(p), await lastAudit(p)]);
    await p.context().close();
  });

  await run('switch', async () => {
    const p = await openStaff();
    const sw = () => rowOf(p, 'Elnur Məmmədov').locator('td').nth(4).locator('button').first();
    await sw().click(); await wait(p, 500);
    show('S off', [(await view(p, 20)).rows.find((r) => /Elnur/.test(r.cells[0])), await toasts(p), await lastAudit(p), Object.keys((await stored(p, 'userRegOff')) || {}).filter((k) => /Elnur/.test(k))]);
    show('S off switch', await sw().evaluate((b) => `${b.title}|${getComputedStyle(b).backgroundColor}`));
    await sw().click(); await wait(p, 500);
    show('S on', [await toasts(p), await lastAudit(p)]);
    await sw().dblclick(); await wait(p, 600);
    show('S double click: final state / keys', [await sw().evaluate((b) => b.title), Object.keys((await stored(p, 'userRegOff')) || {}).filter((k) => /Elnur/.test(k))]);
    // Kassa summary click (Sahib) on a staff row: the shared modal (RS3a owns it).
    await rowOf(p, 'Elnur Məmmədov').locator('td').nth(5).locator('button').first().click(); await wait(p);
    show('S kassa modal', await topModal(p));
    await clickBtn(p, 'Bağla');
    await p.context().close();
  });

  await run('allfarms', async () => {
    const p = await openStaff();
    await farm(p, 'Bütün bağlar');
    show('F view', await view(p, 25));
    show('F banners', await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => getComputedStyle(d).borderRadius === '10px' && /Bütün bağlar|Adlı heyət/.test(d.innerText) && d.children.length >= 2).map((d) => d.innerText.trim().slice(0, 80))));
    const ok = await clickBtn(p, 'Yeni işçi'); await wait(p);
    show('F primary present / modal', [ok, await topModal(p)]);
    if (await topModal(p)) {
      await fillOv(p, 0, 'QA-RS'); await fillOv(p, 1, 'Hamısı'); await fillOv(p, 3, '500'); await fillOv(p, 4, '5');
      const c0 = await staffCount(p);
      await clickBtn(p, 'Əlavə et'); await wait(p, 600);
      show('F save: modal open / added / toast', [Boolean(await topModal(p)), (await staffCount(p)) - c0, await toasts(p)]);
      if (await topModal(p)) await clickBtn(p, 'Ləğv et');
    }
    await p.context().close();
  });

  await run('roles', async () => {
    for (const email of ['test@agroshefa.az', 'qa-baxis@qa.az']) {
      const p = await openAs(browser, width, email);
      await regTab(p, width, 'staff');
      show(`R ${email} view`, await view(p, 6));
      show(`R ${email} primary`, await p.locator('main button', { hasText: 'Yeni işçi' }).count());
      const first = (await view(p, 1)).rows[0]?.cells[0] ?? (await view(p, 1)).cards[0]?.text.split(' | ')[0];
      if (first) { await p.locator('main').getByText(first, { exact: true }).first().click(); await wait(p); show(`R ${email} detail`, await topModal(p)); }
      await p.context().close();
    }
    for (const email of ['qa-operator@qa.az', 'qa-aqronom@qa.az', 'kamran@agroshefa.az']) {
      const p = await openAs(browser, width, email, false);
      show(`R ${email} has Reyestr`, await nav(p, width, 'Reyestr'));
      await p.context().close();
    }
  });

  await run('handover', async () => {
    if (part !== 'drawer') {
    const p = await openAs(browser, width);
    await nav(p, width, 'Maliyyə');
    await farm(p, 'QA-SEZON-2');
    await p.locator('main button, main div').filter({ hasText: /^Məsrəf$/ }).first().click().catch(() => {}); await wait(p, 700);
    const card = () => p.evaluate(() => { const h = [...document.querySelectorAll('main div')].find((d) => d.innerText.trim() === 'Aylıq maaşlar'); return h?.parentElement?.parentElement?.innerText.split('\n').filter(Boolean); });
    show('H salary card (no staff)', await card());
    const add = p.locator('main button', { hasText: /^İşçi əlavə et$/ });
    show('H «İşçi əlavə et» style', (await add.count()) ? await styleOf(add.first(), ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'padding']) : null);
    if (await add.count()) {
      await add.first().click(); await wait(p);
      show('H form from the salary card', await topModal(p));
      await fillOv(p, 0, 'QA-RS'); await fillOv(p, 1, 'Maaşlı'); await fillOv(p, 3, '600'); await fillOv(p, 4, '1-5');
      await clickBtn(p, 'Əlavə et'); await wait(p, 700);
      show('H saved: toast / audit / card', [await toasts(p), await lastAudit(p), await card()]);
    }
    // Salary dialog of Quba Bağı: the dashed «+ İşçi əlavə et (aylıq maaşlı)» row.
    await farm(p, 'Quba Bağı');
    await p.locator('main div').filter({ hasText: /^Məsrəf$/ }).first().click().catch(() => {}); await wait(p, 500);
    const open = p.locator('main button', { hasText: /^Maaş hesabla$/ });
    if (await open.count()) {
      await open.first().click(); await wait(p, 800);
      const m = await topModal(p);
      show('H salary dialog buttons', m?.buttons.filter((b) => /İşçi əlavə et/.test(b)));
      show('H salary dialog names', m?.text.slice(0, 30));
      const addRow = (await ovLoc(p, 'button')).filter({ hasText: /İşçi əlavə et \(aylıq maaşlı\)/ });
      if (await addRow.count()) {
        await addRow.first().click(); await wait(p, 600);
        show('H after the dashed row: top modal', await topModal(p));
        await clickBtn(p, 'Ləğv et'); await wait(p, 300);
        show('H after Ləğv et: salary dialog still open', (await topModal(p))?.text.slice(0, 3));
      }
    }
    await p.context().close();
    }
    // Məsrəf drawer person picker: «+ Yeni işçi əlavə et… (tam forma)» and the hand-over of the saved name.
    const q = await openAs(browser, width);
    await nav(q, width, 'Maliyyə');
    await q.locator('main div').filter({ hasText: /^Məsrəf$/ }).first().click().catch(() => {}); await wait(q, 600);
    const head = q.locator('main button.agri-btn').last();
    show('H Məsrəf primary', await head.innerText().catch(() => null));
    await head.click().catch(() => {}); await wait(q, 900);
    const fullRow = q.getByText('+ Yeni işçi əlavə et… (tam forma)', { exact: true });
    show('H drawer full-form rows before opening a picker', await fullRow.count());
    const pick = q.locator('input[placeholder="işçi axtar…"]');
    show('H drawer picker inputs', await pick.evaluateAll((a) => a.filter((i) => i.getBoundingClientRect().width > 0).map((i) => i.placeholder)));
    for (let i = 0; i < Math.min(await pick.count(), 4); i++) {
      const inp = pick.nth(i);
      if (!(await inp.isVisible())) continue;
      await inp.click(); await wait(q, 400);
      if (await fullRow.count()) {
        show(`H picker ${i} has full-form row`, await fullRow.first().evaluate((e) => `${e.innerText}|${getComputedStyle(e).color}|${getComputedStyle(e).fontWeight}`));
        await fullRow.first().click(); await wait(q, 600);
        const m = await topModal(q);
        show(`H picker ${i} → modal`, m && { box: m.box, title: m.text.slice(0, 3), fields: m.fields });
        if (m) {
          await fillOv(q, 0, `QA-RS${i}`); await fillOv(q, 1, 'Drawer'); await fillOv(q, 3, '700'); await fillOv(q, 4, '5');
          await clickBtn(q, 'Əlavə et'); await wait(q, 700);
          show(`H picker ${i} saved: toast / picker value`, [await toasts(q), await inp.inputValue().catch(() => null)]);
        }
        break;
      }
      await q.keyboard.press('Escape'); await wait(q, 200);
    }
    await q.context().close();
  });

  await run('phone', async () => {
    const p = await openStaff();
    show('P view', await view(p, 8));
    await p.locator('main').getByText('Elnur Məmmədov', { exact: true }).first().click(); await wait(p);
    show('P detail Elnur', await topModal(p));
    await (await ovLoc(p, 'button')).first().click(); await wait(p, 300);
    await clickBtn(p, 'Yeni işçi'); await wait(p);
    show('P add form', await topModal(p));
    await clickBtn(p, 'Ləğv et'); await wait(p, 300);
    const red = p.locator('main button', { hasText: /^Redaktə$/ });
    if (await red.count()) { await red.first().click(); await wait(p); show('P card «Redaktə» → form', await topModal(p)); }
    await p.context().close();
  });
} finally {
  await browser.close();
}
