// A3-PLL gate (app only, the prototype has no server): KPI read and parcel-summary read failing, then retry.
// window.fetch is wrapped before the app loads; URLs matching window.__fail answer 500 until it is cleared.
// Usage: node scripts/parity/a3-pl-list/gate/errors.mjs [kpis|parcel-summary] [width] [one|all]
import { chromium, APP_URL } from '../../proto.mjs';

const what = process.argv[2] ?? 'kpis';
const W = Number(process.argv[3] ?? 1280);
const scope = process.argv[4] ?? 'one';
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: W, height: 900 } });
  await context.addInitScript(() => {
    const real = window.fetch.bind(window);
    window.__fail = null;
    window.__hits = 0;
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (window.__fail && url.includes(window.__fail)) {
        window.__hits += 1;
        return Promise.resolve(new Response(JSON.stringify({ code: 'INTERNAL', message: 'boom' }), { status: 500, headers: { 'Content-Type': 'application/json' } }));
      }
      return real(input, init);
    };
  });
  const page = await context.newPage();
  await page.goto(APP_URL + '/plantings');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.evaluate((w) => { window.__fail = w; }, `/plantings/${what}`);
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForTimeout(2500);
  if (scope === 'all') {
    await page.getByRole('button', { name: /Quba Bağı/ }).first().click();
    await page.waitForTimeout(300);
    await page.getByText('Bütün bağlar', { exact: true }).last().click();
  }
  await page.waitForTimeout(6000);
  const main = async () => (await page.locator('main').innerText()).replace(/\n+/g, ' | ').slice(0, 700);
  console.log('failing', what, 'hits', await page.evaluate(() => window.__hits));
  console.log('MAIN', await main());
  const retry = page.getByRole('button', { name: 'Yenidən cəhd et' });
  console.log('retry buttons', await retry.count());
  await page.evaluate(() => { window.__fail = null; });
  if (await retry.count()) await retry.first().click();
  await page.waitForTimeout(1500);
  console.log('AFTER RETRY', await main());
} finally {
  await browser.close();
}
