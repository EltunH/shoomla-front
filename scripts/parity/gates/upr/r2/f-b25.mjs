// UPR2 gate R2 item 3, hold B25: Zaur's row on f1 = Finance «Baxır» + money on (by the API, as round 1) -> Aqronom's
// nav has «Maliyyə», /finance opens, /finance/events f1 200 and f2 403, /auth/me f1 finance VIEW + SEE_MONEY.
// Usage: node f-b25.mjs <width> <height>
import { join } from 'node:path';
import { api, chromium, go, newPage, signIn } from '../r1/lib.mjs';
import { OUT, save } from './lib2.mjs';

const [width, height] = [Number(process.argv[2] ?? 1280), Number(process.argv[3] ?? 900)];
const R = { width };
const browser = await chromium.launch();
try {
  const { context, page } = await newPage(browser, width, height, 'f1');
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error).slice(0, 300)));
  await signIn(page, 'sahib@shoomla.az');
  const navOf = async () => {
    if (width < 1024) {
      const b = page.getByRole('button', { name: 'Menyunu aç' }).first();
      if (await b.count()) {
        await b.click();
        await page.waitForTimeout(400);
      }
    }
    const nav = (await page.getByRole('link').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
    if (width < 1024) await page.keyboard.press('Escape');
    return nav;
  };
  const signAs = async (email) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByRole('button', { name: 'Çıxış' }).first().click();
    await page.waitForTimeout(800);
    if (await page.getByRole('dialog').count()) await page.getByRole('dialog').getByRole('button').last().click();
    await page.getByLabel('E-poçt').fill(email);
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.waitForTimeout(2000);
    await page.setViewportSize({ width, height });
  };
  const row = (await api(page, 'GET', '/users/u-agr/permissions?farmId=f1')).body.data;
  const body = { farmId: 'f1', modules: { ...row.modules, finance: 'VIEW' }, toggles: row.toggles.map(({ module, key, on }) => ({ module, key, on: module === 'finance' && key === 'SEE_MONEY' ? true : on })), updatedAt: row.updatedAt };
  R.put = (await api(page, 'PUT', '/users/u-agr/permissions', body)).status;
  await signAs('aqronom@shoomla.az');
  const me = (await api(page, 'GET', '/auth/me')).body?.data;
  const f1 = me?.permissions?.find((p) => p.farmId === 'f1');
  R.me = { finance: f1?.modules?.finance, money: (f1?.toggles ?? []).filter((t) => t.module === 'finance' && t.key === 'SEE_MONEY') };
  R.nav = await navOf();
  R.navHasFinance = R.nav.includes('Maliyyə');
  await go(page, '/finance');
  await page.waitForTimeout(1800);
  R.financePage = { url: page.url(), text: (await page.locator('main').innerText().catch(() => '')).slice(0, 200), crashed: (await page.locator('body').innerText()).includes('Gözlənilməz xəta') };
  await page.screenshot({ path: join(OUT, `f-b25-${width}.png`) });
  R.eventsF1 = (await api(page, 'GET', '/finance/events?farmId=f1')).status;
  R.eventsF2 = (await api(page, 'GET', '/finance/events?farmId=f2')).status;
  R.errors = errors;
  await context.close();
} finally {
  save(`f-b25-${width}.json`, R);
  await browser.close();
}
