// A3-PD D2 gate round 1, app only: the calc box when the preview read fails (503 via a fetch wrapper, MSW untouched),
// in NEW mode, before and after a first good answer; then a save while short.
// Usage: node scripts/parity/a3-pd/gate-d2/app-fail.mjs
import { chromium, openHeaderCreate, openPlantings, show } from '../h.mjs';
import { calcText, card, sample, typeRange } from './g.mjs';

const browser = await chromium.launch();
const failPreview = (p, on) => p.evaluate((on) => (window.__failPreview = on), on);
try {
  const p = await openPlantings(browser, 'app');
  await p.evaluate(() => {
    const real = window.fetch;
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (window.__failPreview && url.includes('/plantings/preview'))
        return Promise.resolve(new Response(JSON.stringify({ error: { code: 'UNAVAILABLE', message: 'down' } }), { status: 503, headers: { 'content-type': 'application/json' } }));
      return real(input, init);
    };
  });
  await openHeaderCreate(p, 'app');
  // F1: the read fails from the start, NEW, 84 rows (5 880 trees, 200 in stock).
  await failPreview(p, true);
  await card(p, 'app', 'Yeni əkin').click();
  await typeRange(p, 'app', '1', '84');
  show('F1 fail from start, NEW 1-84', await sample(p, 'app', 6000, 200));
  // F2: a good answer first, then the read fails.
  await failPreview(p, false);
  await typeRange(p, 'app', '1', '83');
  await p.waitForTimeout(1500);
  show('F2a good answer 1-83', await calcText(p, 'app'));
  await failPreview(p, true);
  await typeRange(p, 'app', '1', '84');
  show('F2b then fail 1-84', await sample(p, 'app', 6000, 200));
  // F3: save while short, preview down.
  await p.getByRole('dialog').getByRole('button', { name: 'Əkməni yarat' }).click();
  await p.waitForTimeout(1500);
  show('F3 save: alerts', await p.getByRole('dialog').locator('[role="alert"]').allInnerTexts());
  show('F3 drawer still open', await p.getByRole('dialog').count());
} finally {
  await browser.close();
}
