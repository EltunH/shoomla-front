// Gate RP round 1: the «Bütün bağlar — yalnız baxış» banner box on both sides at one width.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gate-registry-parties-rp/banner.mjs [width]
import { chromium, log, openApp, openProto, settle } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const read = (p) =>
  p.evaluate(() => {
    const el = [...document.querySelectorAll('main div, main [role="note"], main aside')].find(
      (d) => /^Bütün bağlar — yalnız baxış/.test(d.innerText.trim()) && getComputedStyle(d).borderTopWidth === '1px',
    );
    if (!el) return null;
    const text = el.querySelector('span') ?? el.querySelector('p') ?? el;
    return { box: window.__st(el), text: window.__st(text), b: window.__st(el.querySelector('b,strong')), icon: window.__st(el.querySelector('svg,i')) };
  });
try {
  const p = await openProto(browser, width);
  if (width < 820) {
    await p.locator('button:visible').first().click();
    await p.locator('.agri-nav', { hasText: 'Reyestr' }).waitFor();
  }
  await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
  const sub = p.locator('aside div', { hasText: /^Müştərilər$/ }).last();
  await sub.waitFor();
  await sub.dispatchEvent('click');
  if (width < 820) await p.mouse.click(380, 600).catch(() => {});
  await p.locator('button').filter({ hasText: /Quba Bağı/ }).first().click();
  await p.getByText('Bütün bağlar', { exact: true }).last().click();
  await p.locator('main', { hasText: 'yalnız baxış' }).first().waitFor();
  await settle(p);
  log('proto banner', await read(p));
  const a = await openApp(browser, '/registry/customers', width);
  await a.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await a.getByText('Bütün bağlar', { exact: true }).last().click();
  await a.locator('main', { hasText: 'yalnız baxış' }).first().waitFor();
  await settle(a);
  log('app banner', await read(a));
} finally {
  await browser.close();
}
