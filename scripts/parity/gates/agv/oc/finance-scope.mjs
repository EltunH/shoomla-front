// Usage: node scripts/parity/gates/agv/oc/finance-scope.mjs - Gəlir head under «Bütün bağlar» (OC-2, B6) and on the empty
// orchard of yeni@ (OC-2b, B3).
import { openApp, save, withBrowser } from './lib.mjs';

const log = [];
const headOf = async (page) => {
  const head = page.getByRole('heading', { name: 'Satış xülasəsi' });
  await head.waitFor({ timeout: 10000 }).catch(() => {});
  return (await page.locator('section', { has: head }).innerText().catch((e) => String(e).slice(0, 100))).slice(0, 1500);
};
await withBrowser(async (browser) => {
  let page = await openApp(browser, '/finance', 1280, 900);
  await page.waitForTimeout(1200);
  await page.getByRole('button', { name: 'Quba Bağı' }).first().click();
  await page.waitForTimeout(500);
  log.push({ picker: (await page.getByRole('menuitem').allInnerTexts().catch(() => [])).concat(await page.getByRole('option').allInnerTexts().catch(() => [])) });
  await page.getByText('Bütün bağlar', { exact: true }).first().click().catch((e) => log.push({ all: String(e).slice(0, 100) }));
  await page.waitForTimeout(1500);
  log.push({ allFarms: await headOf(page) });
  await page.context().close();
  page = await openApp(browser, '/finance', 1280, 900, 'yeni@shoomla.az');
  await page.waitForTimeout(1500);
  log.push({ yeni: await headOf(page) });
  await page.context().close();
});
save('finance-scope.json', log);
console.log(JSON.stringify(log, null, 1));
