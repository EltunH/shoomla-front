// Gate term-f2: the plantings panel head at 390 (F2a I-7 back button «‹ {{Term}} siyahısı» beside the title) and the
// F2d full-size button, with free-text level-2 terms of growing length on Quba (fetch wrapper, nothing saved).
// Usage: node scripts/parity/gate-term-f2/panel-back.mjs <width>
import { APP_URL, chromium } from '../proto.mjs';

const width = Number(process.argv[2] ?? 390);
const browser = await chromium.launch();
const say = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);

for (const l2 of [null, 'Sahə Lotu', 'Sahə zolağı', 'Meyvə sahəsi', 'Cənub yamacı sahəsi', 'Cənub yamacındakı meyvə sahəsi']) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((l2) => {
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'f1' }, version: 1 }));
    if (!l2) return;
    const real = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = String(input instanceof Request ? input.url : input);
      const response = await real(input, init);
      if (!url.includes('/farm-settings') || !url.includes('farmId=f1') || !response.ok) return response;
      const body = await response.clone().json();
      return new Response(JSON.stringify({ ...body, data: { ...body.data, terminologyL2: l2 } }), {
        status: response.status,
        headers: { 'content-type': 'application/json' },
      });
    };
  }, l2);
  const page = await context.newPage();
  await page.goto(`${APP_URL}/plantings?parcel=f1k1`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  const back = page.getByRole('button', { name: /^‹ / });
  await back.waitFor();
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished))).catch(() => {});
  const m = await back.evaluate((b) => {
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.left)}..${Math.round(r.right)} ${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    const head = b.parentElement;
    const h2 = head.querySelector('h2');
    const lines = (e) => {
      const range = document.createRange();
      range.selectNodeContents(e);
      return new Set([...range.getClientRects()].filter((x) => x.width).map((x) => Math.round(x.top))).size;
    };
    const wide = [...document.querySelectorAll('main *')]
      .filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1)
      .slice(0, 4)
      .map((e) => `${e.tagName.toLowerCase()} «${e.textContent.trim().slice(0, 50)}» ${box(e)}`);
    return {
      back: `${b.textContent.trim()} | ${box(b)} | ${getComputedStyle(b).whiteSpace}`,
      title: `${h2?.textContent.trim()} | ${h2 ? box(h2) : '-'} | lines ${h2 ? lines(h2) : '-'}`,
      scrollWidth: document.documentElement.scrollWidth,
      pastViewport: wide,
    };
  });
  say(l2 ?? 'base', m);
  await context.close();
}
await browser.close();
