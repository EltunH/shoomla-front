// Gate followups-f1 (F1a2 I-12 .. I-15): the plantings season panel «İdarə et ›» for one user / orchard: land words,
// the parcel toggles, the young-harvest warning and question, and the totals line.
// Usage: node scripts/parity/gate-followups-f1/season-app.mjs <width> <email> <farm> > out/season-<tag>.txt
import { chromium, openApp, APP_URL, dump, log, pickFarm, overflow } from './sweep-lib.mjs';

const [width = '1280', email = 'sezon@shoomla.az', farm = 'Böyük Bağ'] = process.argv.slice(2);
const browser = await chromium.launch();
const p = await openApp(browser, '/plantings', Number(width), 900, email);
await pickFarm(p, farm);
await p.goto(`${APP_URL}/plantings`);
await p.waitForTimeout(2000);
log('farm button', await p.evaluate(() => [...document.querySelectorAll('header button')].map((b) => b.textContent.trim()).filter(Boolean).slice(0, 4)));
log('buttons with İdarə', await p.evaluate(() => [...document.querySelectorAll('button, a')].filter((b) => /İdarə/.test(b.textContent)).map((b) => b.textContent.trim())));
const manage = p.getByRole('button', { name: /İdarə et/ }).or(p.getByRole('link', { name: /İdarə et/ })).first();
if (await manage.count()) {
  await manage.click();
  await p.waitForTimeout(1500);
  await dump(p, `${email} ${farm} season panel`, 'body');
  const toggles = p.locator('button[aria-expanded="false"]').filter({ hasText: /^▸/ });
  for (let i = 0; i < Math.min(await toggles.count(), 3); i++) {
    await toggles.nth(i).click().catch(() => {});
    await p.waitForTimeout(600);
  }
  const young = p.locator('button[aria-expanded="false"]').filter({ hasText: /cavan/ });
  for (let i = 0; i < Math.min(await young.count(), 3); i++) {
    await young.nth(i).click().catch(() => {});
    await p.waitForTimeout(600);
  }
  await dump(p, `${email} ${farm} season panel, opened`, 'body');
} else log('İdarə et', await p.evaluate(() => document.querySelector('main')?.innerText.slice(0, 600)));
log('overflow', await overflow(p));
await browser.close();
