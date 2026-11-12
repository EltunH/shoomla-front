// Gate F-B12-3 B-10: archive from the detail (mock state only). History entries before / after, toast, URL, then
// browser Back twice. Double-click mode clicks «Arxivə göndər» twice fast and counts write requests.
// Usage: node g-archive.mjs [width] [dbl]
import { chromium, APP_URL } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const dbl = process.argv[3] === 'dbl';
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    window.__writes = [];
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const method = (init && init.method) || (typeof input !== 'string' && input.method) || 'GET';
      const url = typeof input === 'string' ? input : input.url;
      if (method !== 'GET') window.__writes.push(`${method} ${url.replace(/^https?:\/\/[^/]+/, '')}`);
      return real(input, init);
    };
  });
  const p = await context.newPage();
  await p.goto(APP_URL + '/login');
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.evaluate(() => { history.pushState({}, '', '/orchards'); dispatchEvent(new PopStateEvent('popstate')); });
  await p.waitForTimeout(1500);
  const flat = async () => (await p.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 150);
  const where = async (tag) => console.log(`${tag}: ${new URL(p.url()).pathname} len ${await p.evaluate(() => history.length)} | ${await flat()}`);
  await where('list');
  await p.locator('main a[href="/orchards/f1k2"]:visible').first().click();
  await p.waitForTimeout(1500);
  await where('detail f1k2');
  await p.getByRole('button', { name: 'Sil' }).click();
  await p.waitForTimeout(500);
  const dialog = p.getByRole('dialog');
  console.log(`dialog: ${(await dialog.innerText()).replace(/\s+/g, ' ').slice(0, 300)}`);
  const go = dialog.getByRole('button', { name: 'Arxivə göndər' });
  if (dbl) await go.dblclick(); else await go.click();
  await p.waitForTimeout(300);
  const toast = []; for (const ms of [50,150,300,600,1000,2000]) { await p.waitForTimeout(ms === 50 ? 50 : 150); const b = await p.evaluate(() => document.body.innerText); const m = b.match(/.{0,40}arxiv.{0,40}/gi); toast.push(ms + ':' + (m ? m.join(' / ') : 'none')); }
  console.log(`toast: ${toast.map((t) => t.replace(/\s+/g, ' ')).join(' | ')}`);
  await p.waitForTimeout(1500);
  await where('after archive');
  console.log(`writes: ${(await p.evaluate(() => window.__writes)).join(' ; ')}`);
  await p.goBack();
  await p.waitForTimeout(1500);
  await where('back 1');
  await p.goBack();
  await p.waitForTimeout(1500);
  await where('back 2');
  await p.goForward();
  await p.waitForTimeout(1500);
  await where('forward 1');
} finally {
  await browser.close();
}
