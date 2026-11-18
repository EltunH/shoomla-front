// Group RS slice RS3 (registry «Sistem girişi & Rollar»), prototype side, owner data (Sahib, Quba Bağı unless named).
// Parts: users (table frame, cells, styles, kassa summaries), userform (create / edit form, gate, e-mail checks,
// duplicates, edit clash, double click, Escape / outside), switch (deactivate / restore, double click, sign-in of a
// deactivated account), link («İşçi qeydi» «qeydə bax»), kassa (summary button, modal for a user / staff / Sahib,
// toggles per farm and direction, lock delegation), roles (matrix, role modal, segment picks, «Rolu sil», «Yeni rol»,
// a new role's sign-in), readonly (Mühasib), writer (a non-Sahib role with Reyestr «Tam»).
// Every write happens in a throw-away browser context seeded from the owner data: the owner file is never touched.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-rs/rs3-proto.mjs [width=1280] [part=all]
import {
  chromium, openAs, nav, regTab, farm, topModal, fillOv, selectOv, clickBtn, toasts, stored, lastAudit, styleOf, ovLoc,
  show, wait,
} from './rs-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const browser = await chromium.launch();
// The toast stack holds «✓» / «!» glyphs and the «×» close button as their own lines: keep the message lines, with
// the glyph of each message in front («✓ text» success, «! text» error).
const lastToast = async (p) => {
  const lines = await toasts(p);
  const msgs = [];
  for (let i = 0; i < lines.length; i += 1) if (lines[i].length > 1) msgs.push(`${lines[i - 1]?.length === 1 && lines[i - 1] !== '×' ? lines[i - 1] + ' ' : ''}${lines[i]}`);
  return msgs.at(-1) ?? '';
};

async function openUsers(email) {
  const p = await openAs(browser, width, email);
  await regTab(p, width, 'users');
  return p;
}

/** Both tables of the tab (users, matrix) with cells; switch / buttons described. */
const tables = (p, max = 14) => p.evaluate((max) => [...document.querySelectorAll('main table')].filter((t) => t.getBoundingClientRect().width > 0).map((t) => {
  const r = t.getBoundingClientRect(); const sc = t.parentElement;
  return {
    box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
    scroller: `${sc.clientWidth}/${sc.scrollWidth}|${getComputedStyle(sc).overflowX}`,
    cols: [...t.querySelectorAll('thead th')].map((h) => `${h.innerText.trim()}${h.querySelector('button') ? ' [pencil «' + h.querySelector('button').title + '»]' : ''}`),
    rows: [...t.querySelectorAll('tbody tr')].slice(0, max).map((tr) => [...tr.children].map((td) => {
      const sw = [...td.querySelectorAll('button')].find((b) => b.querySelector('span') && getComputedStyle(b).width === '40px');
      if (sw) return `[sw ${getComputedStyle(sw).backgroundColor} «${sw.title}»]`;
      const b = td.querySelector('button');
      const tx = td.innerText.trim().replace(/\n+/g, ' / ');
      if (b && !tx) return `[btn ${b.title}]`;
      if (b) return `${tx} {btn ${getComputedStyle(b).color} «${b.title}»}${td.querySelectorAll('button').length > 1 ? ' +' + (td.querySelectorAll('button').length - 1) + 'btn' : ''}`;
      return `${tx}${td.title ? ` «${td.title}» ${getComputedStyle(td).color}` : ''}`;
    })),
    rowCount: t.querySelectorAll('tbody tr').length,
  };
}), max);

const userRow = (p, name) => p.locator('main table').first().locator('tbody tr', { hasText: name }).first();

async function signOutIn(p, email) {
  if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 400); }
  await p.locator('.agri-nav', { hasText: 'Çıxış' }).first().click();
  await wait(p, 700);
  await p.locator('input').first().fill(email);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await wait(p, 250);
  // Read the refusal text from the toast stack and from the whole page (whichever shows it).
  return { toast: await lastToast(p), page: await p.evaluate(() => document.body.innerText.split('\n').map((t) => t.trim()).filter((t) => /deaktiv edilib|hesab tapılmadı|modul icazəsi|dondurul/.test(t))) };
}

async function newUser(p, name, email, role, scope) {
  await p.locator('main button', { hasText: 'Yeni istifadəçi' }).first().click();
  await wait(p);
  await fillOv(p, 0, name);
  await fillOv(p, 1, email);
  if (role) await selectOv(p, 0, role);
  if (scope) await selectOv(p, 1, scope);
  await clickBtn(p, 'Əlavə et');
  await wait(p, 600);
  return lastToast(p);
}

const openRoleModal = (p, role) => p.evaluate((rn) => {
  const th = [...document.querySelectorAll('main th')].find((h) => h.textContent.trim().toLowerCase() === rn.toLowerCase());
  th?.querySelector('button')?.click();
  return !!th?.querySelector('button');
}, role);

/** Click a segment button of one module row in the role modal; returns the row's buttons with colours. */
const seg = (p, module, label) => p.evaluate(({ module, label }) => {
  const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).zIndex === '80').at(-1);
  const row = [...(ov?.querySelectorAll('div') ?? [])].find((d) => d.children.length === 2 && d.firstElementChild.innerText.trim() === module);
  const bs = [...(row?.querySelectorAll('button') ?? [])];
  if (label) bs.find((x) => x.innerText.trim() === label)?.click();
  return bs.map((x) => `${x.innerText.trim()} ${getComputedStyle(x).backgroundColor}`);
}, { module, label });

try {
  if (on('users')) {
    const p = await openUsers();
    show('U1 title / subtitle / primary', await p.evaluate(() => { const m = document.querySelector('main'); const h = [...m.querySelectorAll('div')].find((d) => getComputedStyle(d).fontSize === '22px'); return [h?.innerText, h?.nextElementSibling?.innerText, [...m.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().y < 200 && b.getBoundingClientRect().width > 0).map((b) => b.innerText.trim())]; }));
    show('U1b banner', await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.style.background === 'rgb(248, 250, 252)' && d.style.borderRadius === '10px').map((d) => d.innerText.trim())));
    show('U1c search / cards present', await p.evaluate(() => [!!document.querySelector('main input[placeholder="bu siyahıda axtar…"]'), [...document.querySelectorAll('main div')].filter((d) => d.style.cursor === 'pointer' && d.style.borderRadius === '12px' && d.getClientRects().length).length]));
    const t = await tables(p, 14);
    show('U2 users table', t[0]);
    show('U3 matrix', t[1]);
    show('U4 users card head', await styleOf(p.locator('main div', { hasText: /^İstifadəçilər$/ }).last(), ['fontSize', 'fontWeight', 'padding', 'borderBottomColor']));
    show('U4b users th', await styleOf(p.locator('main table').first().locator('th').first(), ['fontSize', 'fontWeight', 'color', 'padding', 'textTransform', 'backgroundColor']));
    show('U4c users th 2', await styleOf(p.locator('main table').first().locator('th').nth(1), ['padding']));
    show('U4d td name / td role', [await styleOf(p.locator('main table').first().locator('tbody tr').first().locator('td').first(), ['padding']), await styleOf(p.locator('main table').first().locator('tbody tr').first().locator('td').nth(1), ['padding', 'fontSize', 'color'])]);
    show('U5 avatar', await styleOf(p.locator('main table').first().locator('tbody tr').first().locator('td').first().locator('span').first(), ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderRadius']));
    show('U5b role pill', await styleOf(p.locator('main table').first().locator('tbody tr').first().locator('td').nth(1).locator('span').first(), ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderRadius', 'padding']));
    show('U5c status badge base', await styleOf(p.locator('main table').first().locator('tbody tr').first().locator('td').nth(3).locator('span').first(), ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderRadius', 'padding']));
    show('U5d note line Test Testov', await styleOf(userRow(p, 'Test Testov').locator('td').first().locator('div', { hasText: /^Terbiyesiz/ }).last(), ['fontSize', 'color', 'maxWidth']));
    show('U5e kassa button', await styleOf(userRow(p, 'Test Testov').locator('td').nth(4).locator('button'), ['fontSize', 'fontWeight', 'color', 'padding', 'minHeight', 'textDecorationLine', 'cursor']));
    show('U5f «—» İşçi qeydi', await styleOf(userRow(p, 'Test Testov').locator('td').nth(5), ['fontSize', 'color']));
    show('U5g footer', await p.evaluate(() => { const d = [...document.querySelectorAll('main div')].find((x) => x.innerText.trim().startsWith('Rollar hazırda')); const c = getComputedStyle(d); return [d.innerText, c.fontSize, c.color, c.lineHeight, c.padding]; }));
    show('U6 matrix head', await p.evaluate(() => { const s = [...document.querySelectorAll('main span')].find((x) => x.innerText.trim() === 'Rol – icazə matrisi'); const h = s.parentElement; return [h.innerText.replace(/\n+/g, ' | '), getComputedStyle(s).fontSize, getComputedStyle(s).fontWeight]; }));
    show('U6b Yeni rol btn', await styleOf(p.locator('main button', { hasText: 'Yeni rol' }), ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'padding']));
    show('U6c matrix th / cell', [await styleOf(p.locator('main table').nth(1).locator('th').nth(1), ['fontSize', 'fontWeight', 'color', 'padding', 'textAlign', 'whiteSpace']), await styleOf(p.locator('main table').nth(1).locator('tbody tr').first().locator('td').nth(1), ['fontSize', 'fontWeight', 'color', 'padding', 'textAlign'])]);
    // A long note is cut to 45 + «…»: write one through the edit form in this context.
    await userRow(p, 'Kamran Vəliyev').locator('button[title="Redaktə et"]').click();
    await wait(p);
    await fillOv(p, 2, 'Bu çox uzun qeyddir, qırx beş simvoldan uzundur və kəsilməlidir axırda');
    await clickBtn(p, 'Yadda saxla');
    await wait(p, 600);
    show('U7 long note cut', await userRow(p, 'Kamran Vəliyev').locator('td').first().innerText());
    // Kassa summary of a person with every farm (scope «Bütün bağlar»): turn one farm on, see the farm prefix.
    await userRow(p, 'Test Testov').locator('td').nth(4).locator('button').click();
    await wait(p);
    show('U8 kassa modal Test Testov (all farms)', await topModal(p));
    await (await ovLoc(p, 'button')).filter({ hasText: 'Pul verir' }).first().click();
    await wait(p, 400);
    await (await ovLoc(p, 'button')).filter({ hasText: 'Dövr kilidini idarə edir' }).click();
    await wait(p, 400);
    await clickBtn(p, 'Bağla');
    await wait(p);
    show('U8b summary after one farm + lock', await userRow(p, 'Test Testov').locator('td').nth(4).innerText());
    show('U9 other summaries', await p.evaluate(() => [...document.querySelectorAll('main table')[0].querySelectorAll('tbody tr')].map((tr) => `${tr.children[0].innerText.split('\n')[1] ?? ''} = ${tr.children[4].innerText.trim()}`)));
    await p.context().close();
  }

  if (on('userform')) {
    const p = await openUsers();
    await p.locator('main button', { hasText: 'Yeni istifadəçi' }).first().click();
    await wait(p);
    show('F1 new user form', await topModal(p));
    show('F1b focused element', await p.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.innerText?.slice(0, 30) ?? ''}`));
    await p.keyboard.press('Escape'); await wait(p, 200);
    show('F2 Escape keeps open', !!(await topModal(p)));
    await p.mouse.click(5, 450); await wait(p, 200);
    show('F2b outside click keeps open', !!(await topModal(p)));
    for (const [n, e] of [['', ''], ['Q', 'qa'], ['QA', 'q'], ['QA', 'qa'], ['  Q  ', 'qa']]) {
      await fillOv(p, 0, n); await fillOv(p, 1, e);
      show(`F3 gate name «${n}» e-mail «${e}»`, (await topModal(p)).buttons.find((b) => b.startsWith('Əlavə et')));
    }
    // A fresh name per accepted e-mail, so a later e-mail is not refused by the name rule.
    let k = 0;
    await fillOv(p, 0, `QA E-poçt ${k}`);
    for (const e of ['qamap', '@x.az', 'a@', 'ab@c', ' SAHIB@agroshefa.az ', 'Test@AgroShefa.az', 'gunel@agroshefa.az', 'kamran@agroshefa.az']) {
      await fillOv(p, 1, e);
      const n0 = (await stored(p, 'userSysUsers')).length;
      await clickBtn(p, 'Əlavə et'); await wait(p, 500);
      const open = !!(await topModal(p));
      show(`F4 e-mail «${e}»`, { toast: await lastToast(p), open, added: (await stored(p, 'userSysUsers')).length - n0, audit: open ? null : (await lastAudit(p))[0] });
      if (!open) { k += 1; await p.waitForTimeout(3300); await p.locator('main button', { hasText: 'Yeni istifadəçi' }).first().click(); await wait(p); await fillOv(p, 0, `QA E-poçt ${k}`); }
      else await p.waitForTimeout(3300);
    }
    for (const n of ['Zaur Əliyev', 'zaur eliyev', 'ELÇİN ŞƏFA', 'Rəşad-Hüseynov']) {
      await fillOv(p, 0, n); await fillOv(p, 1, 'yeni-dup@agroshefa.az');
      const n0 = (await stored(p, 'userSysUsers')).length;
      await clickBtn(p, 'Əlavə et'); await wait(p, 500);
      const open = !!(await topModal(p));
      show(`F5 name «${n}»`, { toast: await lastToast(p), open, added: (await stored(p, 'userSysUsers')).length - n0 });
      if (!open) { await p.locator('main button', { hasText: 'Yeni istifadəçi' }).first().click(); await wait(p); }
    }
    // Valid with untouched selects, then a second one with role and scope picked.
    await fillOv(p, 0, 'QA Map İstifadəçi'); await fillOv(p, 1, 'qamap@agroshefa.az');
    await clickBtn(p, 'Əlavə et'); await wait(p, 600);
    show('F6 valid untouched selects', { toast: await lastToast(p), audit: (await lastAudit(p))[0], row: await userRow(p, 'QA Map İstifadəçi').innerText().catch(() => null), stored: (await stored(p, 'userSysUsers')).at(-1) });
    await p.waitForTimeout(3300);
    show('F6b second valid with role + scope', await newUser(p, 'QA Map İki', 'qamap2@agroshefa.az', 'Aqronom', 'Şamaxı Bağı'));
    show('F6c audit', (await lastAudit(p))[0]);
    // Double click on «Əlavə et».
    await p.locator('main button', { hasText: 'Yeni istifadəçi' }).first().click(); await wait(p);
    await fillOv(p, 0, 'QA Dbl'); await fillOv(p, 1, 'qadbl@agroshefa.az');
    const n1 = (await stored(p, 'userSysUsers')).length;
    await (await ovLoc(p, 'button')).filter({ hasText: /^Əlavə et$/ }).dblclick(); await wait(p, 700);
    show('F7 double click add', { added: (await stored(p, 'userSysUsers')).length - n1, open: !!(await topModal(p)), anyOtherModal: (await topModal(p))?.text?.slice(0, 2) ?? null });
    if (await topModal(p)) await clickBtn(p, 'Ləğv et');
    await wait(p, 300);
    // Edit: prefill, «@» toast, e-mail clash with another account, rename, no «Sil».
    await userRow(p, 'QA Map İstifadəçi').locator('button[title="Redaktə et"]').click(); await wait(p);
    show('F8 edit form', await topModal(p));
    await fillOv(p, 1, 'qamap-yox');
    await clickBtn(p, 'Yadda saxla'); await wait(p, 500);
    show('F9 edit bad e-mail', { toast: await lastToast(p), open: !!(await topModal(p)) });
    await fillOv(p, 1, 'Test@agroshefa.az');
    await clickBtn(p, 'Yadda saxla'); await wait(p, 600);
    show('F10 edit e-mail clash test@', { toast: await lastToast(p), open: !!(await topModal(p)), audit: (await lastAudit(p))[0], sameEmail: (await stored(p, 'userSysUsers')).filter((u) => u.email === 'test@agroshefa.az').map((u) => u.name) });
    await p.waitForTimeout(3300);
    await userRow(p, 'QA Map İki').locator('button[title="Redaktə et"]').click(); await wait(p);
    await fillOv(p, 0, 'Zaur Əliyev');
    await clickBtn(p, 'Yadda saxla'); await wait(p, 600);
    show('F11 edit rename to an existing name', { toast: await lastToast(p), open: !!(await topModal(p)), audit: (await lastAudit(p))[0], zaurRows: (await tables(p, 30))[0].rows.filter((r) => /Zaur Əliyev/.test(r[0])).length });
    await p.waitForTimeout(3300);
    await userRow(p, 'Kamran Vəliyev').locator('button[title="Redaktə et"]').click(); await wait(p);
    await clickBtn(p, 'Yadda saxla'); await wait(p, 600);
    show('F12 edit save unchanged', { toast: await lastToast(p), audit: (await lastAudit(p))[0] });
    await p.context().close();
  }

  if (on('switch')) {
    const p = await openUsers();
    const row = userRow(p, 'Kamran Vəliyev');
    const sw = row.locator('td').nth(3).locator('button');
    show('S1 switch style', await styleOf(sw, ['width', 'height', 'backgroundColor', 'borderRadius', 'cursor']));
    show('S1b title', await sw.getAttribute('title'));
    await sw.click(); await wait(p, 500);
    show('S2 off', { toast: await lastToast(p), audit: (await lastAudit(p))[0], title: await sw.getAttribute('title'), bg: await sw.evaluate((b) => getComputedStyle(b).backgroundColor), rowOpacity: await row.evaluate((r) => getComputedStyle(r).opacity), keys: Object.keys((await stored(p, 'userRegOff')) || {}).filter((k) => /sysusers/.test(k)) });
    await p.waitForTimeout(3300);
    await sw.click(); await wait(p, 500);
    show('S3 on', { toast: await lastToast(p), audit: (await lastAudit(p))[0], keys: Object.keys((await stored(p, 'userRegOff')) || {}).filter((k) => /sysusers/.test(k)) });
    await p.waitForTimeout(3300);
    const nA = ((await stored(p, 'userAudit')) || []).length;
    await sw.dblclick(); await wait(p, 600);
    show('S4 double click', { audits: ((await stored(p, 'userAudit')) || []).length - nA, toasts: await toasts(p), end: await sw.getAttribute('title') });
    // Sign-in of a deactivated account, then of a restored one.
    await sw.click(); await wait(p, 400);
    show('S5 sign-in kamran@ while off', await signOutIn(p, 'kamran@agroshefa.az'));
    show('S5b still on login', await p.getByRole('button', { name: 'Daxil ol' }).count());
    show('S5c audit', (await lastAudit(p))[0]);
    await p.context().close();
  }

  if (on('link')) {
    const p = await openUsers();
    show('K1 new user with a staff name', await newUser(p, 'Elnur Məmmədov', 'elnur@agroshefa.az'));
    await wait(p, 300);
    const cell = userRow(p, 'Elnur Məmmədov').locator('td').nth(5);
    show('K2 link cell', { text: await cell.innerText(), style: await styleOf(cell.locator('button, a, span').first(), ['fontSize', 'fontWeight', 'color', 'textDecorationLine', 'textUnderlineOffset', 'cursor']) });
    show('K2b kassa summary of the linked user (scope Bütün bağlar)', await userRow(p, 'Elnur Məmmədov').locator('td').nth(4).innerText());
    await cell.locator('button, a, span').first().click(); await wait(p, 800);
    show('K3 after link: title / modal', { title: await p.evaluate(() => [...document.querySelectorAll('main div')].find((d) => getComputedStyle(d).fontSize === '22px')?.innerText), modal: await topModal(p) });
    await p.context().close();
  }

  if (on('kassa')) {
    const p = await openUsers();
    await userRow(p, 'Elçin Şəfa').locator('td').nth(4).locator('button').click(); await wait(p, 400);
    show('A1 Sahib row', { toast: await lastToast(p), modal: !!(await topModal(p)) });
    await userRow(p, 'Kamran Vəliyev').locator('td').nth(4).locator('button').click(); await wait(p);
    show('A2 kassa modal Kamran (scope Quba Bağı)', await topModal(p));
    show('A2b overlay / card', await p.evaluate(() => { const ov = [...document.querySelectorAll('div')].find((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).zIndex === '65'); const c = ov?.firstElementChild; const cs = c && getComputedStyle(c); return ov ? [getComputedStyle(ov).backgroundColor, cs.borderRadius, cs.padding, cs.maxWidth, cs.boxShadow] : null; }));
    for (const lbl of ['Pul verir', 'Pul qəbul edir', 'Pul verir']) {
      await (await ovLoc(p, 'button')).filter({ hasText: lbl }).first().click(); await wait(p, 400);
      show(`A3 toggle ${lbl}`, { toast: await lastToast(p), audit: (await lastAudit(p))[0], keys: Object.keys((await stored(p, 'userRegOff')) || {}).filter((k) => /Kamran/.test(k)) });
    }
    await (await ovLoc(p, 'button')).filter({ hasText: 'Dövr kilidini idarə edir' }).click(); await wait(p, 400);
    show('A4 lock on', { toast: await lastToast(p), audit: (await lastAudit(p))[0] });
    await p.waitForTimeout(3300);
    const nA = ((await stored(p, 'userAudit')) || []).length;
    await (await ovLoc(p, 'button')).filter({ hasText: 'Pul qəbul edir' }).first().dblclick(); await wait(p, 600);
    show('A5 double click Pul qəbul edir', { audits: ((await stored(p, 'userAudit')) || []).length - nA, toasts: await toasts(p) });
    await p.keyboard.press('Escape'); await wait(p, 200);
    show('A6 Escape keeps open', !!(await topModal(p)));
    await p.mouse.click(5, 450); await wait(p, 200);
    show('A6b outside keeps open', !!(await topModal(p)));
    await clickBtn(p, 'Bağla'); await wait(p, 300);
    show('A7 after Bağla summary', await userRow(p, 'Kamran Vəliyev').locator('td').nth(4).innerText());
    // A staff person (İşçilər tab) has the staff note and no lock box.
    await regTab(p, width, 'staff');
    const kb = p.locator('main tr', { hasText: 'Elnur Məmmədov' }).locator('button', { hasText: /İcazə yoxdur|verir|qəbul/ });
    if (await kb.count()) { await kb.first().click(); await wait(p); show('A8 kassa modal staff Elnur', await topModal(p)); await clickBtn(p, 'Bağla'); }
    await p.context().close();
  }

  if (on('roles')) {
    const p = await openUsers();
    const before = await stored(p, 'cfgRolePerms');
    await p.locator('main table').nth(1).locator('tbody tr').first().locator('td').nth(2).click(); await wait(p, 300);
    show('R1 cell click changes perms', JSON.stringify(before) !== JSON.stringify(await stored(p, 'cfgRolePerms')));
    show('R1b tooltips row 1', await p.evaluate(() => [...document.querySelectorAll('main table')[1].querySelectorAll('tbody tr')[0].querySelectorAll('td')].map((td) => td.title || td.innerText)));
    await openRoleModal(p, 'Aqronom'); await wait(p);
    show('R2 role modal Aqronom', await topModal(p));
    for (const l of ['Baxır', 'Tam', 'Tam', 'Görmür']) {
      const nA = ((await stored(p, 'userAudit')) || []).length;
      await seg(p, 'Texnika', l); await wait(p, 400);
      show(`R3 Texnika → ${l}`, { seg: await seg(p, 'Texnika', ''), audits: ((await stored(p, 'userAudit')) || []).length - nA, audit: (await lastAudit(p))[0], toast: await lastToast(p) });
      await p.waitForTimeout(400);
    }
    await p.keyboard.press('Escape'); await wait(p, 200);
    show('R4 Escape keeps open', !!(await topModal(p)));
    await p.mouse.click(5, 450); await wait(p, 200);
    show('R4b outside keeps open', !!(await topModal(p)));
    await (await ovLoc(p, 'button')).first().click(); await wait(p, 300);
    show('R4c × closes', !(await topModal(p)));
    for (const rn of ['Operator (briqadir)', 'Baxış', 'Mühasib', 'QA-S Baxış', 'QA-Rol']) {
      const ok = await openRoleModal(p, rn); await wait(p);
      const m = await topModal(p);
      show(`R5 role modal ${rn}`, { pencil: ok, box: m?.box, tail: m?.text.slice(-3), buttons: m?.buttons.slice(-2) });
      if (m) await (await ovLoc(p, 'button')).first().click();
      await wait(p, 300);
    }
    show('R5b Sahib column pencil', await p.evaluate(() => !!([...document.querySelectorAll('main th')].find((h) => h.textContent.trim().toLowerCase() === "sahib")?.querySelector('button'))));
    // «Rolu sil» on QA-Rol: İmtina, then confirm.
    await openRoleModal(p, 'QA-Rol'); await wait(p);
    await clickBtn(p, 'Rolu sil'); await wait(p, 300);
    show('R6 delete ask', (await topModal(p)).text.slice(-3));
    await clickBtn(p, 'İmtina'); await wait(p, 300);
    show('R6b after İmtina', (await topModal(p)).buttons.slice(-2));
    await clickBtn(p, 'Rolu sil'); await wait(p, 300);
    await clickBtn(p, 'Bəli, sil'); await wait(p, 600);
    show('R7 confirm delete QA-Rol', { toast: await lastToast(p), audit: (await lastAudit(p))[0], open: !!(await topModal(p)), cols: (await tables(p, 1))[1].cols, roles: await stored(p, 'userRoles') });
    await p.waitForTimeout(3300);
    // «Baxış» (base name, unused): delete clears only its overrides.
    await openRoleModal(p, 'Baxış'); await wait(p);
    await seg(p, 'Texnika', 'Tam'); await wait(p, 300);
    const canDel = await clickBtn(p, 'Rolu sil'); await wait(p, 300);
    if (canDel) { await clickBtn(p, 'Bəli, sil'); await wait(p, 600); }
    show('R8 delete Baxış', { canDel, toast: await lastToast(p), cols: (await tables(p, 1))[1].cols, perms: (await stored(p, 'cfgRolePerms'))?.['Baxış'] ?? null, texnikaCell: await p.evaluate(() => { const tb = document.querySelectorAll('main table')[1]; const i = [...tb.querySelectorAll('th')].findIndex((h) => h.textContent.trim().toLowerCase() === "baxış"); const tr = [...tb.querySelectorAll('tbody tr')].find((r) => r.children[0].innerText.trim() === 'Texnika'); return tr?.children[i]?.innerText; }) });
    await p.waitForTimeout(3300);
    // «Yeni rol».
    await p.locator('main button', { hasText: 'Yeni rol' }).click(); await wait(p);
    show('R9 new role form', await topModal(p));
    for (const v of ['', 'a', ' a ', 'ab']) { await fillOv(p, 0, v); show(`R10 gate «${v}»`, (await topModal(p)).buttons.find((b) => b.startsWith('Əlavə et'))); }
    for (const v of ['aqronom', 'SAHIB', 'Operator-(briqadir)', 'mühasib']) {
      await fillOv(p, 0, v); await clickBtn(p, 'Əlavə et'); await wait(p, 500);
      show(`R11 dup «${v}»`, { toast: await lastToast(p), open: !!(await topModal(p)) });
    }
    await fillOv(p, 0, 'QA Yeni Rol'); await clickBtn(p, 'Əlavə et'); await wait(p, 600);
    show('R12 valid role', { toast: await lastToast(p), audit: (await lastAudit(p))[0], cols: (await tables(p, 1))[1].cols, col: await p.evaluate(() => { const tb = document.querySelectorAll('main table')[1]; const i = [...tb.querySelectorAll('th')].findIndex((h) => /qa yeni rol/i.test(h.innerText)); return [...tb.querySelectorAll('tbody tr')].map((r) => r.children[i]?.innerText).join(''); }) });
    await p.waitForTimeout(3300);
    show('R13 user role options now', await (async () => { await p.locator('main button', { hasText: 'Yeni istifadəçi' }).first().click(); await wait(p); const f = (await topModal(p)).fields; await clickBtn(p, 'Ləğv et'); await wait(p, 300); return f; })());
    show('R14 user with the new role', await newUser(p, 'QA Rolsuz', 'qarolsuz@agroshefa.az', 'QA Yeni Rol'));
    await p.waitForTimeout(3300);
    show('R15 sign-in with a role without modules', await signOutIn(p, 'qarolsuz@agroshefa.az'));
    show('R15b still on login / audit', [await p.getByRole('button', { name: 'Daxil ol' }).count(), (await lastAudit(p))[0]]);
    await p.context().close();
  }

  if (on('allfarms')) {
    // The users tab is not per orchard: compare Quba Bağı (part users) with «Bütün bağlar».
    const p = await openUsers();
    for (const f of ['Bütün bağlar']) {
      await farm(p, f);
      await regTab(p, width, 'users');
      const t = await tables(p, 12);
      show(`B1 ${f} users rows / matrix cols`, { rows: t[0].rows.map((r) => `${r[0].split(' / ')[1]} | ${r[3]} | ${r[4].split(' {')[0]}`), cols: t[1].cols.length });
      show(`B2 ${f} primary / banners`, await p.evaluate(() => [[...document.querySelectorAll('main button')].filter((b) => b.getBoundingClientRect().y < 200 && b.getBoundingClientRect().width > 0).map((b) => b.innerText.trim()), [...document.querySelectorAll('main div')].filter((d) => d.style.background === 'rgb(248, 250, 252)' && d.style.borderRadius === '10px').map((d) => d.innerText.trim().slice(0, 40))]));
      await userRow(p, 'Kamran Vəliyev').locator('td').nth(4).locator('button').click(); await wait(p);
      show(`B3 ${f} kassa modal farms`, (await topModal(p))?.text.slice(2, 6));
      await clickBtn(p, 'Bağla'); await wait(p, 300);
    }
    await p.context().close();
  }

  if (on('scroll')) {
    // Who scrolls sideways on a narrow screen: the page, the table or its wrapper.
    const p = await openUsers();
    show('H scroll chain', await p.evaluate(() => [...document.querySelectorAll('main table')].map((t) => {
      const chain = []; let e = t;
      while (e && e.tagName !== 'MAIN' && chain.length < 3) { chain.push(`${e.tagName} ${e.clientWidth}/${e.scrollWidth} ox=${getComputedStyle(e).overflowX}`); e = e.parentElement; }
      return chain;
    }).concat([[`page ${document.documentElement.clientWidth}/${document.documentElement.scrollWidth}`]])));
    await p.context().close();
  }

  if (on('readonly')) {
    const p = await openUsers('test@agroshefa.az');
    show('O1 Mühasib header / banner', await p.evaluate(() => document.querySelector('main')?.innerText.split('\n').filter(Boolean).slice(0, 6)));
    const t = await tables(p, 10);
    show('O2 users table', t[0]);
    show('O3 matrix cols', t[1]?.cols);
    show('O4 Yeni istifadəçi / Yeni rol', [await p.locator('main button', { hasText: 'Yeni istifadəçi' }).count(), await p.locator('main button', { hasText: 'Yeni rol' }).count()]);
    await userRow(p, 'Kamran Vəliyev').locator('td').nth(4).locator('button').click(); await wait(p, 400);
    show('O5 kassa click', { toast: await lastToast(p), modal: !!(await topModal(p)) });
    await p.context().close();
  }

  if (on('writer')) {
    // Make «QA-Rol» a Reyestr writer, create a user with it, sign in as that user.
    const p = await openUsers();
    await openRoleModal(p, 'QA-Rol'); await wait(p);
    await seg(p, 'Reyestr', 'Tam'); await wait(p, 300);
    await (await ovLoc(p, 'button')).first().click(); await wait(p, 300);
    show('W1 user', await newUser(p, 'QA Yazar', 'qayazar@agroshefa.az', 'QA-Rol', 'Quba Bağı'));
    await p.waitForTimeout(3300);
    show('W2 sign-in', await signOutIn(p, 'qayazar@agroshefa.az'));
    await nav(p, width, 'Reyestr');
    await regTab(p, width, 'users');
    const t = await tables(p, 12);
    show('W3 users table as writer', t[0]);
    show('W3b matrix pencils / Yeni rol', [await p.locator('main th button').count(), await p.locator('main button', { hasText: 'Yeni rol' }).count()]);
    const btn = p.locator('main button', { hasText: 'Yeni istifadəçi' });
    show('W4 primary count', await btn.count());
    if (await btn.count()) { await btn.first().click(); await wait(p, 400); show('W4b primary click', { toast: await lastToast(p), modal: !!(await topModal(p)) }); }
    await p.waitForTimeout(3300);
    await userRow(p, 'Kamran Vəliyev').locator('td').nth(4).locator('button').click(); await wait(p, 400);
    show('W5 kassa click', { toast: await lastToast(p), modal: !!(await topModal(p)) });
    await p.context().close();
  }
} finally {
  await browser.close();
}
