// Gate BG2 checker D: Sistem girişi (BW8d4, OA11), account actions, the lock delegate grant and its modal + the Sahib's
// notice (Z-20 / BW8d2), the role matrix in both /me shapes (FX3a), the nav per role in the backend /me shape (FX1).
// App only. Usage: node scripts/parity/gates/bg2/D-users-app.mjs [width] [part]
// part: users | delegate | roles | fx1 (default all)
import { chromium, dialog, dialogText, flush, go, open, overflow, pickFarm, show, toastAfter, toasts, tr, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const run = (name) => part === 'all' || part === name;
const browser = await chromium.launch();
const step = async (page, tag, fn) => {
  try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); await wait(page, 300); }
};
const writes = (log) => log.writes.filter((w) => !w.includes('/auth/'));
const fieldErrors = (page) => page.evaluate(() => [...document.querySelectorAll('[role=dialog] [id$="-error"], [role=dialog] p[role=alert]')].filter((e) => e.getClientRects().length).map((e) => e.textContent.trim()));
const relogin = async (page, email) => {
  if (width < 768) { await page.getByRole('button', { name: tr('shell.openMenu') }).click(); await wait(page, 300); }
  await page.getByRole('button', { name: /^Çıxış$/ }).first().click();
  await wait(page, 800);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  await wait(page, 700);
};
const usersRows = (page) => page.evaluate(() => {
  const rows = [...document.querySelectorAll('main tbody tr, main ul[aria-label] > li')].filter((e) => e.getClientRects().length);
  return rows.map((r) => r.innerText.replace(/\n+/g, ' | ').slice(0, 170));
});

try {
  if (run('users')) {
    console.log(`== users, sahib @${width}`);
    const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/registry/users' });
    await step(page, 'list', async () => {
      show('rows', await usersRows(page));
      show('list reads', log.reqs.filter((r) => r.includes('/v1/users')));
      show('overflow', await overflow(page));
    });
    await step(page, 'create', async () => {
      const add = page.getByRole('button', { name: /Yeni istifadəçi/ }).first();
      await add.click();
      await wait(page, 500);
      show('form', await dialogText(page));
      const d = dialog(page);
      const save = d.getByRole('button', { name: 'Əlavə et', exact: true });
      show('save disabled empty', await save.isDisabled());
      await save.click().catch(() => {});
      await wait(page, 300);
      show('empty submit errors', { errors: await fieldErrors(page), posts: writes(log).length });
      await d.getByLabel(/Ad Soyad/).fill('QA Gate İstifadəçi');
      await d.getByLabel(/E-poçt/).fill('muhasib@shoomla.az');
      const role = d.locator('select').first();
      show('role options', await role.evaluate((s) => [...s.options].map((o) => o.text)));
      await role.selectOption({ label: 'Mühasib' }).catch(() => {});
      const all = d.getByRole('checkbox', { name: /Bütün bağlar/ }).or(d.getByRole('switch', { name: /Bütün bağlar/ })).first();
      if (await all.isChecked().catch(() => false)) await all.click();
      await wait(page, 200);
      show('scope boxes', await d.locator('input[type=checkbox], [role=checkbox], [role=switch]').evaluateAll((xs) => xs.map((x) => `${x.getAttribute('aria-label') ?? x.labels?.[0]?.innerText ?? x.closest('label')?.innerText ?? ''}=${x.checked ?? x.getAttribute('aria-checked')}`)));
      const quba = d.getByRole('checkbox', { name: /Quba Bağı/ }).first();
      if (await quba.count()) await quba.click();
      const note = d.getByLabel(/Qeyd/);
      show('note attrs', { tag: await note.evaluate((e) => e.tagName), max: await note.getAttribute('maxlength'), disabled: await note.isDisabled() });
      await note.fill('x'.repeat(501));
      show('note length after 501', (await note.inputValue()).length);
      await note.fill('  Kassaya baxır  ');
      log.writes.length = 0;
      await save.click();
      await wait(page, 900);
      show('taken e-mail', { errors: await fieldErrors(page), open: (await dialog(page).count()) > 0, writes: writes(log) });
      await d.getByLabel(/E-poçt/).fill('qa.gate@');
      await save.click();
      await wait(page, 600);
      show('bad e-mail', { errors: await fieldErrors(page), writes: writes(log).length });
      await d.getByLabel(/E-poçt/).fill('qa.gate@shoomla.az');
      log.writes.length = 0;
      await save.dblclick();
      await wait(page, 1200);
      show('create', { writes: writes(log), toasts: await toasts(page), open: (await dialog(page).count()) > 0 });
      show('rows after create', (await usersRows(page)).slice(0, 2));
    });
    await step(page, 'edit Elşən note', async () => {
      const edit = page.getByRole('button', { name: 'Redaktə et: Elşən Quliyev' });
      await edit.click();
      await wait(page, 500);
      const d = dialog(page);
      show('edit form', await dialogText(page));
      const note = d.getByLabel(/Qeyd/);
      show('stored note', await note.inputValue());
      await note.fill('Yeni qeyd');
      log.writes.length = 0;
      await d.getByRole('button', { name: /Yadda saxla/ }).click();
      await wait(page, 900);
      show('edit note', { writes: writes(log), toasts: await toasts(page) });
      await edit.click();
      await wait(page, 500);
      await dialog(page).getByLabel(/Qeyd/).fill('');
      log.writes.length = 0;
      await dialog(page).getByRole('button', { name: /Yadda saxla/ }).click();
      await wait(page, 900);
      show('clear note', { writes: writes(log), row: (await usersRows(page)).find((r) => r.includes('Elşən')) });
      await edit.click();
      await wait(page, 500);
      log.writes.length = 0;
      await dialog(page).getByRole('button', { name: /Yadda saxla/ }).click();
      await wait(page, 900);
      show('save unchanged (no note)', { writes: writes(log) });
    });
    await step(page, 'actions', async () => {
      for (const [person, label] of [['Səbuhi Nəsirov', 'Reset linki göndər'], ['Aysel Quliyeva', 'Dəvəti yenidən göndər'], ['Aysel Quliyeva', 'Dəvəti yenidən göndər'], ['Aysel Quliyeva', 'Reset linki göndər'], ['Elşən Quliyev', 'Kilidi aç'], ['Tural Quliyev', 'Reset linki göndər']]) {
        await page.getByRole('button', { name: `Redaktə et: ${person}` }).click();
        await wait(page, 500);
        const b = dialog(page).getByRole('button', { name: label, exact: true });
        show(`${person} form buttons`, await dialog(page).getByRole('button').evaluateAll((bs) => bs.map((x) => `${x.innerText.trim()}${x.disabled ? '(disabled)' : ''}`).filter(Boolean)));
        if (!(await b.count())) { show(`${person} ${label}`, 'no button'); await page.keyboard.press('Escape'); await wait(page, 300); continue; }
        log.writes.length = 0;
        await b.dblclick();
        await wait(page, 900);
        show(`${person} ${label}`, { writes: writes(log), bad: log.bad.slice(-1), toasts: await toastAfter(page), dialog: (await dialogText(page))?.slice(0, 120) ?? null });
        if (await dialog(page).count()) { await page.keyboard.press('Escape'); await wait(page, 300); }
        log.bad.length = 0;
      }
      show('status cells', await usersRows(page));
    });
    flush('users', log);
    await context.close();
    for (const role of ['menecer', 'muhasib', 'baxis']) {
      const { context: c, page: p } = await open(browser, { email: `${role}@shoomla.az`, width, path: '/registry/users' });
      show(`${role} /registry/users`, { url: new URL(p.url()).pathname, h1: await p.locator('h1').first().innerText().catch(() => null), tabs: await p.locator('nav a[href^="/registry/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href'))).catch(() => []) });
      await c.close();
    }
  }

  if (run('delegate')) {
    console.log(`== delegate + notice @${width}`);
    const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/finance' });
    const chip = () => page.getByRole('button', { name: /^Dövr kilidi$|^Kilid:/ }).first();
    const openLock = async () => { await chip().click(); await wait(page, 900); return page.getByRole('dialog', { name: 'Dövr kilidi' }); };
    const btns = (d) => d.evaluate((el) => [...el.querySelectorAll('button')].map((b) => `${b.innerText.trim()}${b.disabled ? ' (disabled)' : ''}`));
    await step(page, 'S0 lock Quba 30.09', async () => {
      await pickFarm(page, 'Quba Bağı');
      const d = await openLock();
      await d.getByLabel('Kilid tarixi').fill('2026-09-30');
      await wait(page, 300);
      await d.getByRole('button', { name: 'Saxla' }).click();
      await wait(page, 1200);
      show('S0', { chip: await chip().innerText(), toasts: await toasts(page) });
    });
    await step(page, 'grant Leyla', async () => {
      await go(page, '/registry/users');
      const row = page.locator('main tbody tr, main ul[aria-label] > li').filter({ hasText: 'Leyla Məmmədova' }).first();
      await row.getByRole('button', { name: /Kassa icazəsi/ }).click();
      await wait(page, 800);
      const k = page.getByRole('dialog', { name: 'Kassa icazəsi' });
      show('kassa modal', (await k.innerText()).replace(/\n+/g, ' | ').slice(0, 400));
      log.writes.length = 0;
      await k.getByRole('switch', { name: 'Dövr kilidini idarə edir' }).dblclick();
      await wait(page, 1000);
      show('grant', { writes: writes(log), toasts: await toasts(page), checked: await k.getByRole('switch', { name: 'Dövr kilidini idarə edir' }).getAttribute('aria-checked'), dialogs: await page.locator('[role=dialog], [role=alertdialog]').count() });
      await page.keyboard.press('Escape');
      await wait(page, 500);
      if (await page.locator('[role=dialog]').count()) { await page.keyboard.press('Escape'); await wait(page, 400); }
      show('summary', await row.getByRole('button', { name: /Kassa icazəsi/ }).innerText().catch(() => null));
    });
    await relogin(page, 'muhasib@shoomla.az');
    await step(page, 'delegate modal', async () => {
      await go(page, '/finance');
      await pickFarm(page, 'Quba Bağı');
      const d = await openLock();
      show('D1 text', (await d.innerText()).replace(/\n+/g, ' | '));
      show('D1 buttons', await btns(d));
      show('D1 inputs', await d.locator('input, textarea').evaluateAll((xs) => xs.map((x) => `${x.type}=${x.value}`)));
      for (const v of ['2026-08-31', '', '2026-09-30', '2099-01-01']) {
        await d.getByLabel('Kilid tarixi').fill(v);
        await wait(page, 300);
        log.writes.length = 0;
        const save = d.getByRole('button', { name: 'Saxla' });
        const disabled = await save.isDisabled();
        if (!disabled) { await save.click(); await wait(page, 900); }
        show(`date «${v}»`, { saveDisabled: disabled, red: (await d.innerText().catch(() => '')).split('\n').filter((l) => /əvvəldir|bu gündən/.test(l)), writes: writes(log), bad: log.bad.slice(-1), toasts: await toasts(page) });
      }
      await d.getByLabel('Kilid tarixi').fill('2026-10-31');
      await wait(page, 300);
      log.writes.length = 0;
      await d.getByRole('button', { name: 'Saxla' }).dblclick();
      await wait(page, 1200);
      show('forward save', { writes: writes(log), toasts: await toasts(page), open: await page.getByRole('dialog', { name: 'Dövr kilidi' }).count(), chip: await chip().innerText() });
      show('overflow', await overflow(page));
    });
    await step(page, 'delegate Bütün bağlar', async () => {
      await pickFarm(page, 'Bütün bağlar');
      const d = await openLock();
      show('all farms delegate', { text: (await d.innerText()).replace(/\n+/g, ' | ').slice(0, 400), buttons: await btns(d) });
      await page.keyboard.press('Escape');
    });
    await relogin(page, 'sahib@shoomla.az');
    await step(page, 'Sahib notice', async () => {
      await go(page, '/finance');
      await pickFarm(page, 'Quba Bağı');
      const d = await openLock();
      show('N1 text', (await d.innerText()).replace(/\n+/g, ' | '));
      const seen = d.getByRole('button', { name: 'Gördüm' });
      show('Gördüm', await seen.count() ? await seen.evaluate((b) => { const r = b.getBoundingClientRect(); const c = getComputedStyle(b); return `${Math.round(r.width)}x${Math.round(r.height)} ${c.color} on ${c.backgroundColor}`; }) : 'absent');
      if (await seen.count()) {
        log.writes.length = 0;
        await seen.dblclick();
        await wait(page, 1200);
        show('after Gördüm', { writes: writes(log), toasts: await toasts(page), stillOpen: await page.getByRole('dialog', { name: 'Dövr kilidi' }).count(), notice: (await d.innerText().catch(() => '')).split('\n').filter((l) => /dəyişdi/.test(l)) });
      }
      await page.keyboard.press('Escape');
      await pickFarm(page, 'Bütün bağlar');
      const d2 = await openLock();
      show('Sahib Bütün bağlar', { text: (await d2.innerText()).replace(/\n+/g, ' | ').slice(0, 400), buttons: await btns(d2) });
      await page.keyboard.press('Escape');
    });
    await relogin(page, 'muhasib@shoomla.az');
    await step(page, 'delegate both farms', async () => {
      await go(page, '/finance');
      await pickFarm(page, 'Quba Bağı');
      const d = await openLock();
      await d.getByRole('button', { name: /Bütün bağlara eyni/ }).click();
      await d.getByLabel('Kilid tarixi').fill('2026-11-15');
      await wait(page, 400);
      log.writes.length = 0;
      await d.getByRole('button', { name: 'Saxla' }).click();
      await wait(page, 1200);
      show('row 4 all farms forward', { writes: writes(log).filter((w) => !w.includes('preview')), toasts: await toasts(page), bad: log.bad.slice(-1) });
    });
    await relogin(page, 'sahib@shoomla.az');
    await step(page, 'Sahib notices under Bütün bağlar', async () => {
      await go(page, '/finance');
      await pickFarm(page, 'Bütün bağlar');
      const d = await openLock();
      show('notices', (await d.innerText()).split('\n').filter((l) => /dəyişdi|Gördüm/.test(l)));
      show('buttons', await btns(d));
      const seen = d.getByRole('button', { name: 'Gördüm' });
      if (await seen.count()) {
        log.writes.length = 0;
        await seen.first().click();
        await wait(page, 1000);
        show('Gördüm under all', { writes: writes(log), toasts: await toasts(page), left: (await d.innerText()).split('\n').filter((l) => /dəyişdi/.test(l)) });
      }
      await page.keyboard.press('Escape');
    });
    await step(page, 'revoke', async () => {
      await go(page, '/registry/users');
      const row = page.locator('main tbody tr, main ul[aria-label] > li').filter({ hasText: 'Leyla Məmmədova' }).first();
      await row.getByRole('button', { name: /Kassa icazəsi/ }).click();
      await wait(page, 800);
      const k = page.getByRole('dialog', { name: 'Kassa icazəsi' });
      log.writes.length = 0;
      await k.getByRole('switch', { name: 'Dövr kilidini idarə edir' }).click();
      await wait(page, 600);
      const all = await page.locator('[role=dialog], [role=alertdialog]').evaluateAll((ds) => ds.map((d) => `${d.getAttribute('role')}: ${d.innerText.replace(/\n+/g, ' | ').slice(0, 160)}`));
      show('revoke dialogs', all);
      const confirmBox = page.locator('[role=alertdialog], [role=dialog]').filter({ hasNotText: 'Pul verir' }).last();
      if (all.length > 1) { show('revoke confirm buttons', await confirmBox.getByRole('button').allInnerTexts()); await confirmBox.getByRole('button').last().click(); await wait(page, 900); }
      show('revoke', { writes: writes(log), toasts: await toasts(page) });
    });
    flush('delegate', log);
    await context.close();
  }

  if (run('roles')) {
    for (const shape of ['per-farm', 'backend']) {
      console.log(`== roles matrix ${shape} @${width}`);
      const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/registry/users', shape });
      await step(page, 'matrix', async () => {
        const matrix = await page.evaluate(() => {
          const tables = [...document.querySelectorAll('main table')];
          const t = tables.find((x) => /Operator/.test(x.innerText) && /Aqronom/.test(x.innerText));
          if (!t) return null;
          return [...t.querySelectorAll('tr')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()).slice(0, 16);
        });
        show('matrix', matrix);
        show('reads', log.reqs.filter((r) => /roles|custom-roles/.test(r)));
        const op = page.getByRole('button', { name: /Operator/ }).filter({ hasNotText: /istifadəçi/ });
        show('Operator buttons', await op.evaluateAll((bs) => bs.map((b) => (b.getAttribute('aria-label') || b.innerText).trim())));
        if (await op.count()) {
          await op.first().click();
          await wait(page, 700);
          const d = dialog(page);
          show('Operator modal', (await d.innerText()).replace(/\n+/g, ' | ').slice(0, 900));
          show('modal box', await d.evaluate((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} scrollW ${e.scrollWidth}>${e.clientWidth}`; }));
          const rowOf = (name) => d.locator(`xpath=.//*[normalize-space(text())="${name}"]/ancestor::*[.//button[normalize-space()="Görmür"]][1]`);
          for (const [mod, level] of [['Aqronomluq', 'Tam'], ['Aqronomluq', 'Tam'], ['Materiallar & Anbar', 'Tam']]) {
            log.writes.length = 0;
            const b = d.getByRole('button', { name: `${mod}: ${level}`, exact: true });
            if (!(await b.count())) { show(`${mod} → ${level}`, 'no button'); continue; }
            await b.first().click();
            await wait(page, 900);
            show(`${mod} → ${level}`, { writes: writes(log), bad: log.bad.slice(-1), toasts: await toasts(page), pressed: await b.first().getAttribute('aria-pressed') });
          }
          await page.keyboard.press('Escape');
        }
      });
      flush(shape, log);
      await context.close();
    }
  }

  if (run('fx1')) {
    for (const role of ['sahib', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis']) {
      const { context, page, log } = await open(browser, { email: `${role}@shoomla.az`, width, shape: 'backend' });
      let nav = await page.evaluate(() => [...document.querySelectorAll('nav[aria-label="Əsas menyu"] a')].filter((a) => a.offsetParent !== null).map((a) => a.getAttribute('href')));
      if (!nav.length && width < 768) { await page.getByRole('button', { name: tr('shell.openMenu') }).click(); await wait(page, 400); nav = await page.evaluate(() => [...document.querySelectorAll('nav[aria-label="Əsas menyu"] a')].filter((a) => a.offsetParent !== null).map((a) => a.getAttribute('href'))); }
      show(`fx1 ${role}`, { landing: new URL(page.url()).pathname, nav, bad: log.bad.filter((b) => !b.includes('refresh')) });
      await context.close();
    }
  }
} finally {
  await browser.close();
}
