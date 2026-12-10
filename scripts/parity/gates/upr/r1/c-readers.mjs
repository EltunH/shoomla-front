// UPR2 gate R1: readers of the user's row (nav, Finance page, field-work money, farm list), B3 B4 B5 B7 B26 B27 B28
// B30, the role editor and the user form as before. One page (the mock lives in memory): API calls with the app's own
// token for the set-up, the UI for what is checked. Usage: node c-readers.mjs [width height]
import { join } from 'node:path';
import { addRule, api, calls, chromium, go, level, newPage, OUT, pressed, save, signIn, toasts } from './lib.mjs';

const [width, height] = process.argv[2] ? [Number(process.argv[2]), Number(process.argv[3])] : [1280, 900];
const R = { width, errors: {} };
const step = async (name, fn) => {
  try {
    R[name] = await fn();
  } catch (error) {
    R.errors[name] = String(error).slice(0, 500);
  }
};
const mobile = width < 1024;

const browser = await chromium.launch();
try {
  const openMenu = async (page) => {
    if (mobile) {
      const b = page.getByRole('button', { name: 'Menyunu aç' }).first();
      if (await b.count()) {
        await b.click();
        await page.waitForTimeout(400);
      }
    }
  };
  const navLinks = async (page) => {
    await openMenu(page);
    const links = await page.getByRole('navigation').first().getByRole('link').allInnerTexts();
    if (mobile) await page.keyboard.press('Escape');
    return links.map((t) => t.trim()).filter(Boolean);
  };
  const farmOptions = async (page) => {
    const b = page.getByRole('button', { name: /^Bağ seçimi/ }).first();
    if (!(await b.count())) return 'no switcher';
    await b.click();
    await page.waitForTimeout(400);
    const options = await page.locator('[role=menuitem], [role=option], [role=menuitemradio]').allInnerTexts();
    await page.keyboard.press('Escape');
    return options.map((t) => t.split('\n')[0]);
  };
  const moneyOnFieldWork = async (page) => {
    await go(page, '/field-work');
    await page.waitForTimeout(1500);
    const text = await page.locator('body').innerText();
    return { manat: (text.match(/₼/g) || []).length, azn: (text.match(/AZN/g) || []).length, head: text.slice(0, 160) };
  };

  // Baseline: the Aqronom with no user row (own context = fresh mock).
  await step('baseline', async () => {
    const { context, page } = await newPage(browser, width, height, 'f1');
    await signIn(page, 'aqronom@shoomla.az', '/');
    const out = { nav: await navLinks(page), farms: await farmOptions(page), fieldWork: await moneyOnFieldWork(page) };
    await go(page, '/finance');
    await page.waitForTimeout(1200);
    out.finance = (await page.locator('body').innerText()).slice(0, 200);
    await context.close();
    return out;
  });

  const { context, page } = await newPage(browser, width, height, 'f1');
  await signIn(page, 'sahib@shoomla.az');
  const table = page.getByRole('table', { name: 'İstifadəçilər' });
  await table.waitFor();
  const row = (mail) => table.getByRole('row').filter({ hasText: mail });
  const pillOf = async (mail) => {
    const pill = row(mail).getByText(/^roldan fərqli/);
    return (await pill.count()) ? { text: await pill.innerText(), title: await pill.getAttribute('title') } : null;
  };
  const getRow = (user, farm) => api(page, 'GET', `/users/${user}/permissions?farmId=${farm}`);
  const put = async (user, farm, change) => {
    const current = (await getRow(user, farm)).body.data;
    const body = { farmId: farm, modules: { ...current.modules }, toggles: current.toggles.map(({ module, key, on }) => ({ module, key, on })), updatedAt: current.updatedAt };
    change(body);
    return api(page, 'PUT', `/users/${user}/permissions`, body);
  };
  const switchFarm = async (name) => {
    await page.getByRole('button', { name: /^Bağ seçimi/ }).first().click();
    await page.waitForTimeout(300);
    await page.locator('[role=menuitem], [role=option], [role=menuitemradio]').filter({ hasText: name }).first().click();
    await page.waitForTimeout(1200);
  };

  // Set-up rows by the API: Zaur f1 money on only; Zaur f2 every module NONE; Nigar f1 Texnika NONE.
  await step('setup', async () => ({
    zaurF1: (await put('u-agr', 'f1', (b) => { b.toggles.find((t) => t.key === 'SEE_MONEY').on = true; })).status,
    zaurF2: (await put('u-agr', 'f2', (b) => { for (const k of Object.keys(b.modules)) b.modules[k] = 'NONE'; b.toggles.forEach((t) => { t.on = false; }); })).status,
    nigarF1: (await put('u-view', 'f1', (b) => { b.modules.machinery = b.modules.machinery === 'NONE' ? 'VIEW' : 'NONE'; })).status,
    zaurF2Row: (await getRow('u-agr', 'f2')).body.data.modules,
  }));

  // B26 + the role editor as before: open, pick (a write), money switch, Finance with money off.
  await step('B26_roleEditor', async () => {
    const before = (await getRow('u-agr', 'f1')).body.data;
    await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Aqronom' }).click();
    const modal = page.getByRole('dialog').last();
    await modal.getByRole('group', { name: 'Texnika' }).waitFor();
    await page.waitForTimeout(400);
    const out = { title: (await modal.innerText()).split('\n')[0] };
    out.segment = await level(modal, 'Maliyyə', 'Baxır').evaluate((b) => {
      const s = getComputedStyle(b);
      return { h: b.offsetHeight, font: s.fontSize, weight: s.fontWeight, pad: s.padding, group: b.parentElement.offsetHeight, rowH: b.parentElement.parentElement.offsetHeight };
    });
    out.card = await modal.boundingBox();
    const tex = await pressed(modal, 'Texnika');
    await level(modal, 'Texnika', tex === 'Baxır' ? 'Tam' : 'Baxır').click();
    out.pickToast = await toasts(page, 900);
    out.texnikaNow = await pressed(modal, 'Texnika');
    const moneySw = modal.getByRole('switch', { name: /Pul məbləğlərini görür/ });
    out.moneySwitch = await moneySw.count();
    await level(modal, 'Maliyyə', 'Baxır').click();
    out.financeMoneyOffToast = (await toasts(page, 600)).at(-1);
    out.financeAfter = await pressed(modal, 'Maliyyə');
    if (out.moneySwitch) {
      await moneySw.click();
      await page.waitForTimeout(900);
      out.moneyAfterFlip = await moneySw.getAttribute('aria-checked');
      await moneySw.click();
      await page.waitForTimeout(900);
      out.moneyAfterFlipBack = await moneySw.getAttribute('aria-checked');
    }
    await level(modal, 'Texnika', tex).click();
    await page.waitForTimeout(900);
    out.texnikaRestored = await pressed(modal, 'Texnika');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    const after = (await getRow('u-agr', 'f1')).body.data;
    out.userRowUnchanged = JSON.stringify(before.modules) === JSON.stringify(after.modules) && before.updatedAt === after.updatedAt;
    out.userRowHasOverride = after.hasOverride;
    return out;
  });

  // The user form as before + B27: Səbuhi (Quba · Şamaxı, per-farm roles); a row on f2, then the f2 role → Aqronom.
  await step('B27', async () => {
    const setup = (await put('u-sebuhi', 'f2', (b) => { b.modules.audit = b.modules.audit === 'NONE' ? 'VIEW' : 'NONE'; })).status;
    await page.getByRole('button', { name: 'Redaktə et: Səbuhi Nəsirov' }).click();
    const form = page.getByRole('dialog', { name: /Redaktə — istifadəçi/ });
    await form.waitFor();
    await form.getByLabel('Şamaxı Bağı — rol *').selectOption('AGRONOMIST');
    await form.getByRole('button', { name: 'Yadda saxla' }).click();
    const t = await toasts(page, 1200);
    const formClosed = (await form.count()) === 0;
    await page.waitForTimeout(800);
    const users = (await api(page, 'GET', '/users')).body.data.find((u) => u.id === 'u-sebuhi');
    const rowF2 = (await getRow('u-sebuhi', 'f2')).body.data;
    return { setup, toasts: t, formClosed, farmOverrides: users.farmOverrides, rowF2: { role: rowF2.role, hasOverride: rowF2.hasOverride, audit: rowF2.modules.audit }, pillAtF1: await pillOf('sebuhi@shoomla.az') };
  });

  // UI refresh of the list: a save through the dialog (Tural f1, Texnika) invalidates the users list.
  await step('uiSave', async () => {
    await row('menecer@shoomla.az').getByRole('button', { name: 'Fərdi icazələr: Tural Quliyev' }).click();
    const d = page.getByRole('dialog', { name: 'Fərdi icazələr — Tural Quliyev' });
    await d.getByRole('group', { name: 'Texnika' }).waitFor();
    const now = await pressed(d, 'Texnika');
    await level(d, 'Texnika', now === 'Tam' ? 'Baxır' : 'Tam').click();
    await d.getByRole('button', { name: 'Yadda saxla', exact: true }).click();
    await d.waitFor({ state: 'detached' });
    await page.waitForTimeout(900);
    return 'ok';
  });

  // B2 / B3 / B4 / B5 pills per header farm.
  await step('pills', async () => {
    const mails = ['aqronom@shoomla.az', 'baxis@shoomla.az', 'menecer@shoomla.az', 'sebuhi@shoomla.az'];
    const out = {};
    for (const [farm, name] of [['f1', null], ['f2', 'Şamaxı Bağı'], ['all', 'Bütün bağlar']]) {
      if (name) await switchFarm(name);
      out[farm] = Object.fromEntries(await Promise.all(mails.map(async (m) => [m, await pillOf(m)])));
    }
    await page.screenshot({ path: join(OUT, `c-pills-all-${width}.png`) });
    return out;
  });

  // Under «Bütün bağlar»: the dialog's farm is the first farm (D4); Səbuhi on f2 shows the «rol dəyişib» callout.
  await step('B7_all_B5_callout', async () => {
    await row('sebuhi@shoomla.az').getByRole('button', { name: 'Fərdi icazələr: Səbuhi Nəsirov' }).click();
    const d = page.getByRole('dialog', { name: 'Fərdi icazələr — Səbuhi Nəsirov' });
    await d.getByRole('group', { name: 'Texnika' }).waitFor();
    const select = d.getByRole('combobox', { name: 'Bağ' });
    const out = { first: await select.inputValue(), headF1: (await d.innerText()).split('\n')[1] };
    out.calloutF1 = await d.getByText(/rolu fərdi icazələr yadda saxlanandan sonra dəyişib/).count();
    await select.selectOption('f2');
    await page.waitForTimeout(900);
    out.headF2 = (await d.innerText()).split('\n')[1];
    out.calloutF2 = await d.getByText(/rolu fərdi icazələr yadda saxlanandan sonra dəyişib/).count();
    out.statusF2 = await d.getByText(/^Roldan fərqli · son dəyişiklik/).count();
    out.marksF2 = await d.getByText('roldan fərqli', { exact: true }).count();
    await page.screenshot({ path: join(OUT, `c-callout-${width}.png`) });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    return out;
  });

  // B28: Şamaxı cut from Səbuhi's scope → the f2 row dropped, journal cleared.
  await step('B28', async () => {
    await page.getByRole('button', { name: 'Redaktə et: Səbuhi Nəsirov' }).click();
    const form = page.getByRole('dialog', { name: /Redaktə — istifadəçi/ });
    await form.waitFor();
    await form.getByLabel('Şamaxı Bağı', { exact: true }).uncheck();
    await form.getByRole('button', { name: 'Yadda saxla' }).click();
    const t = await toasts(page, 1200);
    await page.waitForTimeout(800);
    const users = (await api(page, 'GET', '/users')).body.data.find((u) => u.id === 'u-sebuhi');
    return { toasts: t, formClosed: (await form.count()) === 0, farmOverrides: users.farmOverrides, getF2: (await getRow('u-sebuhi', 'f2')).status, pillAll: await pillOf('sebuhi@shoomla.az') };
  });

  // B30: the journal.
  await step('B30', async () => {
    const res = await api(page, 'GET', '/audit?sourceModule=registry:users&pageSize=50');
    const items = (res.body?.data || []).filter((e) => /user_permissions/.test(JSON.stringify(e)));
    return { status: res.status, count: items.length, items: items.slice(0, 6) };
  });
  await step('B30_ui', async () => {
    await go(page, '/audit');
    await page.waitForTimeout(1800);
    const text = await page.locator('body').innerText();
    const lines = text.split('\n').filter((l) => /İstifadəçilər|icazə|təmizlən|dəyişdi/i.test(l)).slice(0, 15);
    await page.screenshot({ path: join(OUT, `c-audit-${width}.png`) });
    return lines;
  });

  // Readers: Zaur (f1 money only, f2 every module NONE) signs in.
  const signOutIn = async (mail) => {
    await openMenu(page);
    await page.getByRole('button', { name: 'Çıxış' }).first().click();
    await page.waitForTimeout(800);
    if (await page.getByRole('dialog').count()) await page.getByRole('dialog').getByRole('button').last().click();
    await page.getByLabel('E-poçt').waitFor();
    await page.getByLabel('E-poçt').fill(mail);
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.waitForTimeout(1800);
  };
  await step('readersMoneyOnly', async () => {
    await signOutIn('aqronom@shoomla.az');
    const out = { url: page.url(), nav: await navLinks(page), farms: await farmOptions(page), fieldWork: await moneyOnFieldWork(page) };
    out.me = (await api(page, 'GET', '/auth/me')).body?.data?.permissions?.map((p) => ({ farmId: p.farmId, finance: p.modules?.finance, toggles: p.toggles })) ?? null;
    out.meFarms = (await api(page, 'GET', '/auth/me')).body?.data?.farms?.map((f) => f.id) ?? null;
    return out;
  });
  await step('readersFinance', async () => {
    await signOutIn('sahib@shoomla.az');
    const r = await put('u-agr', 'f1', (b) => { b.modules.finance = 'VIEW'; b.toggles.find((t) => t.key === 'SEE_MONEY').on = true; });
    await signOutIn('aqronom@shoomla.az');
    const out = { put: r.status, nav: await navLinks(page) };
    await go(page, '/finance');
    await page.waitForTimeout(1500);
    out.finance = (await page.locator('body').innerText()).slice(0, 250);
    out.events = (await api(page, 'GET', '/finance/events?farmId=f1')).status;
    await page.screenshot({ path: join(OUT, `c-finance-${width}.png`) });
    return out;
  });
  R.calls = await calls(page);
  await context.close();
} finally {
  save(`c-readers-${width}.json`, R);
  await browser.close();
}
