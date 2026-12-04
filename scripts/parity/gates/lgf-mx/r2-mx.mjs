// Gate LGF + MX round 2: G-4, the task norm input on the MSW mock app (5173), Sahib on f1 «/registry/tasks», row
// «Kölgələmə toru». The PUT answer is forced or held on the running MSW worker (as r1-mx.mjs does): window.__norm =
// { mode: 'pass' | 404 | 422 | 500, wait: ms }.
// Usage: timeout 280 node scripts/parity/gates/lgf-mx/r2-mx.mjs <width>
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const APP = 'http://localhost:5173';
const show = (tag, v) => console.log(`G4 ${width} ${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await launch();
const SAVED = /^Yadda saxlanıldı/;
const REFUSED = 'Server hələ əl normasını qəbul etmir — norma yazılmadı.';
const INVALID = 'Norma 0-dan böyük rəqəm olmalıdır (məs. 400 və ya 1,5).';

try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'f1' }, version: 1 }));
  });
  const page = await context.newPage();
  const puts = [];
  const errors = [];
  page.on('request', (r) => {
    if (r.method() === 'PUT' && /\/v1\/task-types\/[^/]+\/norm$/.test(new URL(r.url()).pathname)) puts.push(r.postData());
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().split('\n')[0].slice(0, 160));
  });
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').waitFor();
  await page.evaluate(async () => {
    const entries = performance.getEntriesByType('resource').map((entry) => entry.name);
    const moduleUrl = (part) => {
      const found = entries.find((name) => name.includes(part));
      return found ? new URL(found).pathname + new URL(found).search : part;
    };
    const src = await (await fetch('/src/mocks/respond.ts')).text();
    const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
    const { http, delay, HttpResponse } = await import(mswUrl);
    const { worker } = await import(moduleUrl('/src/mocks/browser.ts'));
    window.__norm = { mode: 'pass', wait: 0 };
    worker.use(
      http.put(/\/v1\/task-types\/[^/]+\/norm$/, async () => {
        const { mode, wait } = window.__norm;
        if (wait) await delay(wait);
        if (mode === 'pass') return undefined;
        const body =
          mode === 404
            ? { error: { code: 'NOT_FOUND', message: 'forced by the gate', requestId: 'gate' } }
            : mode === 422
              ? { error: { code: 'VALIDATION', message: 'forced', requestId: 'gate', details: [{ field: 'normMilli', constraints: ['normMilli must be positive'] }] } }
              : { error: { code: 'INTERNAL', message: 'forced', requestId: 'gate' } };
        return HttpResponse.json(body, { status: mode });
      }),
    );
  });
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  const go = async (to) => {
    await page.evaluate((path) => {
      window.history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, to);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(600);
  };
  const set = (mode, wait = 0) => page.evaluate(([mode, wait]) => (window.__norm = { mode, wait }), [mode, wait]);
  const input = page.getByRole('textbox', { name: 'Norma — adambaşı/gün: Kölgələmə toru' });
  const toasts = async (re) => (await page.getByText(re).allInnerTexts()).length;
  const alert = async () => (await page.getByRole('alert').allInnerTexts()).map((x) => x.trim()).filter((x) => x === REFUSED || x === INVALID);
  const dismiss = async () => {
    // Let earlier toasts leave before the next step counts.
    await page.waitForTimeout(4500);
  };
  const step = async (name, act, ms = 1500) => {
    puts.length = 0;
    await act();
    await page.waitForTimeout(ms);
    show(name, { puts: puts.length, body: puts[0] ?? null, saved: await toasts(SAVED), errorToast: await toasts(/Xəta baş verdi/), alert: await alert(), value: await input.inputValue().catch(() => 'gone') });
  };
  await go('/registry/tasks');
  show('input', { count: await input.count(), value: await input.inputValue() });

  await step('450 then blur', async () => {
    await input.fill('450');
    await input.blur();
  });
  await dismiss();
  await step('460 then Enter', async () => {
    await input.fill('460');
    await input.press('Enter');
  });
  await dismiss();
  await set('pass', 1000);
  await step('470 then a double Enter (PUT held 1 s)', async () => {
    await input.fill('470');
    await input.press('Enter');
    await input.press('Enter');
  }, 2500);
  await set('pass', 0);
  await dismiss();
  await step('480 then Escape, then blur', async () => {
    await input.fill('480');
    await input.press('Escape');
    show('after Escape value', await input.inputValue());
    await input.blur();
  });
  await step('the same value again, then blur', async () => {
    await input.fill(await input.inputValue());
    await input.blur();
  });
  await step('the same value with a space, then Enter', async () => {
    await input.fill(` ${await input.inputValue()} `);
    await input.press('Enter');
  });
  await set(404);
  await step('forced 404', async () => {
    await input.fill('490');
    await input.blur();
  });
  await step('forced 404, blur again (refused text kept, no second PUT)', async () => {
    await input.focus();
    await input.blur();
  });
  await set(422);
  await step('forced 422 normMilli', async () => {
    await input.fill('491');
    await input.blur();
  });
  await set(500);
  await step('forced 500', async () => {
    await input.fill('492');
    await input.blur();
  });
  await dismiss();
  // Busy while the PUT runs.
  await set('pass', 1500);
  puts.length = 0;
  await input.fill('493');
  await input.blur();
  await page.waitForTimeout(300);
  show('busy while the PUT runs', { readOnly: await input.evaluate((el) => el.readOnly), ariaBusy: await input.getAttribute('aria-busy'), puts: puts.length });
  await page.waitForTimeout(2000);
  show('after the answer', { readOnly: await input.evaluate((el) => el.readOnly).catch(() => 'gone'), ariaBusy: await input.getAttribute('aria-busy').catch(() => 'gone'), saved: await toasts(SAVED), value: await input.inputValue() });
  await dismiss();
  // The PUT held and the page left before the answer: the toast once.
  await set('pass', 1500);
  puts.length = 0;
  await input.fill('494');
  await input.blur();
  await page.waitForTimeout(200);
  await go('/');
  await page.waitForTimeout(2500);
  show('left before the answer', { puts: puts.length, path: new URL(page.url()).pathname, saved: await toasts(SAVED) });
  await set('pass', 0);
  await go('/registry/tasks');
  show('back: value', await input.inputValue());
  show('doc width', await page.evaluate(() => document.documentElement.scrollWidth));
  show('console errors', errors.slice(0, 5));
  await context.close();
} catch (error) {
  show('ERROR', String(error).split('\n').slice(0, 3).join(' / ').slice(0, 400));
} finally {
  await browser.close();
}
