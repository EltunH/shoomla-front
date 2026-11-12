// Gate F-B12-1 round 1, app only: the empty-orchard branch under other roles, terms and request states. fetch is wrapped
// before the app loads (MSW answers inside the service worker, so page.route never sees it):
//   empty     - GET /v1/parcels answers an empty page (the orchard has no parcel)
//   listFail  - GET /v1/parcels answers 500
//   listSlow  - GET /v1/parcels waits 4 s (state read at 1.5 s)
//   real      - no change (a filled orchard: is the orchard section row still there?)
// For each: the empty card (title, text, buttons), the KPI row text, the ledger tables (header cells, row count, orchard
// section row), the card list on phone, alerts / retry, skeleton, block order. Read-only: no write request is sent.
// Usage: node scripts/parity/s3-b12/gate-empty-states.mjs mode width login [farm name]
import { chromium, APP_URL } from '../proto.mjs';

const [mode = 'empty', w = '1280', login = 'yeni', farm] = process.argv.slice(2);
const width = Number(w);
const browser = await chromium.launch();

try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((m) => {
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const url = (typeof input === 'string' ? input : input.url).split('?')[0];
      const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method)).toUpperCase();
      if (method === 'GET' && /\/v1\/parcels$/.test(url)) {
        if (m === 'empty')
          return new Response(JSON.stringify({ data: [], meta: { page: 1, limit: 25, total: 0, totalCapped: false } }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        if (m === 'listFail')
          return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'gate' } }), {
            status: 500,
            headers: { 'content-type': 'application/json' },
          });
        if (m === 'listSlow') await new Promise((r) => setTimeout(r, 4000));
      }
      return real(input, init);
    };
  }, mode);
  const p = await context.newPage();
  await p.goto(`${APP_URL}/orchards`);
  await p.getByLabel('E-poçt').fill(`${login}@shoomla.az`);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(mode === 'listSlow' ? 1500 : 2500);
  if (farm) {
    await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|Test Bağı|Sezon Bağı|Böyük Bağ/ }).first().click();
    await p.waitForTimeout(300);
    await p.getByRole('menuitemradio', { name: farm }).or(p.getByRole('option', { name: farm })).or(p.getByText(farm, { exact: true })).last().click();
    await p.waitForTimeout(mode === 'listSlow' ? 1500 : 2500);
  }
  const out = await p.evaluate(() => {
    const main = document.querySelector('main');
    const vis = (e) => e.offsetParent !== null;
    const txt = (e) => e.innerText.replace(/\s+/g, ' ').trim();
    const title = [...main.querySelectorAll('p')].find((e) => vis(e) && /^Bu bağda hələ /.test(e.textContent.trim()));
    const card = title?.parentElement;
    const kpi = [...main.querySelectorAll('div')].find((d) => vis(d) && getComputedStyle(d).display === 'grid' && /Ümumi sahə/.test(d.innerText));
    const tables = [...main.querySelectorAll('table')].filter(vis).map((t) => ({
      heads: [...t.querySelectorAll('thead th')].map(txt),
      rows: t.querySelectorAll('tr').length,
      section: [...t.querySelectorAll('th[scope="rowgroup"]')].map(txt),
      tbodies: t.querySelectorAll('tbody').length,
    }));
    const order = [card, kpi, main.querySelector('table'), [...main.querySelectorAll('*')].find((e) => e.children.length === 0 && e.textContent.trim() === 'Göllər & Suvarma')]
      .map((e) => (e && vis(e) ? Math.round(e.getBoundingClientRect().y) : null));
    return {
      header: [...main.querySelectorAll('button')].filter(vis).slice(0, 6).map(txt),
      card: card ? { title: txt(title), text: [...card.querySelectorAll('p')].map(txt).slice(1), buttons: [...card.querySelectorAll('button')].map(txt) } : null,
      kpi: kpi ? txt(kpi) : null,
      tables,
      phoneCards: [...main.querySelectorAll('a[href*="/orchards/"], li')].filter(vis).length,
      alerts: [...main.querySelectorAll('[role="alert"]')].filter(vis).map(txt),
      retry: [...main.querySelectorAll('button')].filter((b) => vis(b) && /Yenidən/.test(b.innerText)).map(txt),
      busy: main.querySelectorAll('[aria-busy="true"], .animate-pulse').length,
      orderY: { card: order[0], kpi: order[1], table: order[2], lakes: order[3] },
    };
  });
  console.log(`${mode} ${width} ${login} ${farm ?? ''}: ${JSON.stringify(out)}`);
} finally {
  await browser.close();
}
