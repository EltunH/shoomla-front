// Closeout S3 B13b, gate G-8: the words read of an orchard fails (503) on the first kvartal, then answers after <ms>
// on the next kvartal of the same orchard. Logs every distinct detail title over time for both visits: the second
// one must never show the base word. App only.
// Usage: node scripts/parity/s3-b13/closeout-b13b-g8.mjs [scope all|orchard name] [width] [ms]
//   defaults: all, 1280, 2000; sahib@, Şamaxı Bağı f2k1 then f2k2
import { chromium, openApp } from '../proto.mjs';

const scope = process.argv[2] ?? 'all';
const width = Number(process.argv[3] ?? 1280);
const ms = Number(process.argv[4] ?? 2000);
const browser = await chromium.launch();
const go = (p, path) => p.evaluate((u) => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate')); }, path);
const pick = async (p, name) => {
  const item = p.locator('[role=menuitemradio]').filter({ hasText: name }).first();
  for (let i = 0; i < 4 && !(await item.isVisible()); i += 1) {
    await p.locator('header button[aria-label*=":"]').first().click();
    await p.waitForTimeout(600);
  }
  await item.click();
  await p.waitForTimeout(1500);
};
const watch = async (p, total) => {
  const seen = [];
  const start = Date.now();
  while (Date.now() - start < total) {
    const k = await p.evaluate(() => {
      const h = [...document.querySelectorAll('main h2')].map((e) => e.innerText.trim()).filter((t) => / · /.test(t))[0] ?? '';
      return `title=${h} pulse=${document.querySelectorAll('main .animate-pulse').length}`;
    });
    if (seen.at(-1)?.k !== k) seen.push({ ms: Date.now() - start, k });
    await p.waitForTimeout(40);
  }
  return seen;
};

try {
  const p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
  await p.waitForTimeout(1200);
  await pick(p, scope === 'all' ? 'Bütün bağlar' : scope);
  // The MSW worker answers inside the page, so the read is failed / slowed in a fetch wrapper that is installed
  // before the page scripts of the reload (the cached words of f2 go with the reload, so visit 1 really reads).
  await p.addInitScript(() => {
    const real = window.fetch;
    window.__mode = 'fail';
    window.__ms = 0;
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (/farm-settings\?.*farmId=f2/.test(url)) {
        if (window.__mode === 'fail') return new Response(JSON.stringify({ error: { code: 'UNAVAILABLE', message: 'down' } }), { status: 503, headers: { 'content-type': 'application/json' } });
        await new Promise((r) => setTimeout(r, window.__ms));
      }
      return real(input, init);
    };
  });
  await p.evaluate(() => { history.pushState({}, '', '/orchards/f2k1'); });
  await p.reload();
  console.log('visit 1 f2k1, words failing', JSON.stringify(await watch(p, 9000)));
  await p.evaluate((ms) => { window.__mode = 'slow'; window.__ms = ms; }, ms);
  await go(p, '/orchards/f2k2');
  console.log(`visit 2 f2k2, words answer after ${ms} ms`, JSON.stringify(await watch(p, ms + 3000)));
} finally {
  await browser.close();
}
