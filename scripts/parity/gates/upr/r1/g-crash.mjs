// Isolates the field-work crash under «Bütün bağlar» seen in e-readers (Aqronom: f1 money on, f2 every module NONE).
// Variants: user row money on f1 only; user row f2 NONE only; both; the role-level equivalent (role editor writes on the
// Aqronom role: money on f1 / every module NONE on f2) without any user row. Console errors are kept.
import { join } from 'node:path';
import { api, chromium, go, newPage, OUT, save, signIn } from './lib.mjs';

const R = {};
const browser = await chromium.launch();
const MODS = ['dashboard', 'orchards', 'plantings', 'fieldWork', 'materials', 'finance', 'agronomy', 'irrigation', 'machinery', 'registry', 'alerts', 'audit'];
try {
  for (const variant of ['userMoneyF1', 'userNoneF2', 'userBoth', 'roleMoneyF1', 'roleNoneF2', 'roleBoth']) {
    const { context, page } = await newPage(browser, 1280, 900, 'all');
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
    await signIn(page, 'sahib@shoomla.az');
    const getRow = (farm) => api(page, 'GET', `/users/u-agr/permissions?farmId=${farm}`);
    const put = async (farm, change) => {
      const c = (await getRow(farm)).body.data;
      const body = { farmId: farm, modules: { ...c.modules }, toggles: c.toggles.map(({ module, key, on }) => ({ module, key, on })), updatedAt: c.updatedAt };
      change(body);
      return (await api(page, 'PUT', '/users/u-agr/permissions', body)).status;
    };
    const roleRow = async (farm) => (await api(page, 'GET', `/roles?farmId=${farm}`)).body.data.find((r) => r.role === 'AGRONOMIST');
    const setup = [];
    if (variant === 'userMoneyF1' || variant === 'userBoth')
      setup.push(await put('f1', (b) => { b.toggles.find((t) => t.key === 'SEE_MONEY').on = true; }));
    if (variant === 'userNoneF2' || variant === 'userBoth')
      setup.push(await put('f2', (b) => { for (const k of Object.keys(b.modules)) b.modules[k] = 'NONE'; b.toggles.forEach((t) => { t.on = false; }); }));
    if (variant === 'roleMoneyF1' || variant === 'roleBoth') {
      const row = await roleRow('f1');
      setup.push((await api(page, 'PUT', '/roles/AGRONOMIST/modules/finance/toggles/SEE_MONEY', { farmId: 'f1', on: true, updatedAt: row.updatedAt })).status);
    }
    if (variant === 'roleNoneF2' || variant === 'roleBoth') {
      for (const m of MODS) {
        const row = await roleRow('f2');
        if (row.modules[m] === 'NONE') continue;
        setup.push((await api(page, 'PUT', `/roles/AGRONOMIST/modules/${m}`, { farmId: 'f2', level: 'NONE', updatedAt: row.updatedAt })).status);
      }
    }
    await page.getByRole('button', { name: 'Çıxış' }).first().click();
    await page.waitForTimeout(800);
    if (await page.getByRole('dialog').count()) await page.getByRole('dialog').getByRole('button').last().click();
    await page.getByLabel('E-poçt').fill('aqronom@shoomla.az');
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.waitForTimeout(2000);
    const me = (await api(page, 'GET', '/auth/me')).body?.data;
    errors.length = 0;
    await go(page, '/field-work');
    await page.waitForTimeout(2000);
    const text = await page.locator('body').innerText();
    R[variant] = {
      setup,
      meFarms: me?.farms?.map((f) => f.id),
      mePerms: me?.permissions?.map((p) => ({ farmId: p.farmId, toggles: p.toggles?.map((t) => `${t.module}.${t.key}`) })),
      crashed: text.includes('Gözlənilməz xəta'),
      manat: (text.match(/₼/g) || []).length,
      errors: errors.slice(0, 6),
    };
    await page.screenshot({ path: join(OUT, `g-${variant}.png`) });
    await context.close();
  }
} finally {
  save('g-crash.json', R);
  await browser.close();
}
