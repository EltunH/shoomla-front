// Gate S2 round 1: which prop React warns about («React does not recognize the `%s` prop») and at which step:
// sign-in, journal, the «Tamamla» dialog of a line, the tick, the detail. Prints each console error with its args.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/console-prop.mjs [docNo] [email]
import { chromium } from '@playwright/test';
import { signIn, show } from './lib.mjs';

const docNo = process.argv[2] ?? 'Sİ-031';
const email = process.argv[3] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  let step = 'load';
  page.on('console', async (m) => {
    if (m.type() !== 'error') return;
    const args = await Promise.all(m.args().map((a) => a.jsonValue().catch(() => '?')));
    console.log(`[${step}]`, args.map((a) => String(a).slice(0, 300)).join(' | ').slice(0, 900));
  });
  await page.goto('http://localhost:5173/field-work');
  step = 'sign-in';
  await signIn(page, email);
  await page.getByText(docNo, { exact: true }).first().waitFor();
  step = 'complete dialog';
  const line = page
    .locator('tr, li, article, [role="listitem"]', { hasText: docNo })
    .filter({ has: page.getByRole('button', { name: 'Tamamla' }) })
    .last();
  await line.getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: /İşi tamamla/ });
  await dialog.waitFor();
  await page.waitForTimeout(1000);
  step = 'actual typed';
  await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('44');
  await page.waitForTimeout(1000);
  if (await dialog.getByLabel('Materialsız tamamla').count()) {
    step = 'tick';
    await dialog.getByLabel('Materialsız tamamla').check();
    await page.waitForTimeout(800);
  }
  show('done', docNo);
} finally {
  await browser.close();
}
