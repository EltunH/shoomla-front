// Round 4: maturity year on blur. Counts toasts «Məhsuldarlıq ili yeniləndi» with a MutationObserver, and app PATCHes.
import { chromium, openProto, flat, protoNav } from '../gate/h.mjs';
import { app } from '../gate3/lib.mjs';

const TOAST = 'Məhsuldarlıq ili yeniləndi';
const watch = (page) =>
  page.evaluate((text) => {
    window.__toasts = 0;
    new MutationObserver((list) => {
      for (const m of list)
        for (const n of m.addedNodes)
          if (n.nodeType === 1 && n.textContent.includes(text)) window.__toasts += 1;
          else if (n.nodeType === 3 && n.textContent.includes(text)) window.__toasts += 1;
    }).observe(document.body, { childList: true, subtree: true });
  }, TOAST);
const toasts = (page) => page.evaluate(() => window.__toasts);

const browser = await chromium.launch();

// Prototype
{
  const p = await openProto(browser, 1280);
  await protoNav(p, 1280);
  await p.locator('button', { hasText: 'İdarə et' }).click();
  await p.waitForTimeout(500);
  const sz = p.locator('[data-screen-label="Sezonlar"]');
  await sz.locator('button', { hasText: 'Kvartallar (' }).first().click();
  await p.waitForTimeout(300);
  const inp = sz.locator('input[type=number]').first();
  const row = inp.locator('xpath=ancestor::div[1]');
  await watch(p);
  const state = async (label) =>
    console.log('P', label, JSON.stringify([await inp.inputValue(), flat(await row.innerText()).slice(0, 80), await toasts(p)]));
  await state('start');
  await inp.fill('2028');
  await inp.press('Tab');
  await p.waitForTimeout(900);
  await state('fill 2028 + Tab');
  await inp.focus();
  await inp.press('Tab');
  await p.waitForTimeout(900);
  await state('focus + Tab, no change');
  await inp.fill('2028.5');
  await inp.press('Tab');
  await p.waitForTimeout(900);
  await state('fill 2028.5 + Tab (same manual year)');
  await inp.fill('2028');
  await inp.press('Tab');
  await p.waitForTimeout(900);
  await state('fill 2028 + Tab (same manual year)');
  await p.context().close();
}

// App
{
  const page = await app(browser, { path: '/plantings' });
  let patches = 0;
  page.on('request', (r) => {
    if (r.method() !== 'GET' && /maturity|mature|parcels/.test(r.url())) {
      patches += 1;
      console.log('  req', r.method(), r.url().replace(/^https?:\/\/[^/]+/, ''), r.postData());
    }
  });
  await page.getByRole('button', { name: /İdarə et/ }).first().click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: /Kvartallar \(3\)/ }).first().click();
  await page.waitForTimeout(400);
  await watch(page);
  const inputs = page.locator('input[type=number]');
  const info = async () =>
    page.evaluate(() =>
      [...document.querySelectorAll('input[type=number]')].map((i) => [i.value, i.closest('label')?.innerText.replace(/\n/g, ' ')]),
    );
  console.log('A start', JSON.stringify(await info()));
  const manualIndex = (await info()).findIndex(([, t]) => /əl ilə/.test(t ?? ''));
  console.log('A manual index', manualIndex);
  const inp = inputs.nth(manualIndex);
  await inp.focus();
  await inp.press('Tab');
  await page.waitForTimeout(1200);
  console.log('A focus + Tab on manual, no change', JSON.stringify(await info()), 'toasts', await toasts(page), 'writes', patches);
  const auto = inputs.nth((await info()).findIndex(([, t]) => /avtomatik/.test(t ?? '')));
  await auto.focus();
  await auto.press('Tab');
  await page.waitForTimeout(1200);
  console.log('A focus + Tab on automatic, no change', 'toasts', await toasts(page), 'writes', patches);
  await page.context().close();
}
await browser.close();
