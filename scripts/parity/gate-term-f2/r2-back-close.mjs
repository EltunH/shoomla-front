// Gate term-f2 round 2, G-5: at 390 the back button closes the panel (long free-text term on Quba, nothing saved).
// Usage: node scripts/parity/gate-term-f2/r2-back-close.mjs
import { APP_URL, chromium } from '../proto.mjs';

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 900 } });
await context.addInitScript(() => {
  localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'f1' }, version: 1 }));
  const real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = String(input instanceof Request ? input.url : input);
    const response = await real(input, init);
    if (!url.includes('/farm-settings') || !url.includes('farmId=f1') || !response.ok) return response;
    const body = await response.clone().json();
    return new Response(JSON.stringify({ ...body, data: { ...body.data, terminologyL2: 'Cənub yamacındakı meyvə sahəsi', terminologyL3: 'Zolaq' } }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
});
const page = await context.newPage();
await page.goto(`${APP_URL}/plantings?parcel=f1k1`);
await page.locator('input[type="email"], input[autocomplete="username"]').first().fill('sahib@shoomla.az');
await page.locator('input[type="password"]').fill('demo1234');
await page.locator('button[type="submit"]').click();
await page.locator('main h1').first().waitFor();
await page.waitForLoadState('networkidle');
const state = () => page.evaluate(() => ({
  url: location.pathname + location.search,
  h2: [...document.querySelectorAll('main h2')].filter((h) => h.offsetParent).map((h) => h.textContent.trim()),
  back: [...document.querySelectorAll('main button')].filter((b) => b.textContent.trim().startsWith('‹') && b.offsetParent).length,
}));
await page.getByRole('button', { name: /^‹ .*siyahısı$/ }).waitFor();
console.log('before', JSON.stringify(await state()));
await page.getByRole('button', { name: /^‹ .*siyahısı$/ }).click();
await page.waitForTimeout(800);
console.log('after', JSON.stringify(await state()));
await browser.close();
