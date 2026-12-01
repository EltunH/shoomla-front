// Gate BG3 round 1, checker B: the BW8e rows the builder left «not live» (E3-15, E3-16, E3-5) and the failure states of
// the pending reads (E1-14, E1-15, E2-12), with failures injected through the page's own MSW worker (`worker.use`) on
// the app (http://localhost:5173). Sahib on Şamaxı (f2k4, a kvartal with no records) and Quba
// (f1k1, f1k2). Prints the dialogs, alerts, toasts, the requests and every console error.
// Usage: node scripts/parity/gates/bg3/B/B-fail.mjs [width] > scripts/parity/gates/bg3/B/out/B-fail-<width>.txt
import { openApp } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1500);
};
const pickFarm = async (p, name) => {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 1500);
};
// page.route never sees these requests: the MSW service worker answers them inside the page. So a failure is put in
// front of the mock with `worker.use` of the module instance the app loaded (its URL from the resource entries).
const inject = (p, method, path, status, body) =>
  p.evaluate(
    async ({ method, path, status, body }) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const { worker } = await import(names.find((n) => n.includes('/src/mocks/browser.ts')));
      const { http, HttpResponse } = await import(names.find((n) => n.includes('/node_modules/.vite/deps/msw.js')));
      worker.use(http[method](path, () => HttpResponse.json(body, { status })));
      return true;
    },
    { method, path, status, body },
  );
const reset = (p) =>
  p.evaluate(async () => {
    const names = performance.getEntriesByType('resource').map((e) => e.name);
    const { worker } = await import(names.find((n) => n.includes('/src/mocks/browser.ts')));
    worker.resetHandlers();
  });
const notFound = { error: { code: 'NOT_FOUND', message: 'Not found' } };
const dialogText = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].map((d) => d.innerText.replace(/\s+/g, ' ').slice(0, 400)));
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
const alerts = (p) => p.evaluate(() => [...document.querySelectorAll('main [role=alert], [role=dialog] [role=alert]')].filter((a) => a.offsetParent).map((a) => a.innerText.replace(/\s+/g, ' ').trim()));

const browser = await launch();
try {
  const p = await openApp(browser, '/orchards', width);
  const reqs = [];
  const errors = [];
  p.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/v1/') && (r.method() !== 'GET' || /links|row-list|timeline|preview|tenure/.test(u.pathname)))
      reqs.push(`${r.method()} ${u.pathname}?${[...u.searchParams.keys()].join(',')}`);
  });
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 160)));
  await wait(p, 1200);

  await step('E3-15 links 404 → archive form only', async () => {
    await pickFarm(p, 'Şamaxı Bağı');
    show('E3-15 injected', await inject(p, 'get', '*/v1/parcels/:id/links', 404, notFound));
    await go(p, '/orchards/f2k4');
    await p.getByRole('button', { name: 'Sil' }).first().click();
    await wait(p, 1200);
    show('E3-15 dialog', await dialogText(p));
    show('E3-15 dialog buttons', await p.getByRole('dialog').last().getByRole('button').allInnerTexts());
    await p.keyboard.press('Escape');
    await wait(p, 600);
    show('E3-15 after Escape dialogs', await p.getByRole('dialog').count());
    await reset(p);
  });

  await step('E3-16 DELETE 422 3.3.5-fuel', async () => {
    await inject(p, 'delete', '*/v1/parcels/:id', 422, { error: { code: 'VALIDATION', rule: '3.3.5-fuel', message: 'fuel', details: { workEntryIds: ['w1'], fuelDocNos: ['YD-0007'] } } });
    await p.getByRole('button', { name: 'Sil' }).first().click();
    await wait(p, 1200);
    show('E3-16 dialog', await dialogText(p));
    await p.getByRole('dialog').last().getByRole('button', { name: 'Sil', exact: true }).click();
    await wait(p, 1500);
    show('E3-16 toasts', await toasts(p));
    show('E3-16 still on', new URL(p.url()).pathname);
    show('E3-16 dialogs open', await p.getByRole('dialog').count());
    await reset(p);
    await p.keyboard.press('Escape');
    await wait(p, 600);
  });

  await step('E1-14 / E1-15 row-list and timeline 404', async () => {
    await pickFarm(p, 'Quba Bağı');
    await inject(p, 'get', '*/v1/parcels/:id/row-list', 404, notFound);
    await inject(p, 'get', '*/v1/parcels/:id/timeline', 404, notFound);
    await go(p, '/orchards/f1k1');
    await wait(p, 1500);
    show('E1-14/15 alerts', await alerts(p));
    show('E1-14/15 retry buttons', await p.getByRole('button', { name: /Yenidən cəhd et/ }).count());
    show('E1-14/15 detail still has', (await p.locator('main').innerText()).split('\n').filter((x) => /Mülkiyyət|kvartal|Cərgə arası/.test(x)).slice(0, 4));
    await reset(p);
  });

  await step('E2-12 tenure PATCH 422 3.10.5-fk on ownerPartyId', async () => {
    await inject(p, 'patch', '*/v1/parcels/:id/tenure', 422, { error: { code: 'VALIDATION', rule: '3.10.5-fk', message: 'fk', details: { field: 'ownerPartyId' } } });
    await go(p, '/orchards/f1k2');
    await p.getByRole('button', { name: 'Redaktə' }).first().click();
    await wait(p, 1200);
    const d = p.getByRole('dialog').last();
    await d.getByLabel('Haqq', { exact: false }).first().fill('131');
    for (let i = 0; i < 4; i += 1) {
      const save = d.getByRole('button', { name: /Yadda saxla|Saxla/ });
      if (await save.count()) {
        await save.first().click();
        break;
      }
      await d.getByRole('button', { name: 'Növbəti' }).click();
      await wait(p, 700);
    }
    await wait(p, 1800);
    show('E2-12 dialogs open', await p.getByRole('dialog').count());
    show('E2-12 alerts', await alerts(p));
    show('E2-12 toasts', await toasts(p));
    await reset(p);
    await p.keyboard.press('Escape');
    await wait(p, 600);
  });

  await step('E3-5 preview 404 in the create', async () => {
    await inject(p, 'post', '*/v1/parcels/preview', 404, notFound);
    await go(p, '/orchards');
    await p.getByRole('button', { name: /Kvartal əlavə et/ }).first().click();
    await wait(p, 1000);
    const d = p.getByRole('dialog').last();
    await d.getByLabel('Meyvə', { exact: false }).first().click();
    await wait(p, 300);
    await d.getByRole('option', { name: 'Alma' }).first().click();
    await d.getByRole('button', { name: 'Növbəti' }).click();
    await wait(p, 900);
    await d.getByLabel('Cərgə sayı', { exact: false }).first().fill('10');
    await d.getByLabel('Uzunluq', { exact: false }).first().fill('100');
    await wait(p, 900);
    show('E3-5 summary', (await d.innerText()).split('\n').filter((x) => /ağac|ha\b|—/.test(x)).slice(0, 8));
    await d.getByRole('button', { name: 'Növbəti' }).click();
    await wait(p, 900);
    await d.getByRole('button', { name: 'Növbəti' }).click();
    await wait(p, 900);
    await d.getByRole('button', { name: /yarat/i }).click();
    await wait(p, 2000);
    show('E3-5 after create url', new URL(p.url()).pathname);
    show('E3-5 toasts', await toasts(p));
    await reset(p);
  });
  show('requests', reqs);
  show('console errors', errors);
} finally {
  await browser.close();
}
