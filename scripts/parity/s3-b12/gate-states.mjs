// S3 B12a gate, app only: request states of the KPI row and the fruit group totals (B-26, B-27). fetch is wrapped
// before the app loads (MSW answers inside the service worker, so page.route never sees it):
//   groupsFail  - GET /parcels/groups answers 500: the list stays, headers carry no summary, no error UI
//   groupsSlow  - GET /parcels/groups waits 4 s: headers bare while loading, summaries after
//   rollupFail  - GET /farms/{id} answers 500: KPI ErrorState with retry; retry after the read recovers
// Read-only: no write request is sent.
// Usage: node scripts/parity/s3-b12/gate-states.mjs [width] [login]
import { chromium, APP_URL } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sahib';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

async function open(mode) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((m) => {
    window.__gate = m;
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const url = (typeof input === 'string' ? input : input.url).split('?')[0];
      const m2 = window.__gate;
      const err = (status) =>
        new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'gate' } }), {
          status,
          headers: { 'content-type': 'application/json' },
        });
      if (/\/parcels\/groups$/.test(url)) {
        if (m2 === 'groupsFail') return err(500);
        if (m2 === 'groupsSlow') await new Promise((r) => setTimeout(r, 4000));
      }
      if (/\/farms\/[^/]+$/.test(url) && m2 === 'rollupFail') return err(500);
      return real(input, init);
    };
  }, mode);
  const p = await context.newPage();
  await p.goto(`${APP_URL}/orchards`);
  await p.getByLabel('E-poçt').fill(`${login}@shoomla.az`);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  return p;
}

const state = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main') ?? document.body;
    const vis = (e) => e.offsetParent !== null;
    const heads = [...main.querySelectorAll('th, h3')].filter(vis).map((e) => e.innerText.replace(/\s+/g, ' ').trim());
    const kpi = [...main.querySelectorAll('div')].find((d) => vis(d) && getComputedStyle(d).display === 'grid' && /Ümumi sahə/.test(d.innerText));
    const alerts = [...main.querySelectorAll('[role="alert"], [role="status"]')].filter(vis).map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 120));
    const retry = [...main.querySelectorAll('button')].filter((b) => vis(b) && /Yenidən|təkrar/i.test(b.innerText)).map((b) => b.innerText.trim());
    const rows = main.querySelectorAll('tbody tr, li').length;
    return { kpi: kpi ? kpi.innerText.replace(/\s+/g, ' ').trim() : null, heads, alerts, retry, rows };
  });

try {
  for (const mode of ['groupsFail', 'groupsSlow', 'rollupFail']) {
    const p = await open(mode);
    if (mode === 'groupsSlow') {
      await p.waitForTimeout(1800);
      show(`${width} ${login} ${mode} @1.8s`, await state(p));
      await p.waitForTimeout(4000);
      show(`${width} ${login} ${mode} @5.8s`, await state(p));
    } else {
      await p.waitForLoadState('networkidle');
      await p.waitForTimeout(2500);
      show(`${width} ${login} ${mode}`, await state(p));
    }
    if (mode === 'rollupFail') {
      await p.evaluate(() => (window.__gate = ''));
      const retry = p.getByRole('button', { name: /Yenidən|təkrar/i }).first();
      if (await retry.count()) {
        await retry.click();
        await p.waitForTimeout(1500);
        show(`${width} ${login} ${mode} after retry`, await state(p));
      } else show(`${width} ${login} ${mode} after retry`, 'no retry button');
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
