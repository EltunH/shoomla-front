// Round 2 F-B12-3: archive dialog edges with a held PATCH (Escape, outside click, cancel disabled while in flight),
// cancel without a request, switch orchard while in flight, restore -> list.
// Usage: node scripts/parity/s3-b12/gate2-switch-edges.mjs [width]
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
  // 1. cancel / Escape / outside click without a request
  let p = await page(0);
  await go(p, '/orchards/f1k3');
  for (const how of ['cancel', 'escape', 'outside']) {
    await p.getByRole('button', { name: 'Sil' }).click();
    await p.waitForTimeout(300);
    if (how === 'cancel') await p.getByRole('dialog').getByRole('button', { name: 'İmtina' }).click();
    if (how === 'escape') await p.keyboard.press('Escape');
    if (how === 'outside') await p.mouse.click(5, 5);
    await p.waitForTimeout(400);
    console.log(`no request, ${how}: ${await state(p)}`);
  }
  await p.context().close();

  // 2. in flight (PATCH held 2.5 s): Escape, outside click, cancel disabled, confirm busy
  p = await page(2500);
  await go(p, '/orchards/f1k3');
  await p.getByRole('button', { name: 'Sil' }).click();
  await p.waitForTimeout(300);
  const d = p.getByRole('dialog');
  await d.getByRole('button', { name: 'Arxivə göndər' }).click();
  await p.waitForTimeout(200);
  const btns = await d.locator('button').evaluateAll((els) => els.map((e) => `${e.innerText.trim() || e.getAttribute('aria-label')}:${e.disabled ? 'disabled' : 'enabled'}:${e.getAttribute('aria-busy') ?? ''}`));
  console.log(`in flight buttons: ${JSON.stringify(btns)}`);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  console.log(`in flight, Escape: dialog ${await p.getByRole('dialog').count()}`);
  await p.mouse.click(5, 5);
  await p.waitForTimeout(200);
  console.log(`in flight, outside: dialog ${await p.getByRole('dialog').count()}`);
  await d.getByRole('button', { name: 'Arxivə göndər' }).click({ force: true, timeout: 1000 }).catch(() => {});
  await p.waitForTimeout(3500);
  console.log(`after answer: ${await state(p)} | history.length ${await p.evaluate(() => history.length)}`);
  await p.context().close();

  // 4. restore from the list archive: toast, row back in the list, archive section count
  p = await page(0);
  await go(p, '/orchards/f1k3');
  await p.getByRole('button', { name: 'Sil' }).click();
  await p.waitForTimeout(300);
  await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
  await p.waitForTimeout(2000);
  const has = async () => p.locator('main a[href="/orchards/f1k3"]:visible').count();
  const arch = async () => (await p.getByText(/^Arxiv · /).first().innerText().catch(() => 'none')).replace(/\s+/g, ' ');
  console.log(`after archive: ${new URL(p.url()).pathname} | f1k3 links in list ${await has()} | archive summary ${await arch()}`);
  await p.getByText(/^Arxiv · /).first().click();
  await p.waitForTimeout(300);
  await p.getByRole('button', { name: 'Geri qaytar' }).first().click();
  await p.getByRole('dialog').getByRole('button', { name: 'Geri qaytar' }).dblclick();
  await p.waitForTimeout(2000);
  console.log(`after restore: ${await state(p)} | f1k3 links in list ${await has()} | archive summary ${await arch()}`);
  await p.context().close();
} finally {
  await browser.close();
}
