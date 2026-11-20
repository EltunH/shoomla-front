// Group RE (role editor, owner Q458 b + Müzakirə 2026-11-19 1a .. 1f), prototype side, owner data, Sahib on Quba Bağı.
// Re-checks the role modal on the owner's screenshot role (Operator (briqadir)) and covers what the RS3 run
// (scripts/parity/s3-rs/rs3-proto.mjs part roles) left unverified: whether the matrix differs per farm, the effect of a
// pick on a signed-in user of that role (nav, read-only banner, money), a role name of spaces / 120+ characters, a new
// role's modal, the used note after a user takes the role and «Rolu sil» after the user is moved away, a double click
// on «Bəli, sil».
// Every write happens in a throw-away browser context seeded from the owner data: the owner file is never touched.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-re/re-proto.mjs [width=1280] [part=all]
// Parts: modal, farm, effect, newrole.
import {
  chromium, openAs, nav, regTab, farm, topModal, fillOv, selectOv, clickBtn, toasts, stored, lastAudit, ovLoc, show,
  wait,
} from '../s3-rs/rs-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const browser = await chromium.launch();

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

/** The modal's current level per module (the filled button). */
const modalLevels = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).zIndex === '80').at(-1);
  return [...(ov?.querySelectorAll('div') ?? [])].filter((d) => d.children.length === 2 && d.lastElementChild.querySelectorAll('button').length === 3)
    .map((d) => `${d.firstElementChild.innerText.trim()}=${[...d.lastElementChild.querySelectorAll('button')].find((b) => getComputedStyle(b).color === 'rgb(255, 255, 255)')?.innerText.trim()}`);
});

/** One matrix cell (mark + tooltip) by role column and module row. */
const cell = (p, role, module) => p.evaluate(({ role, module }) => {
  const tb = document.querySelectorAll('main table')[1];
  if (!tb) return null;
  const i = [...tb.querySelectorAll('thead th')].findIndex((h) => h.textContent.trim().toLowerCase() === role.toLowerCase());
  const tr = [...tb.querySelectorAll('tbody tr')].find((r) => r.children[0].innerText.trim() === module);
  const td = tr?.children[i];
  return td ? `${td.innerText.trim()} «${td.title}»` : null;
}, { role, module });

const closeModal = async (p) => { if (await topModal(p)) await (await ovLoc(p, 'button')).first().click(); await wait(p, 300); };
const userRow = (p, name) => p.locator('main table').first().locator('tbody tr', { hasText: name }).first();

async function signOutIn(p, email) {
  if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 400); }
  await p.locator('.agri-nav', { hasText: 'Çıxış' }).first().click();
  await wait(p, 700);
  await p.locator('input').first().fill(email);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await wait(p, 1500);
}

const navItems = (p) => p.evaluate(() => [...document.querySelectorAll('.agri-nav')].map((e) => e.innerText.trim().split('\n')[0]).filter(Boolean));
const readOnlyLines = (p) => p.evaluate(() => document.body.innerText.split('\n').map((t) => t.trim()).filter((t) => /YALNIZ|yalnız oxu|yalnız bax|Baxır rejimi/i.test(t)).slice(0, 4));

try {
  if (on('modal')) {
    // The owner's screenshot: «Rol icazələri — Operator (briqadir)» (docs/questions/image.png).
    const p = await openUsers();
    show('M1 Operator column cells', await p.evaluate(() => {
      const tb = document.querySelectorAll('main table')[1];
      const i = [...tb.querySelectorAll('thead th')].findIndex((h) => /^operator/i.test(h.textContent.trim()));
      return [...tb.querySelectorAll('tbody tr')].map((r) => `${r.children[0].innerText.trim()}=${r.children[i].innerText.trim()}`);
    }));
    await openRoleModal(p, 'Operator (briqadir)'); await wait(p);
    const m = await topModal(p);
    show('M2 Operator modal frame', { z: m?.z, box: m?.box, title: m?.text[0], note: m?.text[1], tail: m?.text.slice(-3) });
    show('M3 Operator modal levels', await modalLevels(p));
    show('M4 focus on open', await p.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.innerText?.slice(0, 20) ?? ''}`));
    // Double click on a segment button: the second click is the same value (no second audit).
    const nA = ((await stored(p, 'userAudit')) || []).length;
    await p.evaluate(() => {
      const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).zIndex === '80').at(-1);
      const row = [...ov.querySelectorAll('div')].find((d) => d.children.length === 2 && d.firstElementChild.innerText.trim() === 'Texnika');
      const b = [...row.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Baxır');
      b.click(); b.click();
    });
    await wait(p, 500);
    show('M5 double click Texnika Baxır', { audits: ((await stored(p, 'userAudit')) || []).length - nA, audit: (await lastAudit(p))[0], seg: await seg(p, 'Texnika', '') });
    await closeModal(p);
    show('M6 matrix after close', await cell(p, 'Operator (briqadir)', 'Texnika'));
    await p.context().close();
  }

  if (on('farm')) {
    // Is the matrix per farm? Set Operator · Texnika = Tam on Quba Bağı, then read it on the other farms.
    const p = await openUsers();
    await openRoleModal(p, 'Operator (briqadir)'); await wait(p);
    await seg(p, 'Texnika', 'Tam'); await wait(p, 400);
    show('F1 audit', (await lastAudit(p))[0]);
    await closeModal(p);
    show('F2 Quba Bağı Operator · Texnika', await cell(p, 'Operator (briqadir)', 'Texnika'));
    show('F2b stored cfgRolePerms Operator', (await stored(p, 'cfgRolePerms'))?.['Operator (briqadir)'] ?? null);
    for (const f of ['Şamaxı Bağı', 'Bütün bağlar']) {
      await farm(p, f);
      await regTab(p, width, 'users');
      show(`F3 ${f} Operator · Texnika`, await cell(p, 'Operator (briqadir)', 'Texnika'));
      await openRoleModal(p, 'Operator (briqadir)'); await wait(p);
      show(`F3b ${f} modal Texnika`, await seg(p, 'Texnika', ''));
      await closeModal(p);
    }
    await p.context().close();
  }

  if (on('effect')) {
    // A pick reaches a signed-in user of that role: Operator · Texnika Tam, Sahə işləri Baxır, Maliyyə Baxır.
    const p = await openUsers();
    await openRoleModal(p, 'Operator (briqadir)'); await wait(p);
    for (const [mod, lv] of [['Texnika', 'Tam'], ['Sahə işləri', 'Baxır'], ['Maliyyə', 'Baxır']]) { await seg(p, mod, lv); await wait(p, 350); }
    show('E1 audits', await lastAudit(p, 3));
    await closeModal(p);
    await signOutIn(p, 'resad@agroshefa.az');
    show('E2 resad@ nav', await navItems(p));
    show('E2b landing view', await p.evaluate(() => document.querySelector('main')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 3)));
    if (await nav(p, width, 'Sahə işləri')) {
      show('E3 Sahə işləri read-only lines', await readOnlyLines(p));
      show('E3b write buttons visible', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => b.innerText.trim()).filter((t) => /Yeni|Plan|Tamamla|əlavə/i.test(t)).slice(0, 6)));
    }
    if (await nav(p, width, 'Maliyyə')) show('E4 Maliyyə opens', await p.evaluate(() => document.querySelector('main')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 4)));
    if (await nav(p, width, 'Materiallar')) show('E5 Materiallar money («gizli» count)', await p.evaluate(() => (document.querySelector('main')?.innerText.match(/gizli/g) || []).length));
    await p.context().close();
  }

  if (on('newrole')) {
    const p = await openUsers();
    await p.locator('main button', { hasText: 'Yeni rol' }).click(); await wait(p);
    const f0 = await topModal(p);
    show('N1 form', { box: f0?.box, text: f0?.text, fields: f0?.fields });
    for (const v of ['   ', '  ab  ']) { await fillOv(p, 0, v); show(`N2 gate «${v}»`, (await topModal(p)).buttons.find((b) => b.startsWith('Əlavə et'))?.split('|').slice(0, 4)); }
    await fillOv(p, 0, 'R'.repeat(130));
    show('N3 130 typed → value length', await p.evaluate(() => [...document.querySelectorAll('input')].filter((i) => i.getBoundingClientRect().width > 0).at(-1)?.value.length));
    await p.keyboard.press('Escape'); await wait(p, 200);
    show('N4 Escape keeps form', !!(await topModal(p)));
    await fillOv(p, 0, '  QA RE Rol  ');
    const nR = ((await stored(p, 'userRoles')) || []).length;
    await (await ovLoc(p, 'button')).filter({ hasText: /^Əlavə et$/ }).dblclick(); await wait(p, 700);
    show('N5 double click create', { added: ((await stored(p, 'userRoles')) || []).length - nR, roles: await stored(p, 'userRoles'), toast: await lastToast(p), audit: (await lastAudit(p))[0], open: !!(await topModal(p)) });
    await closeModal(p);
    await p.waitForTimeout(3300);
    show('N6 new column cells', await p.evaluate(() => {
      const tb = document.querySelectorAll('main table')[1];
      const i = [...tb.querySelectorAll('thead th')].findIndex((h) => /qa re rol/i.test(h.textContent));
      return [i, [...tb.querySelectorAll('tbody tr')].map((r) => r.children[i]?.innerText.trim()).join('')];
    }));
    await openRoleModal(p, 'QA RE Rol'); await wait(p);
    const m = await topModal(p);
    show('N7 new role modal', { title: m?.text[0], tail: m?.text.slice(-2), levels: await modalLevels(p) });
    await seg(p, 'Sahə işləri', 'Baxır'); await wait(p, 400);
    show('N7b pick on a new role', (await lastAudit(p))[0]);
    await closeModal(p);
    // A user takes the role → used note; the user moves to Baxış → «Rolu sil» again.
    await p.locator('main button', { hasText: 'Yeni istifadəçi' }).first().click(); await wait(p);
    await fillOv(p, 0, 'QA RE İstifadəçi'); await fillOv(p, 1, 'qare@agroshefa.az');
    await selectOv(p, 0, 'QA RE Rol');
    await clickBtn(p, 'Əlavə et'); await wait(p, 600);
    show('N8 user with QA RE Rol', { toast: await lastToast(p), row: await userRow(p, 'QA RE İstifadəçi').innerText().catch(() => null) });
    await p.waitForTimeout(3300);
    await openRoleModal(p, 'QA RE Rol'); await wait(p);
    show('N9 modal with a user', (await topModal(p))?.text.slice(-2));
    await closeModal(p);
    await userRow(p, 'QA RE İstifadəçi').locator('button[title="Redaktə et"]').click(); await wait(p);
    await selectOv(p, 0, 'Baxış');
    await clickBtn(p, 'Yadda saxla'); await wait(p, 600);
    show('N10 user moved to Baxış', { toast: await lastToast(p), audit: (await lastAudit(p))[0] });
    await p.waitForTimeout(3300);
    await openRoleModal(p, 'QA RE Rol'); await wait(p);
    show('N11 modal after the move', (await topModal(p))?.text.slice(-2));
    await clickBtn(p, 'Rolu sil'); await wait(p, 300);
    const nA = ((await stored(p, 'userAudit')) || []).length;
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().width > 0 && x.innerText.trim() === 'Bəli, sil').at(-1); b?.click(); b?.click(); });
    await wait(p, 700);
    show('N12 double click «Bəli, sil»', { audits: ((await stored(p, 'userAudit')) || []).length - nA, audit: (await lastAudit(p))[0], toast: await lastToast(p), open: !!(await topModal(p)), roles: await stored(p, 'userRoles'), perms: (await stored(p, 'cfgRolePerms'))?.['QA RE Rol'] ?? null });
    // Sahib cannot be opened: no pencil on its column (re-check).
    show('N13 Sahib pencil', await p.evaluate(() => !!([...document.querySelectorAll('main th')].find((h) => h.textContent.trim().toLowerCase() === 'sahib')?.querySelector('button'))));
    await p.context().close();
  }
} finally {
  await browser.close();
}
