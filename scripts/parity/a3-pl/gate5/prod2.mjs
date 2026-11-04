// Round 5: request loop check without waiting for networkidle; samples the list card state over time.
import { chromium, APP_URL } from '../gate3/lib.mjs';
const path = process.env.P;
const scope = process.env.SCOPE ?? 'all';
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: Number(process.env.W ?? 1280), height: 900 } });
await context.addInitScript(([path, SCOPE]) => {
  if (location.port !== '5173') return;
  localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: SCOPE }, version: 1 }));
  const orig = window.fetch.bind(window);
  window.__n = 0;
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (url.pathname === '/v1' + path && url.searchParams.get('farmId') === 'f2') {
      window.__n += 1;
      return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'x' } }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
    return orig(input, init);
  };
}, [path, scope]);
const page = await context.newPage();
await page.goto(APP_URL + '/plantings');
await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
await page.getByLabel('Parol').fill('demo1234');
await page.getByRole('button', { name: 'Daxil ol' }).click();
await page.waitForTimeout(3000);
const card = () => page.evaluate(() => {
  const h2 = [...document.querySelectorAll('h2')].find((e) => e.textContent.includes('Kvartallar'));
  const c = h2 ? h2.closest('div').parentElement : null;
  return [window.__n, c?.querySelectorAll('.animate-pulse').length, c?.querySelectorAll('section[aria-label] > h3').length, /yüklənmədi/.test(c?.innerText ?? '') ? 'error' : '-'].join(' ');
});
const samples = [];
for (let i = 0; i < 10; i++) { samples.push(await card()); await page.waitForTimeout(500); }
console.log(scope, path, 'samples [failed requests, skeletons, group heads, error]:', samples.join(' | '));
await browser.close();
