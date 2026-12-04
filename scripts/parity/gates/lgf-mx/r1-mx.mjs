// Gate LGF + MX round 1: MX on the MSW mock app (5173). Each context starts from the seed; the reads are held as in the
// builder's tests (every /v1 GET but the host's own answers 800 ms later, an override on the running MSW worker).
// Checks beyond the builder's run: one request on a double click, the toast exactly once, the error path keeps the
// dialog (forced error answers), MX-2 live, the logout landing.
// Usage: timeout 280 node scripts/parity/gates/lgf-mx/r1-mx.mjs [width]
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const APP = 'http://localhost:5173';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await launch();

/** `fail`: [method, path regex source, status, code] forced on the worker. */
async function openAs(email, { selection = null, seed = null, fail = null } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  if (selection)
    await context.addInitScript((value) => {
      localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: value }, version: 1 }));
    }, selection);
  const page = await context.newPage();
  const writes = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET' && new URL(r.url()).pathname.startsWith('/v1/'))
      writes.push(`${r.method()} ${new URL(r.url()).pathname}`);
  });
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').waitFor();
  await page.evaluate(
    async ([seedName, fail]) => {
      const entries = performance.getEntriesByType('resource').map((entry) => entry.name);
      const moduleUrl = (part) => {
        const found = entries.find((name) => name.includes(part));
        return found ? new URL(found).pathname + new URL(found).search : part;
      };
      const src = await (await fetch('/src/mocks/respond.ts')).text();
      const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
      const { http, delay, HttpResponse } = await import(mswUrl);
      const { worker } = await import(moduleUrl('/src/mocks/browser.ts'));
      window.__mx = { on: false, host: /^$/ };
      worker.use(
        http.get(/\/v1\//, async ({ request }) => {
          if (window.__mx.on && !window.__mx.host.test(new URL(request.url).pathname)) await delay(800);
        }),
      );
      if (fail) {
        const [method, source, status, code] = fail;
        worker.use(
          http[method](new RegExp(source), async () => {
            await delay(300);
            return HttpResponse.json({ error: { code, message: 'forced by the gate', requestId: 'gate' } }, { status });
          }),
        );
      }
      const { db } = await import(moduleUrl('/src/mocks/db.ts'));
      if (seedName === 'archive-f1k2') db.parcels.find((parcel) => parcel.id === 'f1k2').status = 'ARCHIVED';
    },
    [seed, fail],
  );
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  return { context, page, writes };
}
const go = async (page, to) => {
  await page.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(600);
};
const hold = (page, host) =>
  page.evaluate((source) => {
    window.__mx = { on: true, host: new RegExp(source) };
  }, host);
const texts = async (page, re) => (await page.getByText(re).allInnerTexts()).map((x) => x.trim());

async function restore({ fail = null, dbl = false }) {
  const tag = `MX-1 ${width} ${fail ? 'error' : dbl ? 'double click' : 'once'}`;
  const { context, page, writes } = await openAs('sahib@shoomla.az', {
    selection: 'f1',
    seed: 'archive-f1k2',
    fail: fail ? ['patch', '/v1/parcels/f1k2$', 409, 'STALE_UPDATE'] : null,
  });
  await go(page, '/orchards');
  await page.getByText(/Arxiv/).first().click();
  await page.getByRole('button', { name: 'Geri qaytar' }).first().click();
  const dialog = page.getByRole('dialog');
  await hold(page, '/v1/parcels$');
  const confirm = dialog.getByRole('button', { name: 'Geri qaytar' });
  if (dbl) await confirm.dblclick();
  else await confirm.click();
  await page.waitForTimeout(3500);
  show(`${tag} writes`, writes);
  show(`${tag} toasts`, await texts(page, /arxivdən qaytarıldı|başqa istifadəçi/));
  show(`${tag} dialog open`, await dialog.count());
  if (fail) show(`${tag} confirm enabled`, await confirm.isEnabled());
  await context.close();
}

async function paymentError() {
  const tag = `MX-3 ${width} error`;
  const { context, page, writes } = await openAs('sahib@shoomla.az', {
    selection: 'f1',
    fail: ['post', '/v1/payments$', 500, 'INTERNAL'],
  });
  await go(page, '/finance?tab=cash');
  show(`${tag} step`, 'cash tab');
  await page.getByRole('button', { name: /^Verəcək — kənar/ }).click({ timeout: 8000 });
  show(`${tag} step`, 'payables open');
  const title = 'Ödə — Box Pak MMC';
  await page.getByRole('button', { name: title, exact: true }).click({ timeout: 8000 });
  show(`${tag} step`, 'dialog');
  const dialog = page.getByRole('dialog', { name: title });
  await dialog.getByText('MS-002').waitFor({ timeout: 8000 });
  await dialog.getByRole('button', { name: 'Seç' }).click();
  const pick = async (label, option) => {
    await dialog.getByRole('combobox', { name: label }).click();
    await page.getByRole('option', { name: option, exact: true }).click();
  };
  await pick(/Ödənişi tapşıran/, 'Elşən Quliyev');
  await pick(/Ödəyən/, 'Rauf Hüseynov');
  await hold(page, '/v1/balances(/employees|/wages/categories)?$');
  const save = dialog.getByRole('button', { name: 'Ödənişi qeyd et' });
  await save.dblclick();
  await page.waitForTimeout(2500);
  show(`${tag} writes`, writes.filter((w) => w.includes('/payments')));
  show(`${tag} toasts`, await texts(page, /ödəniş qeyd olundu|xəta|alınmadı|Xəta|yenidən/));
  show(`${tag} dialog open`, await dialog.count());
  show(`${tag} save enabled`, await save.isEnabled().catch(() => 'gone'));
  await context.close();
}

async function norm() {
  const tag = `MX-2 ${width}`;
  const { context, page, writes } = await openAs('sahib@shoomla.az', { selection: 'f1' });
  await go(page, '/registry/tasks');
  const input = page.getByRole('textbox', { name: 'Norma — adambaşı/gün: Kölgələmə toru' });
  show(`${tag} inputs`, await input.count());
  await input.fill('450');
  await hold(page, '/v1/(task-types|units)$');
  await input.blur();
  await page.waitForTimeout(3500);
  show(`${tag} writes`, writes);
  show(`${tag} toasts`, await texts(page, /^Yadda saxlanıldı/));
  show(`${tag} value`, await input.inputValue().catch(() => 'gone'));
  await context.close();
}

async function logout() {
  const tag = `MX-6 ${width} double click`;
  const { context, page, writes } = await openAs('sahib@shoomla.az');
  await go(page, '/finance?tab=cash');
  if (width < 768) await page.getByRole('button', { name: 'Menyunu aç' }).click().catch(() => undefined);
  await page.getByRole('button', { name: 'Çıxış' }).filter({ visible: true }).first().dblclick();
  await page.getByLabel('E-poçt').waitFor();
  await page.waitForTimeout(800);
  show(`${tag} writes`, writes.filter((w) => w.includes('auth')));
  show(`${tag} after`, { path: new URL(page.url()).pathname, state: await page.evaluate(() => window.history.state?.usr ?? null) });
  await page.getByLabel('E-poçt').fill('menecer@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  const url = new URL(page.url());
  show(`${tag} menecer lands on`, `${url.pathname}${url.search}`);
  await context.close();
}

try {
  for (const [name, run] of [
    ['restore dbl', () => restore({ dbl: true })],
    ['restore error', () => restore({ fail: true })],
    ['payment error', paymentError],
    ['norm', norm],
    ['logout', logout],
  ]) {
    try {
      await run();
    } catch (error) {
      show(`${name} ${width} ERROR`, String(error).split('\n')[0].slice(0, 200));
    }
  }
} finally {
  await browser.close();
}
