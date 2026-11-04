// Round 5: «Bütün bağlar» with one orchard's read failing, per endpoint, then healed + retry.
import { chromium, app, go } from '../gate3/lib.mjs';

const browser = await chromium.launch();
async function card(page) {
  return page.evaluate(() => {
    const h2 = [...document.querySelectorAll('h2')].find((e) => e.textContent.includes('Kvartallar'));
    const c = h2 ? h2.closest('div').parentElement : null;
    return {
      heads: [...(c?.querySelectorAll('section[aria-label] > h3') ?? [])].map((e) => e.textContent.trim()),
      rows: (c?.querySelectorAll('section[aria-label] li').length ?? 0),
      skeletons: c?.querySelectorAll('.animate-pulse').length, retry: [...(c?.querySelectorAll('button') ?? [])].filter((b) => /Yenidən/.test(b.textContent)).length,
      errors: [...(c?.querySelectorAll('*') ?? [])].filter((e) => e.children.length === 0 && /yüklənmədi/.test(e.textContent)).length,
      text: c?.innerText.replace(/\n+/g, ' | ').slice(0, 260),
    };
  });
}
const failInit = (path) => {
  if (location.port !== '5173') return;
  localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'all' }, version: 1 }));
  const orig = window.fetch.bind(window);
  window.__fail = true;
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (window.__fail && url.pathname === '/v1' + path && url.searchParams.get('farmId') === 'f2')
      return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'x' } }), {
        status: 500, headers: { 'Content-Type': 'application/json' },
      });
    return orig(input, init);
  };
};
const widths = process.env.W ? [Number(process.env.W)] : [1280, 390];
for (const path of (process.env.P ?? '/products,/plantings,/varieties').split(',')) {
  for (const width of widths) {
    const page = await app(browser, { width, init: failInit, initArg: path });
    await go(page, '/plantings');
    await page.waitForTimeout(Number(process.env.WAIT ?? 20000));
    console.log(`== ${width} f2 ${path} 500`, JSON.stringify(await card(page)));
    await page.evaluate(() => { window.__fail = false; });
    const retry = page.getByRole('button', { name: /Yenidən/ }).first();
    if (await retry.count()) {
      await retry.click();
      await page.waitForTimeout(3000);
      console.log(`== ${width} f2 ${path} after first retry`, JSON.stringify(await card(page)));
    }
    await page.context().close();
  }
}
await browser.close();
