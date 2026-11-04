// Round 5: why the list stays on the skeleton when one orchard's products read fails.
import { chromium, app, go } from '../gate3/lib.mjs';

const path = process.env.P ?? '/products';
const browser = await chromium.launch();
const failInit = ([path, SCOPE]) => {
  if (location.port !== '5173') return;
  localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: SCOPE }, version: 1 }));
  const orig = window.fetch.bind(window);
  window.__log = [];
  window.__fail = true;
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (window.__fail && url.pathname === '/v1' + path && url.searchParams.get('farmId') === 'f2') {
      window.__log.push('500 ' + url.pathname + url.search);
      return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'x' } }), {
        status: 500, headers: { 'Content-Type': 'application/json' },
      });
    }
    const res = await orig(input, init);
    window.__log.push(res.status + ' ' + url.pathname + url.search);
    return res;
  };
};
const page = await app(browser, { width: 1280, init: failInit, initArg: [path, process.env.SCOPE ?? 'all'] });
page.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 200)); });
await go(page, '/plantings');
await page.waitForTimeout(12000);
const log = await page.evaluate(() => window.__log);
const f = log.filter((l) => /products|parcels\?|plantings\?|varieties/.test(l));
console.log('requests', f.length, 'fails', f.filter((l) => l.startsWith('500')).length);
console.log([...new Set(f)].join('\n'));
console.log('skeletons in main', await page.locator('main .animate-pulse').count());
console.log('text', (await page.locator('main').innerText()).replace(/\n+/g, ' | ').slice(0, 600));
await browser.close();
