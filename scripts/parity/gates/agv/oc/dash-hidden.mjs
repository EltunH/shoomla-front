// Usage: node scripts/parity/gates/agv/oc/dash-hidden.mjs [width] - OC-5 / B16 live: the Sahib gives Operator «İdarə
// paneli: Baxır» with Maliyyə «Görmür"; the Operator (same page, in-memory mock db) opens the dashboard.
import { openApp, save, withBrowser } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const log = [];
await withBrowser(async (browser) => {
  const page = await openApp(browser, '/registry/users', width, height);
  const chartReqs = [];
  page.on('response', (r) => {
    if (r.url().includes('monthly-chart')) chartReqs.push(r.status());
  });
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: /Rolun icazələrini redaktə et: Operator/ }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await dialog.getByRole('button', { name: 'İdarə paneli: Baxır' }).click();
  await page.waitForTimeout(800);
  const money = await dialog.getByRole('button', { name: /^Maliyyə: / }).evaluateAll((els) =>
    els.map((el) => `${el.getAttribute('aria-label')}=${el.getAttribute('aria-pressed')}`),
  );
  log.push({ money, panel: await dialog.getByRole('button', { name: /^İdarə paneli: / }).evaluateAll((els) => els.map((el) => `${el.getAttribute('aria-label')}=${el.getAttribute('aria-pressed')}`)) });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Çıxış' }).first().click();
  await page.waitForTimeout(800);
  if (await page.getByRole('dialog').count()) {
    log.push({ logoutAsk: await page.getByRole('dialog').innerText() });
    await page.getByRole('dialog').getByRole('button').last().click();
  }
  await page.getByLabel('E-poçt').fill('operator@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForTimeout(2000);
  log.push({ afterLogin: page.url() });
  const nav = page.getByRole('link', { name: 'İdarə paneli' }).first();
  if (!(await nav.isVisible().catch(() => false))) await page.getByRole('button', { name: /Menyu|menu/i }).first().click().catch(() => {});
  await nav.click().catch((e) => log.push({ nav: String(e).slice(0, 120) }));
  await page.waitForTimeout(2500);
  const chart = page.getByTestId('dashboard-chart');
  log.push({ url: page.url(), chartCount: await chart.count(), text: await chart.innerText().catch(() => null), chartReqs });
  await page.screenshot({ path: new URL(`./out/dash-hidden-${width}.png`, import.meta.url).pathname.slice(1) });
  await page.context().close();
});
save(`dash-hidden-${width}.json`, log);
console.log(JSON.stringify(log, null, 1));
