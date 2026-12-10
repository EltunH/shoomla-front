// UPR2 gate R1: the readers after a user row (Zaur: f1 money only, f2 every module NONE), header selection as given.
// Usage: node e-readers.mjs <selection f1|all> [width height]
import { join } from 'node:path';
import { api, chromium, go, newPage, OUT, save, signIn } from './lib.mjs';

const selection = process.argv[2] || 'all';
const [width, height] = process.argv[3] ? [Number(process.argv[3]), Number(process.argv[4])] : [1280, 900];
const mobile = width < 1024;
const R = { selection, width, errors: {} };
const step = async (name, fn) => {
  try {
    R[name] = await fn();
  } catch (error) {
    R.errors[name] = String(error).slice(0, 400);
  }
};
const browser = await chromium.launch();
try {
  const { context, page } = await newPage(browser, width, height, selection);
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(String(e).slice(0, 300)));
  await signIn(page, 'sahib@shoomla.az');
  const getRow = (user, farm) => api(page, 'GET', `/users/${user}/permissions?farmId=${farm}`);
  const put = async (user, farm, change) => {
    const current = (await getRow(user, farm)).body.data;
    const body = { farmId: farm, modules: { ...current.modules }, toggles: current.toggles.map(({ module, key, on }) => ({ module, key, on })), updatedAt: current.updatedAt };
    change(body);
    return api(page, 'PUT', `/users/${user}/permissions`, body);
  };
  const openMenu = async () => {
    if (!mobile) return;
    const b = page.getByRole('button', { name: 'Menyunu aç' }).first();
    if (await b.count()) {
      await b.click();
      await page.waitForTimeout(400);
    }
  };
  const signOutIn = async (mail) => {
    await openMenu();
    await page.getByRole('button', { name: 'Çıxış' }).first().click();
    await page.waitForTimeout(800);
    if (await page.getByRole('dialog').count()) await page.getByRole('dialog').getByRole('button').last().click();
    await page.getByLabel('E-poçt').waitFor();
    await page.getByLabel('E-poçt').fill(mail);
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.waitForTimeout(2000);
  };
  const state = async (tag) => {
    await page.screenshot({ path: join(OUT, `e-${tag}-${selection}-${width}.png`) });
    const me = (await api(page, 'GET', '/auth/me')).body?.data;
    await openMenu();
    const nav = (await page.getByRole('link').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
    if (mobile) await page.keyboard.press('Escape');
    const sw = page.getByRole('button', { name: /^Bağ seçimi/ }).first();
    let farms = null;
    if (await sw.count()) {
      farms = { label: await sw.getAttribute('aria-label') };
      await sw.click();
      await page.waitForTimeout(400);
      farms.options = (await page.locator('[role=menuitem], [role=option], [role=menuitemradio]').allInnerTexts()).map((t) => t.split('\n')[0]);
      await page.keyboard.press('Escape');
    }
    return {
      url: page.url(),
      body: (await page.locator('body').innerText()).slice(0, 300),
      nav,
      farms,
      meFarms: me?.farms?.map((f) => f.id),
      mePerms: me?.permissions?.map((p) => ({ farmId: p.farmId, finance: p.modules?.finance, fieldWork: p.modules?.fieldWork, toggles: p.toggles })),
      storage: await page.evaluate(() => localStorage.getItem('shoomla.farm-scope')),
    };
  };
  await step('setup', async () => ({
    f1: (await put('u-agr', 'f1', (b) => { b.toggles.find((t) => t.key === 'SEE_MONEY').on = true; })).status,
    f2: (await put('u-agr', 'f2', (b) => { for (const k of Object.keys(b.modules)) b.modules[k] = 'NONE'; b.toggles.forEach((t) => { t.on = false; }); })).status,
  }));
  await step('moneyOnly', async () => {
    await signOutIn('aqronom@shoomla.az');
    const out = await state('moneyOnly');
    await go(page, '/field-work');
    await page.waitForTimeout(2000);
    const text = await page.locator('body').innerText();
    out.fieldWork = { url: page.url(), manat: (text.match(/₼/g) || []).length, azn: (text.match(/AZN/g) || []).length };
    await page.screenshot({ path: join(OUT, `e-fieldwork-${selection}-${width}.png`), fullPage: false });
    return out;
  });
  await step('finance', async () => {
    await go(page, '/');
    await page.waitForTimeout(800);
    await signOutIn('sahib@shoomla.az');
    const r = await put('u-agr', 'f1', (b) => { b.modules.finance = 'VIEW'; b.toggles.find((t) => t.key === 'SEE_MONEY').on = true; });
    await signOutIn('aqronom@shoomla.az');
    const out = { put: r.status, ...(await state('finance')) };
    await go(page, '/finance');
    await page.waitForTimeout(1800);
    out.financePage = { url: page.url(), text: (await page.locator('body').innerText()).slice(0, 300) };
    out.events = (await api(page, 'GET', '/finance/events?farmId=f1')).status;
    out.eventsF2 = (await api(page, 'GET', '/finance/events?farmId=f2')).status;
    await page.screenshot({ path: join(OUT, `e-finance-${selection}-${width}.png`) });
    return out;
  });
  R.consoleErrors = consoleErrors;
  await context.close();
} finally {
  save(`e-readers-${selection}-${width}.json`, R);
  await browser.close();
}
