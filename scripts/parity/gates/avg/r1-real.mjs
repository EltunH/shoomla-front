// Gate AVG round 1 on the real backend app (http://localhost:5180): ONE sahib@ login, in-app navigation only, no write.
// The lots tab at 1280 then 390 in the same page: lots requests, openers, and when a lot opens its head and sort column.
import { launch } from '../bg5/lock.mjs';

const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms) => p.waitForTimeout(ms);
const browser = await launch();
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const seen = [];
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (/^\/v1\/finance\/(storage-)?lots/.test(u.pathname)) seen.push(`${r.request().method()} ${u.pathname} ${r.status()}`);
  });
  await page.goto('http://localhost:5180/login');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
  await wait(page, 2000);
  await page.getByRole('navigation').getByRole('link', { name: 'Maliyyə' }).first().click();
  await wait(page, 1500);
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await wait(page, 800);
    try {
      const strip = page.locator('main [aria-pressed]:visible').filter({ hasText: /^Saxlama/ });
      if (await strip.count()) await strip.first().click();
      else {
        await page.locator('main button[aria-expanded]:visible').first().click();
        await wait(page, 500);
        await page.locator('button:visible').filter({ hasText: /^Saxlama/ }).first().click();
      }
      await wait(page, 1500);
      show(`${w} url`, new URL(page.url()).search);
      const open = page.getByRole('button', { name: /LT-\d+ — lot kartını aç/ });
      show(`${w} openers`, await open.count());
      if (await open.count()) {
        await open.first().click();
        await wait(page, 1500);
        const d = page.locator('[role="dialog"]').last();
        show(`${w} Bağla buttons`, await d.getByRole('button', { name: 'Bağla' }).count());
        show(`${w} SORT width`, await d.getByText('SORT', { exact: true }).first().evaluate((e) => e.getBoundingClientRect().width));
        await d.getByRole('button', { name: 'Bağla' }).last().click();
        await wait(page, 700);
      } else show(`${w} main`, (await page.locator('main').innerText()).split('\n').filter(Boolean).slice(-6));
    } catch (e) {
      show(`${w} FAILED`, String(e).split('\n')[0]);
    }
  }
  show('requests', seen);
} finally {
  await browser.close();
}
