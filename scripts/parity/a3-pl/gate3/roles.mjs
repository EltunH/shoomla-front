import { chromium, app, go, allFarms } from './lib.mjs';
const browser = await chromium.launch();
const panelOf = (page) => page.locator('section[aria-label*="kvartal"]').filter({ has: page.getByRole('button', { name: 'Sortlar' }) }).first();

// G-7 live: seasons read returns none (one orchard, then all orchards)
const noSeasons = (all) => {
  if (location.port !== '5173') return;
  if (all) localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'all' }, version: 1 }));
  const orig = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (url.pathname.endsWith('/v1/seasons'))
      return new Response(JSON.stringify({ data: [], meta: { page: 1, limit: 20, total: 0, totalCapped: false } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    return orig(input, init);
  };
};
for (const all of [false, true]) {
  const page = await app(browser, { init: noSeasons, initArg: all });
  await go(page, '/plantings');
  await page.waitForTimeout(1500);
  console.log(`G-7 no seasons (all=${all}): manage buttons`, await page.getByRole('button', { name: /İdarə et/ }).count(), 'açıq cards', await page.getByText(/→ açıq/).count());
  await page.context().close();
}

// Maturity edge: decimal year (prototype parseInt keeps 2027)
{
  const page = await app(browser);
  await go(page, '/plantings');
  await page.getByRole('button', { name: /İdarə et/ }).click(); await page.waitForTimeout(800);
  const sz = page.locator('section[aria-label="Sezonlar"]');
  await sz.getByRole('button', { name: /Kvartallar \(/ }).first().click(); await page.waitForTimeout(500);
  const input = sz.locator('input[type=number]').first();
  const label = input.locator('xpath=..');
  console.log('maturity start', await input.inputValue(), JSON.stringify(await label.innerText()));
  await input.fill('2027.5'); await input.press('Tab'); await page.waitForTimeout(1200);
  const inp2 = sz.locator('input[type=number]').first();
  console.log('after 2027.5', await inp2.inputValue(), JSON.stringify(await inp2.locator('xpath=..').innerText()), 'toasts', JSON.stringify(await page.locator('[data-sonner-toast]').allInnerTexts()));
  await page.context().close();
}

// View role baxis@ and menecer@ (1280), one orchard and all
for (const email of ['baxis@shoomla.az', 'menecer@shoomla.az']) {
  const page = await app(browser, { email, path: '/plantings?parcel=f1k1' });
  await go(page, '/plantings?parcel=f1k1');
  const panel = panelOf(page);
  await panel.locator('ul > li > button[aria-expanded]').first().click(); await page.waitForTimeout(300);
  const btns = await page.locator('main button, main a').evaluateAll((els) => els.map((e) => e.innerText.trim()).filter((t) => /Redaktə|İtki|Sil|Əkmə|Sezonu bağla|Yenidən|Avtomatik|Bu sezondan/.test(t)));
  console.log(email, 'url', page.url(), 'write-ish buttons', JSON.stringify(btns));
  console.log(email, 'callout', await page.getByText('Bu modulda rolunuz yalnız baxışdır', { exact: false }).count());
  await page.getByRole('button', { name: /İdarə et/ }).click(); await page.waitForTimeout(800);
  const sz = page.locator('section[aria-label="Sezonlar"]');
  await sz.getByRole('button', { name: /Kvartallar \(/ }).first().click(); await page.waitForTimeout(500);
  const szb = await sz.locator('button').allInnerTexts();
  console.log(email, 'sezonlar buttons', JSON.stringify(szb.filter((t) => /Sezonu bağla|Avtomatik|Bu sezondan|Yenidən/.test(t))), 'inputs disabled', JSON.stringify(await sz.locator('input[type=number]').evaluateAll((els) => els.map((e) => e.disabled))));
  await page.context().close();
}
await browser.close();
