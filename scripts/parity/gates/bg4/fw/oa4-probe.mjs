// Gate BG4: which /src/mocks/db.ts URL the app loaded (a vite HMR `?t=` stamp makes a bare import a second module).
import { chromium, openApp } from '../../../proto.mjs';
const browser = await chromium.launch();
const page = await openApp(browser, '/field-work', 1280);
const urls = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /mocks\/(db|attendance)\.ts/.test(n)));
console.log('db urls:', JSON.stringify(urls));
await browser.close();
