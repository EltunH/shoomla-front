// Gate F-B12-3 control: the same toast observer on a failing archive (PATCH answers 500, the dialog stays), then a
// successful one; prints every [data-toast] text seen and the final URL / history.length.
// Usage: node scripts/parity/s3-b12/gate-switch-toast2.mjs [width]
import { chromium, APP_URL } from '../proto.mjs';
const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    window.__fail = true;
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const method = (init && init.method) || 'GET';
      const url = typeof input === 'string' ? input : input.url;
      if (method === 'PATCH' && /\/parcels\/f1k3/.test(url) && window.__fail)
        return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'gate' } }), { status: 500, headers: { 'content-type': 'application/json' } });
      return real(input, init);
    };
  });
  const p = await context.newPage();
  await p.goto(APP_URL + '/login');
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.evaluate(() => { history.pushState({}, '', '/orchards/f1k3'); dispatchEvent(new PopStateEvent('popstate')); });
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    window.__seen = [];
    new MutationObserver(() => {
      document.querySelectorAll('[data-toast]').forEach((e) => { const t = e.innerText.replace(/\s+/g, ' '); if (!window.__seen.includes(t)) window.__seen.push(t); });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  const len0 = await p.evaluate(() => history.length);
  await p.getByRole('button', { name: 'Sil' }).click();
  await p.waitForTimeout(400);
  await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
  await p.waitForTimeout(2000);
  console.log(`failing PATCH: seen ${JSON.stringify(await p.evaluate(() => window.__seen))} | dialog open ${await p.getByRole('dialog').count()} | ${new URL(p.url()).pathname}`);
  await p.evaluate(() => { window.__fail = false; window.__seen = []; });
  await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
  await p.waitForTimeout(3000);
  console.log(`ok PATCH: seen ${JSON.stringify(await p.evaluate(() => window.__seen))} | dialog open ${await p.getByRole('dialog').count()} | ${new URL(p.url()).pathname} | history.length ${len0} -> ${await p.evaluate(() => history.length)}`);
} finally {
  await browser.close();
}
