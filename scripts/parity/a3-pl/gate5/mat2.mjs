// Round 5: blur without an edit on an automatic row; «2020.5» on automatic 2020; per-keystroke in the prototype.
import { chromium, openProto, flat, protoNav } from '../gate/h.mjs';
import { app } from '../gate3/lib.mjs';

const TOAST = 'Məhsuldarlıq ili yeniləndi';
const watch = (page) =>
  page.evaluate((text) => {
    window.__toasts = 0;
    new MutationObserver((list) => {
      for (const m of list)
        for (const n of m.addedNodes)
          if (n.textContent && n.textContent.includes(text)) window.__toasts += 1;
    }).observe(document.body, { childList: true, subtree: true });
  }, TOAST);
const toasts = (page) => page.evaluate(() => window.__toasts);

async function run(side, page, inp, rowText, writes, outside) {
  await watch(page);
  const wait = () => page.waitForTimeout(1200);
  const log = async (label) =>
    console.log(side, label.padEnd(40), JSON.stringify([await inp().inputValue(), (await rowText()).slice(0, 90), 'toasts', await toasts(page), 'writes', writes()]));
  await log('start');
  await inp().focus(); await inp().press('Tab'); await wait(); await log('auto: focus + Tab');
  await inp().click(); await outside().click(); await wait(); await log('auto: click in, click outside');
  await inp().click(); await page.keyboard.press('Control+A'); await page.keyboard.type('2'); await page.waitForTimeout(400);
  await log('auto: keys select-all + «2», no blur');
  await page.keyboard.press('Tab'); await wait(); await log('then Tab');
  await inp().fill('2020.5'); await page.waitForTimeout(400); await log('auto: fill 2020.5, no blur');
  await inp().press('Tab'); await wait(); await log('then Tab');
}

const browser = await chromium.launch();
{
  const p = await openProto(browser, 1280);
  await protoNav(p, 1280);
  await p.locator('button', { hasText: 'İdarə et' }).click();
  await p.waitForTimeout(500);
  const sz = p.locator('[data-screen-label="Sezonlar"]');
  await sz.locator('button', { hasText: 'Kvartallar (' }).first().click();
  await p.waitForTimeout(300);
  const inp = () => sz.locator('input[type=number]').first();
  const rowText = async () => flat(await inp().locator('xpath=ancestor::div[1]').innerText());
  await run('P', p, inp, rowText, () => '-', () => inp().locator('xpath=ancestor::div[1]/span[1]'));
  await p.context().close();
}
{
  const page = await app(browser, { path: '/plantings' });
  let writes = 0;
  page.on('request', (r) => {
    if (r.method() !== 'GET' && /maturity/.test(r.url())) {
      writes += 1;
      console.log('    req', r.method(), r.url().replace(/^https?:\/\/[^/]+/, ''), r.postData());
    }
  });
  await page.getByRole('button', { name: /İdarə et/ }).first().click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: /Kvartallar \(3\)/ }).first().click();
  await page.waitForTimeout(400);
  const inp = () => page.locator('input[type=number]').first();
  const rowText = async () => flat(await inp().locator('xpath=ancestor::div[1]').innerText());
  // Reset to automatic first if needed.
  await run('A', page, inp, rowText, () => writes, () => inp().locator('xpath=ancestor::div[1]/span[1]'));
  await page.context().close();
}
await browser.close();
