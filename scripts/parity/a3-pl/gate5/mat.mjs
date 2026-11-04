// Round 5: maturity year blur, same edge set on both sides, first kvartal row of the season's «Kvartallar» list.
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

async function run(side, page, inp, rowText, writes) {
  await watch(page);
  const wait = () => page.waitForTimeout(1200);
  const log = async (label) =>
    console.log(side, label.padEnd(44), JSON.stringify([await inp().inputValue(), (await rowText()).slice(0, 110), 'toasts', await toasts(page), 'writes', writes()]));
  const fill = async (v) => { await inp().fill(v); await inp().press('Tab'); await wait(); };
  await log('start');
  const auto = await inp().inputValue();
  await fill(auto); await log(`auto year ${auto} typed again on auto row`);
  await fill(auto); await log(`manual ${auto} typed again`);
  await fill('2027'); await log('fill 2027');
  await fill('2027'); await log('manual 2027 typed again');
  await fill('2027.5'); await log('2027.5 on manual 2027');
  await inp().focus(); await inp().press('Tab'); await wait(); await log('focus + Tab, no change (manual)');
  await fill('2150'); await log('fill 2150');
  await fill(''); await log('empty on manual 2150');
  await fill(''); await log('empty on auto');
  await fill('0'); await log('0 on auto');
  await fill('1800'); await log('1800 on auto');
  await fill('2027'); await log('fill 2027 (manual again)');
  await fill('0'); await log('0 on manual 2027');
  await fill('2027'); await log('fill 2027 (manual again)');
  await fill('1800'); await log('1800 on manual 2027');
  await fill('2199'); await log('fill 2199');
  await fill('2200'); await log('2200 on manual 2199');
  // Keys, to see whether a write fires per keystroke.
  await inp().click(); await page.keyboard.press('Control+A'); await page.keyboard.type('2030');
  await page.waitForTimeout(800); await log('keys 2030, before blur');
  await page.keyboard.press('Tab'); await wait(); await log('keys 2030, after Tab');
  await inp().click(); await page.keyboard.press('Control+A'); await page.keyboard.type('2031');
  await page.keyboard.press('Enter'); await wait(); await log('keys 2031 + Enter (no blur)');
  await page.keyboard.press('Tab'); await wait(); await log('then Tab');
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
  await run('P', p, inp, rowText, () => '-');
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
  await run('A', page, inp, rowText, () => writes);
  await page.context().close();
}
await browser.close();
