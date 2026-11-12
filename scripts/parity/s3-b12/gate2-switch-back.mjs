// Round 2 F-B12-3 G-5: archive from the detail with a held PATCH, browser Back to an earlier page while in flight;
// prints the URL, toasts and history after the answer, then Forward.
// Usage: node scripts/parity/s3-b12/gate2-switch-back.mjs [width]
import { chromium, APP_URL } from '../proto.mjs';
const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
async function page(holdMs) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((holdMs) => {
    window.__writes = [];
    window.__hold = holdMs;
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const method = (init && init.method) || (typeof input !== 'string' && input.method) || 'GET';
      const url = typeof input === 'string' ? input : input.url;
      if (method !== 'GET') {
        window.__writes.push(`${method} ${url.replace(/^https?:\/\/[^/]+/, '')}`);
        if (window.__hold && method === 'PATCH') await new Promise((r) => setTimeout(r, window.__hold));
      }
      return real(input, init);
    };
  }, holdMs);
  const p = await context.newPage();
  await p.goto(APP_URL + '/login');
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.evaluate(() => {
    window.__seen = [];
    new MutationObserver(() => {
      document.querySelectorAll('[data-toast]').forEach((e) => { const t = e.innerText.replace(/\s+/g, ' '); if (!window.__seen.includes(t)) window.__seen.push(t); });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  return p;
}
const go = async (p, path) => { await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path); await p.waitForTimeout(1500); };
const state = async (p) => `url ${new URL(p.url()).pathname} | dialog ${await p.getByRole('dialog').count()} | writes ${JSON.stringify(await p.evaluate(() => window.__writes))} | toasts ${JSON.stringify(await p.evaluate(() => window.__seen))} | breadcrumb ${await p.getByRole('navigation', { name: /./ }).filter({ hasText: '›' }).count()} | Sil ${await p.getByRole('button', { name: 'Sil' }).count()}`;
try {
  for (const start of ['/orchards', '/finance']) {
    const p = await page(2500);
    await go(p, start);
    await go(p, '/orchards/f1k3');
    const len0 = await p.evaluate(() => history.length);
    await p.getByRole('button', { name: 'Sil' }).click();
    await p.waitForTimeout(300);
    await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
    await p.waitForTimeout(300);
    await p.goBack();
    await p.waitForTimeout(400);
    console.log(`from ${start}: Back in flight -> ${new URL(p.url()).pathname} dialog ${await p.getByRole('dialog').count()}`);
    await p.waitForTimeout(3500);
    console.log(`  after answer: ${await state(p)} | history ${len0} -> ${await p.evaluate(() => history.length)}`);
    await p.goForward(); await p.waitForTimeout(1200);
    console.log(`  Forward: ${new URL(p.url()).pathname}`);
    await p.context().close();
  }
} finally {
  await browser.close();
}
