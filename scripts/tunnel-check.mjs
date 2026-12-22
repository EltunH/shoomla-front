// Checks a deployed build of the demo (MSW mock) through its public link: sign-in, a reload on a deep route, no
// horizontal overflow, no failed request. Usage: node scripts/tunnel-check.mjs https://<name>.trycloudflare.com
import { chromium } from '@playwright/test';

const url = process.argv[2]?.replace(/\/$/, '');
if (!url) {
  console.error('usage: node scripts/tunnel-check.mjs <url>');
  process.exit(2);
}

const browser = await chromium.launch();
let failed = false;
try {
  for (const width of [1280, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('requestfailed', (request) =>
      errors.push(`${request.url()} ${request.failure()?.errorText}`),
    );
    await page.goto(url);
    await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.locator('main h1').waitFor();
    await page.goto(`${url}/orchards`);
    await page.getByText('Mülkiyyət / İcarə').waitFor();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    const heading = await page.locator('main h1').innerText();
    if (errors.length > 0 || overflow > 0) failed = true;
    console.log(width, JSON.stringify({ heading, overflow, errors }));
    await page.close();
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
