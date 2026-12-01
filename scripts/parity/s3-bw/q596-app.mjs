// Owner Q596 b (fix after BW8j2): «Verəcəyik — bu gün» lists the parties' dues again from the pending
// `GET /v1/balances/today` (BR-62). Measured on http://localhost:5173 (dev server: npx vite): the Sahib on Quba Bağı and
// «Bütün bağlar»; prints the card rows, the watched calls, the /v1 answers >= 400, console errors and overflow.
// Usage: node scripts/parity/s3-bw/q596-app.mjs [width] > scripts/parity/s3-bw/out/q596-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const page = await openApp(browser, '/finance?tab=cash', width, 900, 'sahib@shoomla.az');
const log = { calls: [], bad: [] };
page.on('request', (r) => {
  const url = new URL(r.url());
  if (/^\/v1\/(balances\/today|finance\/payroll-today|finance\/salaries\/pending|balances\/nisye)/.test(url.pathname))
    log.calls.push(`${r.method()} ${url.pathname} ?${url.searchParams.toString()}`);
});
page.on('response', (r) => {
  if (r.url().includes('/v1/') && r.status() >= 400) log.bad.push(`${r.status()} ${r.url()}`);
});
page.on('console', (m) => {
  if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
});
const rows = async () => {
  const card = page
    .locator('section', { has: page.getByRole('heading', { name: /^Verəcəyik — bu gün/ }) })
    .first();
  await card.waitFor();
  await page.waitForTimeout(1500);
  return (await card.locator(':scope > div').allInnerTexts()).map(clean);
};
const flush = async (tag) => {
  show(`${tag} rows`, await rows());
  show(`${tag} calls`, [...new Set(log.calls)]);
  show(`${tag} bad`, log.bad);
  show(
    `${tag} overflow`,
    await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth),
  );
  log.calls.length = 0;
  log.bad.length = 0;
};
await page.waitForTimeout(2000);
await flush('Quba');
await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
await page.getByText('Bütün bağlar', { exact: true }).last().click();
await page.waitForTimeout(2000);
await flush('all farms');
await browser.close();
