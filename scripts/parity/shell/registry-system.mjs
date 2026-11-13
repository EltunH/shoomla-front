// M6 Registry «İşçilər», «Sistem girişi & Rollar», «Tənzimləmələr» on the prototype (live check of the logic maps).
// Maps: wiki/prototype/Registry Staff Logic.md, Registry Users Logic.md, Registry Settings Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/shell/registry-system.mjs proto [width] [staff|users|settings|all|readonly]
// Every write happens in a fresh browser context seeded from the owner data: the owner file is never touched.
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const browser = await chromium.launch();

/** Open a Registry tab through the sidebar sub-nav item (on the phone its click also closes the drawer);
 *  on the phone, once already in the Registry, through the «Bölmə» select. */
async function regTab(p, id, label) {
  const onReg = await p.evaluate(() => /Reyestr ·/.test(document.querySelector('main')?.innerText ?? ''));
  if (!onReg) await protoNav(p, width, 'Reyestr');
  if (width < 960 && onReg) {
    await p.locator('select').filter({ has: p.locator(`option[value="${id}"]`) }).first().selectOption(id);
  } else {
    await p.evaluate((label) => {
      const el = [...document.querySelectorAll('aside span')].find(
        (e) => e.children.length === 0 && e.innerText.trim() === label && getComputedStyle(e.parentElement).textTransform !== 'uppercase',
      );
      el?.click();
    }, label);
  }
  await wait(p, 700);
}

/** The main table (or phone cards): header, row texts, row opacity, switches and buttons per row. */
const table = (p, max = 8) =>
  p.evaluate((max) => {
    const main = document.querySelector('main');
    const head = [...main.querySelectorAll('div')].find((d) => getComputedStyle(d).fontSize === '22px');
    const out = { title: head?.innerText, sub: head?.nextElementSibling?.innerText };
    const tbl = [...main.querySelectorAll('table')].find((t) => t.offsetParent);
    if (tbl) {
      out.cols = [...tbl.querySelectorAll('thead th')].map((t) => t.innerText.trim());
      out.rows = [...tbl.querySelectorAll('tbody tr')].slice(0, max).map((tr) => ({
        op: getComputedStyle(tr).opacity,
        cells: [...tr.children].map((td) => {
          const sw = td.querySelector('button span[style*="border-radius:50%"]')?.parentElement;
          const b = td.querySelector('button');
          if (sw) return `[sw ${getComputedStyle(sw).backgroundColor} «${sw.title}»]`;
          if (b && !td.innerText.trim()) return `[btn ${b.title}]`;
          if (b) return `${td.innerText.trim()} {${getComputedStyle(b).color} ${b.title}}`;
          return td.innerText.trim().replace(/\n+/g, ' / ');
        }),
      }));
      out.rowCount = tbl.querySelectorAll('tbody tr').length;
    }
    const cards = [...main.querySelectorAll('div')].filter((e) => { const c = getComputedStyle(e); return e.offsetParent && c.borderRadius === '12px' && c.cursor === 'pointer' && c.flexDirection === 'column'; });
    if (cards.length) out.cards = cards.slice(0, max).map((c) => c.innerText.replace(/\n+/g, ' | '));
    return out;
  }, max);

/** The top modal overlay: card size, text lines, fields, buttons with colours. */
const modal = (p) =>
  p.evaluate(() => {
    const ovs = [...document.querySelectorAll('div')].filter((e) => {
      const c = getComputedStyle(e);
      return c.position === 'fixed' && /rgba\(15, 23, 42, 0\.(5|42)\)/.test(c.backgroundColor) && e.offsetParent !== null || (c.position === 'fixed' && /rgba\(15, 23, 42, 0\.(5|42)\)/.test(c.backgroundColor) && e.getBoundingClientRect().width > 0);
    });
    const ov = ovs.at(-1);
    if (!ov) return null;
    const card = ov.firstElementChild;
    const r = card.getBoundingClientRect();
    const vis = (e) => e.getBoundingClientRect().width > 0;
    return {
      z: getComputedStyle(ov).zIndex,
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      fields: [...card.querySelectorAll('input, select, textarea')].filter(vis).map((i) =>
        i.tagName === 'SELECT' ? `select=${i.value}[${[...i.options].map((o) => o.text).join('|')}]` : `${i.type || 'textarea'}=${i.value}|${i.placeholder}`,
      ),
      buttons: [...card.querySelectorAll('button')].filter(vis).map((b) => {
        const c = getComputedStyle(b);
        return `${b.innerText.trim() || b.title || '(icon)'} ${c.backgroundColor} ${c.color} ${c.cursor}`;
      }),
    };
  });

const toast = (p) => p.evaluate(() => [...document.querySelectorAll('div')].find((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).zIndex === '130')?.innerText.replace(/\n+/g, ' | ') ?? '');
const lastAudit = (p, n = 1) =>
  p.evaluate((n) => (JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userAudit || []).slice(0, n).map((a) => `${a.module} · ${a.action} · ${a.diff}`), n);
const stored = (p, key) => p.evaluate((key) => JSON.parse(localStorage.getItem('agriUserData.v1') || '{}')[key], key);
const btn = (p, name) => p.locator('button:visible', { hasText: name });
const clickModalBtn = (p, name) =>
  p.evaluate((name) => {
    const b = [...document.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().width > 0 && x.innerText.trim() === name).at(-1);
    b?.click();
    return !!b;
  }, name);
/** Close the top modal through its 28 px «×» button. */
async function closeX(p) {
  await p.evaluate(() => {
    const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /rgba\(15, 23, 42, 0\.(5|42)\)/.test(getComputedStyle(e).backgroundColor)).at(-1);
    ov?.querySelector('button')?.click();
  });
  await wait(p);
}
/** Mark the top overlay so locators can scope to it (inline style attributes are not reliable selectors here). */
const markOv = (p) =>
  p.evaluate(() => {
    document.querySelectorAll('[data-probe-ov]').forEach((e) => e.removeAttribute('data-probe-ov'));
    const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /rgba\(15, 23, 42, 0\.(5|42)\)/.test(getComputedStyle(e).backgroundColor)).at(-1);
    ov?.setAttribute('data-probe-ov', '1');
  });
const ovLoc = async (p, sel) => { await markOv(p); return p.locator(`[data-probe-ov] ${sel}`); };
/** Type into the n-th visible field of the open modal (React onChange through fill). */
async function fillModal(p, idx, value) {
  await (await ovLoc(p, 'input:visible, textarea:visible')).nth(idx).fill(value);
  await wait(p, 250);
}
async function selectModal(p, idx, value) {
  await (await ovLoc(p, 'select:visible')).nth(idx).selectOption({ label: value });
  await wait(p, 300);
}

async function staff(p) {
  await regTab(p, 'staff', 'İşçilər');
  show('ST1 table', await table(p, 6));
  // Detail modal from a row name.
  await p.locator('main').getByText('Elnur Məmmədov', { exact: true }).first().click();
  await wait(p);
  show('ST2 detail Elnur', await modal(p));
  await p.keyboard.press('Escape');
  await wait(p, 250);
  show('ST2b after Escape open', Boolean(await modal(p)));
  await p.mouse.click(5, 300);
  await wait(p, 250);
  show('ST2c after outside click open', Boolean(await modal(p)));
  await clickModalBtn(p, 'Redaktə et');
  await wait(p);
  show('ST3 edit form Elnur', await modal(p));
  await clickModalBtn(p, 'Ləğv et');
  await wait(p);
  // Detail of the hourly driver and the leaver.
  for (const nm of ['Mirzə Hüseynli', 'QA-Nərmin Testova']) {
    await p.locator('main').getByText(nm, { exact: true }).first().click();
    await wait(p);
    show(`ST4 detail ${nm}`, (await modal(p))?.text);
    await closeX(p);
  }
  // New worker form: empty, invalid payday, valid.
  await btn(p, 'Yeni işçi').first().click();
  await wait(p);
  show('ST5 new form empty', await modal(p));
  await selectModal(p, 0, 'Sürücü');
  show('ST5b ptype Sürücü', await modal(p));
  await selectModal(p, 2, 'Saatlıq (motor-saat)');
  show('ST5c driver hourly', (await modal(p))?.fields);
  await selectModal(p, 0, 'Aylıq maaşlı');
  await fillModal(p, 0, 'Q');
  show('ST6 name «Q»', (await modal(p))?.buttons);
  await fillModal(p, 0, 'QA-Map');
  await fillModal(p, 1, 'Yoxlama');
  for (const v of ['abc', '0', '-5', '12.5']) {
    await fillModal(p, 3, v);
    const m = await modal(p);
    show(`ST7 salary «${v}»`, { fields: m?.fields.filter((f) => /800/.test(f)), save: m?.buttons.find((b) => /Əlavə et/.test(b)) });
  }
  for (const v of ['32', '9-3', '1-12', '5', '1-8', 'a1–5x']) {
    await fillModal(p, 4, v);
    const m = await modal(p);
    show(`ST8 payday «${v}»`, { field: m?.fields.find((f) => /1-8 və ya 5/.test(f)), err: m?.text.filter((t) => /Format|Gün 1|Aralığ/.test(t)), save: m?.buttons.find((b) => /Əlavə et/.test(b)) });
  }
  await fillModal(p, 4, '1-5');
  await clickModalBtn(p, 'Əlavə et');
  await wait(p, 600);
  show('ST9 after save toast', await toast(p));
  show('ST9b audit', await lastAudit(p));
  show('ST9c row', (await table(p, 40)).rows?.find((r) => /QA-Map/.test(r.cells[0])));
  // Duplicate full name: no write, no toast.
  await btn(p, 'Yeni işçi').first().click();
  await wait(p);
  await fillModal(p, 0, 'QA-Map');
  await fillModal(p, 1, 'Yoxlama');
  await fillModal(p, 3, '700');
  await fillModal(p, 4, '5');
  const n0 = (await stored(p, 'userStaff')).length;
  await clickModalBtn(p, 'Əlavə et');
  await wait(p, 600);
  show('ST10 duplicate: modal open / staff count same / toast', [Boolean(await modal(p)), (await stored(p, 'userStaff')).length === n0, await toast(p)]);
  // Status switch off and on.
  const sw = p.locator('main tr', { hasText: 'Elnur Məmmədov' }).locator('button').first();
  if (await sw.count()) {
    await sw.click();
    await wait(p, 500);
    show('ST11 switch off', [(await table(p, 4)).rows?.find((r) => /Elnur/.test(r.cells[0])), await toast(p), await lastAudit(p)]);
    await sw.click();
    await wait(p, 500);
    show('ST12 switch on', [(await table(p, 4)).rows?.find((r) => /Elnur/.test(r.cells[0])), await toast(p), await lastAudit(p)]);
  }
  // Kassa icazəsi for a staff member.
  const kp = p.locator('main tr', { hasText: 'Elnur Məmmədov' }).locator('button', { hasText: /İcazə yoxdur|verir|qəbul/ });
  if (await kp.count()) {
    await kp.first().click();
    await wait(p);
    show('ST13 kassa modal staff', await modal(p));
    await clickModalBtn(p, 'Bağla');
    await wait(p);
  }
  // Delete ask of the new staff row through the edit form.
  const ed = p.locator('main tr', { hasText: 'QA-Map Yoxlama' }).locator('button[title="Redaktə et"]');
  if (await ed.count()) {
    await ed.first().click();
    await wait(p);
    show('ST14 edit new', await modal(p));
    await clickModalBtn(p, 'Sil');
    await wait(p);
    show('ST15 delete ask', await modal(p));
  }
}

async function users(p) {
  await regTab(p, 'users', 'Sistem girişi & Rollar');
  show('U1 head', await p.evaluate(() => [...document.querySelectorAll('main div')].find((d) => /^Sistem girişi & Rollar$/.test(d.innerText.trim()))?.parentElement?.innerText));
  const tables = await p.evaluate(() =>
    [...document.querySelectorAll('main table')].filter((t) => t.getBoundingClientRect().width > 0).map((t) => ({
      cols: [...t.querySelectorAll('thead th')].map((h) => h.innerText.trim()),
      rows: [...t.querySelectorAll('tbody tr')].slice(0, 12).map((tr) => [...tr.children].map((td) => {
        const sw = td.querySelector('button span[style*="border-radius:50%"]')?.parentElement;
        if (sw) return `[sw ${getComputedStyle(sw).backgroundColor} «${sw.title}»]`;
        const b = td.querySelector('button');
        const t = td.innerText.trim().replace(/\n+/g, ' / ');
        return b ? `${t} {${b.title || ''} ${getComputedStyle(b).color}}` : `${t}${td.title ? ` «${td.title}» ${getComputedStyle(td).color}` : ''}`;
      })),
    })),
  );
  show('U2 users table', tables[0]);
  show('U3 matrix', tables[1]);
  // Matrix cell click: the prototype matrix is read-only (P:10094-10103).
  const before = await stored(p, 'cfgRolePerms');
  await p.locator('main table').nth(1).locator('tbody tr').first().locator('td').nth(2).click();
  await wait(p, 400);
  show('U4 matrix cell click changes perms', JSON.stringify(before) !== JSON.stringify(await stored(p, 'cfgRolePerms')));
  // Role modal of Aqronom: one cycle Görmür → Baxır → Tam → back.
  await p.evaluate(() => {
    const th = [...document.querySelectorAll('main th')].find((h) => h.innerText.trim().toLowerCase().startsWith('aqronom'));
    th?.querySelector('button')?.click();
  });
  await wait(p);
  show('U5 role modal Aqronom', await modal(p));
  const seg = async (lbl) => (await markOv(p)) ?? p.evaluate((lbl) => {
      const row = [...document.querySelectorAll('[data-probe-ov] div')].find((d) => d.children.length === 2 && d.firstElementChild.innerText.trim() === 'Texnika');
      const b = [...(row?.querySelectorAll('button') ?? [])].find((x) => x.innerText.trim() === lbl);
      b?.click();
      return [...(row?.querySelectorAll('button') ?? [])].map((x) => `${x.innerText.trim()} ${getComputedStyle(x).backgroundColor}`);
    }, lbl);
  for (const l of ['Baxır', 'Tam', 'Tam', 'Görmür']) {
    await seg(l);
    await wait(p, 350);
    show(`U6 Texnika → ${l}`, [await seg(''), await toast(p), (await lastAudit(p))[0]]);
  }
  await p.keyboard.press('Escape');
  await wait(p, 200);
  show('U7 role modal after Escape open', Boolean(await modal(p)));
  await closeX(p);
  await wait(p);
  // Role modal of a custom role in use (Mühasib) and an unused one (QA-Rol).
  for (const rn of ['mühasib', 'qa-rol']) {
    await p.evaluate((rn) => {
      const th = [...document.querySelectorAll('main th')].find((h) => h.innerText.trim().toLowerCase().startsWith(rn));
      th?.querySelector('button')?.click();
    }, rn);
    await wait(p);
    const m = await modal(p);
    show(`U8 role modal ${rn}`, { box: m?.box, tail: m?.text.slice(-3), buttons: m?.buttons.slice(-3) });
    if (rn === 'qa-rol') {
      await clickModalBtn(p, 'Rolu sil');
      await wait(p);
      show('U9 delete ask', (await modal(p))?.text.slice(-3));
      await clickModalBtn(p, 'İmtina');
      await wait(p);
      show('U9b after İmtina', (await modal(p))?.buttons.slice(-2));
    }
    await closeX(p);
    await wait(p);
  }
  // «Yeni rol»: empty, short, duplicate.
  await btn(p, 'Yeni rol').first().click();
  await wait(p);
  show('U10 new role form', await modal(p));
  await fillModal(p, 0, 'aqronom');
  await clickModalBtn(p, 'Əlavə et');
  await wait(p, 500);
  show('U11 duplicate role «aqronom»', [Boolean(await modal(p)), await toast(p)]);
  await clickModalBtn(p, 'Ləğv et');
  await wait(p);
  // User form: empty, bad e-mail, duplicate e-mail, duplicate name.
  await btn(p, 'Yeni istifadəçi').first().click();
  await wait(p);
  show('U12 new user form', await modal(p));
  await fillModal(p, 0, 'QA Map İstifadəçi');
  await fillModal(p, 1, 'qamap');
  show('U13 bad e-mail save style', (await modal(p))?.buttons);
  await clickModalBtn(p, 'Əlavə et');
  await wait(p, 500);
  show('U13b bad e-mail toast', await toast(p));
  await fillModal(p, 1, '@x.az');
  await clickModalBtn(p, 'Əlavə et');
  await wait(p, 500);
  show('U13c «@x.az» toast', await toast(p));
  await fillModal(p, 1, 'SAHIB@agroshefa.az');
  await clickModalBtn(p, 'Əlavə et');
  await wait(p, 500);
  show('U14 duplicate e-mail toast / open', [await toast(p), Boolean(await modal(p))]);
  await fillModal(p, 0, 'Zaur Əliyev');
  await fillModal(p, 1, 'yeni-zaur@agroshefa.az');
  await clickModalBtn(p, 'Əlavə et');
  await wait(p, 500);
  show('U15 duplicate name toast', await toast(p));
  await fillModal(p, 0, 'QA Map İstifadəçi');
  await fillModal(p, 1, 'qamap@agroshefa.az');
  await clickModalBtn(p, 'Əlavə et');
  await wait(p, 600);
  show('U16 saved toast / audit', [await toast(p), await lastAudit(p)]);
  // Deactivate the new user, then back.
  const row = p.locator('main table').first().locator('tr', { hasText: 'QA Map İstifadəçi' });
  await row.locator('button').first().click();
  await wait(p, 500);
  show('U17 user switch off', [await toast(p), await lastAudit(p), Object.keys((await stored(p, 'userRegOff')) || {}).filter((k) => /qamap/.test(k))]);
  await row.locator('button').first().click();
  await wait(p, 500);
  show('U18 user switch on', [await toast(p), Object.keys((await stored(p, 'userRegOff')) || {}).filter((k) => /qamap/.test(k))]);
  // Edit: e-mail change to an existing one is not checked (P:16478-16480).
  await row.locator('button[title="Redaktə et"]').click();
  await wait(p);
  show('U19 edit user form', await modal(p));
  await clickModalBtn(p, 'Ləğv et');
  await wait(p);
  // Kassa icazəsi: Sahib row toast, a user row modal with the lock delegation.
  await p.locator('main table').first().locator('tr', { hasText: 'Elçin Şəfa' }).locator('button').first().click();
  await wait(p, 400);
  show('U20 Sahib kassa toast', await toast(p));
  await p.locator('main table').first().locator('tr', { hasText: 'Kamran Vəliyev' }).locator('button', { hasText: /İcazə yoxdur|verir|qəbul|kilid/ }).click();
  await wait(p);
  show('U21 kassa modal user', await modal(p));
  await (await ovLoc(p, 'button')).filter({ hasText: 'Pul verir' }).first().click();
  await wait(p, 400);
  show('U22 Pul verir on', [await toast(p), (await lastAudit(p))[0]]);
  await (await ovLoc(p, 'button')).filter({ hasText: 'Pul verir' }).first().click();
  await wait(p, 400);
  show('U22b Pul verir off', [await toast(p), (await lastAudit(p))[0]]);
  await (await ovLoc(p, 'button')).filter({ hasText: 'Dövr kilidini idarə edir' }).click();
  await wait(p, 400);
  show('U23 lock delegation on', [await toast(p), (await lastAudit(p))[0]]);
  await (await ovLoc(p, 'button')).filter({ hasText: 'Dövr kilidini idarə edir' }).click();
  await wait(p, 400);
  await p.keyboard.press('Escape');
  await wait(p, 200);
  show('U24 kassa after Escape open', Boolean(await modal(p)));
  await clickModalBtn(p, 'Bağla');
}

async function settings(p) {
  await regTab(p, 'config', 'Tənzimləmələr');
  show('C1 sections', await p.evaluate(() =>
    [...document.querySelectorAll('main div[id^="cfgsec-"], main div[style*="border-radius:14px"]')].filter((d) => d.getBoundingClientRect().width > 0 && d.parentElement.closest('div[style*="border-radius:14px"]') === null).map((d) => d.innerText.split('\n').map((t) => t.trim()).filter(Boolean)),
  ));
  show('C1b controls', await p.evaluate(() => [...document.querySelectorAll('main input')].filter((i) => i.getBoundingClientRect().width > 0).map((i) => `${i.type}=${i.value}|${i.placeholder}|${Math.round(i.getBoundingClientRect().width)}`)));
  const inp = p.locator('main input[placeholder="180"]');
  for (const v of ['', 'abc', '12.5', '180', '200']) {
    await inp.fill(v);
    await wait(p, 250);
    const ok = await p.locator('main button[title="Yadda saxla"]:visible').count();
    await inp.blur();
    await wait(p, 400);
    show(`C2 lease days «${v}»`, { okBtnWhileDirty: ok, toast: await toast(p), audit: (await lastAudit(p))[0], stored: await stored(p, 'cfgLeaseDays'), shown: await inp.inputValue() });
  }
  // Focus + Tab without typing.
  await inp.focus();
  await p.keyboard.press('Tab');
  await wait(p, 400);
  show('C3 focus+Tab no typing', { toast: await toast(p), audit: (await lastAudit(p))[0] });
  // ✓ button path.
  await inp.fill('190');
  await wait(p, 250);
  const nA = (await stored(p, 'userAudit')).length;
  await p.locator('main button[title="Yadda saxla"]:visible').first().click();
  await wait(p, 400);
  show('C4 ✓ click audits added', { added: (await stored(p, 'userAudit')).length - nA, audit: await lastAudit(p, 2) });
  show('C5 «defolta qaytar» links', await p.locator('main button', { hasText: 'defolta qaytar' }).count());
  // Segment row: Norma-altı siqnal pəncərəsi.
  const segRow = p.locator('main div', { hasText: /^Norma-altı siqnal pəncərəsi/ }).last();
  const segBtns = await p.evaluate(() => {
    const lab = [...document.querySelectorAll('main div')].find((d) => d.innerText.trim() === 'Norma-altı siqnal pəncərəsi');
    return [...lab.parentElement.parentElement.querySelectorAll('button')].map((b) => `${b.innerText.trim()} ${getComputedStyle(b).backgroundColor}`);
  });
  show('C6 segment before', segBtns);
  for (const l of ['Son 7 gün', 'Son 7 gün']) {
    await p.evaluate((l) => {
      const lab = [...document.querySelectorAll('main div')].find((d) => d.innerText.trim() === 'Norma-altı siqnal pəncərəsi');
      [...lab.parentElement.parentElement.querySelectorAll('button')].find((b) => b.innerText.trim() === l)?.click();
    }, l);
    await wait(p, 400);
    show(`C7 segment pick «${l}»`, { toast: await toast(p), audit: (await lastAudit(p))[0], stored: await stored(p, 'cfgNaPeriod') });
  }
  void segRow;
  // Level name row with input.
  const l2 = p.locator('main input[placeholder="öz adını yaz…"]').first();
  await l2.fill('');
  await wait(p, 250);
  await l2.blur();
  await wait(p, 400);
  show('C8 level name empty → base', { v: await l2.inputValue(), stored: await stored(p, 'terminology'), toast: await toast(p) });
  // Month row: farm f1 has a start month in the owner data; switch farm to see the input.
  show('C9 month row (Quba Bağı)', await p.evaluate(() => {
    const lab = [...document.querySelectorAll('main div')].find((d) => d.innerText.trim() === 'Maaş uçotunun başlanğıc ayı');
    return lab?.parentElement?.parentElement?.innerText.split('\n').filter(Boolean);
  }));
  // Storage card: the owner data has no test copies, so seed one throw-away key in this context only, then ask and «Ləğv et».
  const stoCard = () => p.evaluate(() => [...document.querySelectorAll('main div')].find((d) => d.innerText.trim() === 'Brauzer yaddaşı')?.parentElement?.parentElement?.innerText.split('\n').filter(Boolean).slice(0, 4));
  show('C10 storage card (no copies)', await stoCard());
  await p.evaluate(() => localStorage.setItem('__probeParity', 'x'.repeat(20000)));
  await regTab(p, 'users', 'Sistem girişi & Rollar');
  await regTab(p, 'config', 'Tənzimləmələr');
  show('C10b storage card (1 seeded copy)', await stoCard());
  const sto = p.locator('main button', { hasText: /Köhnə test nüsxələrini sil/ });
  if (await sto.count()) {
    await sto.click();
    await wait(p, 300);
    show('C11 storage ask', await p.locator('main button', { hasText: /Təsdiqlə — sil|Ləğv et/ }).allInnerTexts());
    await p.locator('main button', { hasText: 'Ləğv et' }).first().click();
    await wait(p, 300);
    show('C12 after Ləğv et', await p.locator('main button', { hasText: /Köhnə test nüsxələrini sil/ }).count());
  }
}

async function settingsMonth(p) {
  // Another farm without a salary start month: the month input and its confirm modal (never confirmed).
  await regTab(p, 'config', 'Tənzimləmələr');
  await p.locator('header button').filter({ hasText: /Quba Bağı/ }).first().click();
  await wait(p, 300);
  await p.getByText('Şamaxı Bağı', { exact: true }).last().click();
  await wait(p, 800);
  const mi = p.locator('main input[type="month"]');
  show('M1 month input count', await mi.count());
  if (await mi.count()) {
    const okBtn = p.locator('main button', { hasText: 'Təsdiqlə…' });
    show('M2 empty button', await okBtn.evaluate((b) => [getComputedStyle(b).backgroundColor, getComputedStyle(b).cursor]));
    await okBtn.click();
    await wait(p, 300);
    show('M2b empty click opens modal', Boolean(await modal(p)));
    await mi.fill('2026-08');
    await wait(p, 300);
    show('M3 filled button', await okBtn.evaluate((b) => [getComputedStyle(b).backgroundColor, getComputedStyle(b).cursor]));
    await okBtn.click();
    await wait(p, 400);
    show('M4 confirm modal', await modal(p));
    await p.mouse.click(5, 300);
    await wait(p, 200);
    show('M5 after outside click open', Boolean(await modal(p)));
    await clickModalBtn(p, 'Geri');
    await wait(p, 300);
    show('M6 after Geri open', Boolean(await modal(p)));
  }
}

/** Read-only role: sign out, sign in as the owner's «Mühasib» test user (Reyestr = Baxır), dump the three tabs. */
async function readOnly(p) {
  if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 400); }
  await p.locator('.agri-nav', { hasText: 'Çıxış' }).click();
  await wait(p, 600);
  await p.locator('input').first().fill('test@agroshefa.az');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await wait(p, 1200);
  show('R0 header', await p.evaluate(() => document.querySelector('header')?.innerText.replace(/\n+/g, ' | ')));
  await regTab(p, 'staff', 'İşçilər');
  show('R1 staff read-only', await table(p, 3));
  show('R1b primary button', await p.locator('main button', { hasText: 'Yeni işçi' }).count());
  await regTab(p, 'users', 'Sistem girişi & Rollar');
  show('R2 users read-only first rows', await p.evaluate(() => [...document.querySelectorAll('main table')[0].querySelectorAll('tbody tr')].slice(3, 5).map((tr) => tr.innerText.replace(/\s+/g, ' '))));
  show('R2b Yeni rol / pencils', [await p.locator('main button', { hasText: 'Yeni rol' }).count(), await p.locator('main th button').count()]);
  await p.locator('main table').first().locator('tr', { hasText: 'Kamran Vəliyev' }).locator('button').first().click();
  await wait(p, 400);
  show('R3 kassa click toast', await toast(p));
  await regTab(p, 'config', 'Tənzimləmələr');
  show('R4 config read-only inputs / storage card', [await p.locator('main input:visible').count(), await p.evaluate(() => document.querySelector('main')?.innerText.includes('Brauzer yaddaşı'))]);
  show('R4b first rows', await p.evaluate(() => document.querySelector('main')?.innerText.split('\n').filter(Boolean).slice(0, 14)));
}

try {
  const p = await openProto(browser, width);
  if (part === 'readonly') { await readOnly(p); process.exit(0); }
  p.on('dialog', (d) => { console.log(`DIALOG ${d.type()}: ${d.message()}`); d.dismiss(); });
  if (part === 'staff' || part === 'all') await staff(p);
  if (part === 'users' || part === 'all') {
    const q = await openProto(browser, width);
    await users(q);
  }
  if (part === 'settings' || part === 'all') {
    const q = await openProto(browser, width);
    await settings(q);
    const r = await openProto(browser, width);
    await settingsMonth(r);
  }
} finally {
  await browser.close();
}
