// Gate FW-01a (round 1), app: are the orchards' catalogues read one after another under «Bütün bağlar»?
// Quba's task types answer after 3 s; prints when each catalogue request of each orchard started.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw01a/waterfall.mjs
import { chromium, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';

const browser = await chromium.launch();
try {
  const p = await openApp(browser, 1280, 'sahib@shoomla.az', '/dashboard');
  await p.evaluate(async () => {
    const src = await (await fetch('/src/mocks/handlers/fieldWork.ts')).text();
    const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
    const { http, delay } = await import(mswUrl);
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
    const { worker } = await import(new URL(url).pathname + new URL(url).search);
    worker.use(
      http.get('*/task-types', async ({ request }) => {
        if (new URL(request.url).searchParams.get('farmId') === 'f1') await delay(3000);
        return undefined;
      }),
    );
  });
  await p.locator('button[aria-label^="Bağ seçimi:"]').click();
  await p.getByRole('menuitemradio', { name: /^Bütün bağlar/ }).click();
  await p.waitForTimeout(500);
  const t0 = Date.now();
  const seen = [];
  p.on('request', (r) => {
    const u = new URL(r.url());
    if (/(task-types|worker-categories|employees|parcels|plantings|work-entries)/.test(u.pathname)) seen.push(`${Date.now() - t0} ${u.pathname} ${u.searchParams.get('farmId')}`);
  });
  await p.getByRole('link', { name: 'Sahə işləri' }).first().click();
  await p.waitForTimeout(6000);
  show('W1 catalogue request start (ms after nav)', seen);
} finally {
  await browser.close();
}
