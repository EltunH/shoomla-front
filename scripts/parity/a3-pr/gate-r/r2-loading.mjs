// Gate A3-PR R round 2 (app): the replant-check while it loads (held 3 s through a page fetch override) and a 409 on
// the mark. Usage: node scripts/parity/a3-pr/gate-r/r2-loading.mjs [width]
import { chromium } from '@playwright/test';
import { measure, openSide, show, toasts } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  {
    const { p, entry } = await openSide(browser, 'app', width, 'open');
    await p.evaluate(() => {
      const real = window.fetch;
      window.fetch = (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        if (/replant-check/.test(url)) return new Promise((r) => setTimeout(r, 3000)).then(() => real(input, init));
        return real(input, init);
      };
    });
    await entry().click();
    await p.waitForTimeout(600);
    const d = await measure(p);
    show('L loading', {
      card: d.card.split(' pad')[0],
      text: (await p.locator('[role="dialog"]').innerText()).replace(/\s*\n\s*/g, ' | '),
      skeleton: await p.locator('[role="dialog"] [class*="animate-pulse"], [role="dialog"] [aria-busy="true"]').count(),
      buttons: d.buttons.map((b) => b.replace(/ \d+,\d+ .* bg /, ' bg ').replace(/ fg .* cursor/, ' cursor')),
    });
    await p.locator('button', { hasText: /^Əkildi qeyd et$/ }).last().click({ force: true });
    await p.waitForTimeout(200);
    show('L click grey save while loading: toasts / open', [await toasts(p), Boolean(await measure(p))]);
    await p.waitForTimeout(3500);
    const e = await measure(p);
    show('L loaded', { hint: e.hint?.split(' | ')[0], inputs: e.inputs.map((i) => i.split(' ')[0]), card: e.card.split(' pad')[0] });
    await p.context().close();
  }
  {
    const { p, entry } = await openSide(browser, 'app', width, 'blocked');
    await p.evaluate(() => {
      const real = window.fetch;
      window.fetch = (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        if (/\/fill(\?|$)/.test(url))
          return Promise.resolve(new Response(JSON.stringify({ error: { code: 'STALE_UPDATE', message: 'x', requestId: 'g' } }), { status: 409, headers: { 'content-type': 'application/json' } }));
        return real(input, init);
      };
    });
    await entry().click();
    await p.waitForTimeout(900);
    await p.locator('button', { hasText: /^Yeri doldurulub — işarələ$/ }).last().click();
    await p.waitForTimeout(900);
    show('M mark 409: toasts / open', [await toasts(p), Boolean(await measure(p))]);
    await p.context().close();
  }
} finally {
  await browser.close();
}
