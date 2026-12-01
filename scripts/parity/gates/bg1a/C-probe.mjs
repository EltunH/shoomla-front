// Gate BG1a checker C: a small probe of one app page (buttons of a row, open dialogs). Usage: node C-probe.mjs <path> <rowText> [width]
import { chromium, openApp } from '../../proto.mjs';
const [path = '/registry/products', text = 'Fındıq', w = '1280'] = process.argv.slice(2);
const browser = await chromium.launch();
try {
  const page = await openApp(browser, path, Number(w));
  await page.waitForTimeout(1200);
  const row = page.locator('table tbody tr').filter({ hasText: text }).first();
  console.log('row buttons', JSON.stringify(await row.evaluate((tr) => [...tr.querySelectorAll('button,[role=switch]')].map((b) => `${b.tagName}:${b.getAttribute('aria-label') || b.innerText.trim()}`))));
  console.log('dialogs', await page.getByRole('dialog').count());
} finally { await browser.close(); }
