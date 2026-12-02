// Gate BG6 checker A: app «TARİXİ DÜZƏLT» write path (FC1 D-11 .. D-13, D-17; B-12 .. B-14) as Sahib at 1280: failed
// PATCH (500 / 423 / 422 / network, delayed so the busy button shows), double click = one PATCH, toast, modal stays,
// readers (Məsrəf row and order, Kassa journal, party detail, Gəlir, Sərmayə, Maya explain «Tarix»).
// Usage: node scripts/parity/gates/bg6/A/fc1-app-flow.mjs [width] > <scratch>/A-fc1-app-flow-1280.txt
import { dialog, flush, go, open, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { dateBoxStyles } from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const toastTexts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
const search = async (p, text) => {
  await p.locator('main input[placeholder^="axtar"]').first().fill(text, { timeout: 8000 });
  await wait(p, 900);
};
const openRecord = async (p, docNo) => {
  await search(p, docNo);
  await p.getByRole('button', { name: `${docNo} — ətraflı bax` }).first().click();
  await wait(p, 900);
};
const setDate = (p, value) => dialog(p).locator('input[type=date]').fill(value);
const saveBtn = (p) => dialog(p).getByRole('button', { name: 'Tarixi saxla' });
const closeDialog = async (p) => {
  await dialog(p).getByRole('button', { name: 'Bağla' }).last().click();
  await wait(p, 500);
};
const rows = (p, re) =>
  p.locator('main tbody tr').evaluateAll(
    (r, src) => r.map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter((t) => new RegExp(src).test(t)).map((t) => t.slice(0, 150)),
    re,
  );
const topRows = (p) =>
  p.locator('main tbody tr').evaluateAll((r) =>
    r.slice(0, 8).map((x) => (x.innerText.match(/(MS|GS|SR)-\d+/)?.[0] ?? '?') + ' ' + (x.innerText.match(/\d{2}\.\d{2}\.\d{4}/)?.[0] ?? '?')),
  );

const browser = await launch();
try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=opex', width });
  await wait(p, 900);
  const patches = [];
  p.on('request', (r) => r.method() === 'PATCH' && r.url().includes('/business-date') && patches.push(r.postData()));

  await step('order before', async () => show('Məsrəf top rows before', await topRows(p)));

  // Failures: the route answers after 1.5 s so the in-flight button can be read.
  let mode = null;
  let hits = 0;
  await p.route('**/v1/finance/events/*/business-date', async (route) => {
    hits += 1;
    await new Promise((r) => setTimeout(r, 1500));
    if (mode === 'abort') return route.abort('failed');
    const body =
      mode === 500
        ? { error: { code: 'INTERNAL', message: 'stub' } }
        : mode === 423
          ? { error: { code: 'LOCKED', message: 'Period is locked', rule: 'R-52', details: { farmId: 'x', lockDate: '2026-09-30', field: 'businessDate', date: '2026-09-20' } } }
          : { error: { code: 'VALIDATION', message: 'after payment', rule: 'date-after-payment', details: { field: 'businessDate', paymentDate: '2026-09-18' } } };
    return route.fulfill({ status: mode, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await step('open MS-002', async () => openRecord(p, 'MS-002'));
  for (const m of [500, 423, 422, 'abort']) {
    await step(`B-14 ${m}`, async () => {
      mode = m;
      await setDate(p, '2026-09-20');
      await wait(p, 200);
      await saveBtn(p).click();
      await wait(p, 400);
      show(`B-14 ${m} in flight`, (await dateBoxStyles(p)).button);
      await wait(p, 2200);
      show(`B-14 ${m} toasts`, await toastTexts(p));
      const b = await dateBoxStyles(p);
      show(`B-14 ${m} after`, { input: b.input?.match(/value=\S+/)?.[0], button: b.button, red: b.red });
      show(`B-14 ${m} dialog open`, await p.locator('[role=dialog]').count());
      await p.evaluate(() => document.querySelectorAll('[data-toast] button').forEach((b) => b.click()));
      await wait(p, 600);
    });
  }
  show('route hits', hits);
  await p.unroute('**/v1/finance/events/*/business-date');
  await step('after failures, detail date line', async () =>
    show('detail date line', (await dialog(p).innerText()).split('\n').filter((x) => /^\d{2}\.\d{2}\.\d{4}/.test(x)).slice(0, 1)),
  );
  await step('close', () => closeDialog(p));

  await step('B-12/B-13 double click MS-001', async () => {
    patches.length = 0;
    await openRecord(p, 'MS-001');
    show('MS-001 before', (await dialog(p).innerText()).split('\n').filter((x) => /^\d{2}\.\d{2}\.\d{4}|^Tərəf|^[A-ZƏÖÜÇŞİĞ][^\n]{2,40}$/.test(x)).slice(0, 6));
    await setDate(p, '2026-10-01');
    await wait(p, 200);
    await saveBtn(p).dblclick();
    await wait(p, 1500);
    show('B-13 PATCH count', patches.length);
    show('B-13 PATCH bodies', patches);
    show('B-12 toasts', await toastTexts(p));
    show('B-12 dialogs', await p.locator('[role=dialog]').count());
    show('B-12 date line', (await dialog(p).innerText()).split('\n').filter((x) => /^\d{2}\.\d{2}\.\d{4}/.test(x)).slice(0, 1));
    const b = await dateBoxStyles(p);
    show('B-13 box after', { input: b.input?.match(/value=\S+/)?.[0], button: b.button });
    show('MS-001 party', (await dialog(p).innerText()).split('\n').slice(1, 3));
    await closeDialog(p);
  });
  await step('D-17 Məsrəf', async () => {
    show('D-17 Məsrəf row MS-001', await rows(p, 'MS-001'));
    await search(p, '');
    show('D-17 Məsrəf top rows after', await topRows(p));
  });
  await step('D-17 Kassa', async () => {
    await go(p, '/finance?tab=cash');
    show('kassa url', p.url());
    show('D-17 Kassa rows MS-001', await p.locator('main tr', { hasText: 'MS-001' }).evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 160))));
  });
  await step('D-17 Gəlir GS-001', async () => {
    await go(p, '/finance?tab=income');
    show('gelir url', p.url());
    show('GS-001 row before', await rows(p, 'GS-001'));
    await p.getByRole('button', { name: 'GS-001 — ətraflı bax' }).first().click();
    await wait(p, 900);
    await setDate(p, '2026-10-05');
    await saveBtn(p).click();
    await wait(p, 1300);
    show('GS-001 toasts', await toastTexts(p));
    await closeDialog(p);
    show('D-17 Gəlir row GS-001', await rows(p, 'GS-001'));
  });
  await step('D-17 Sərmayə SR-001', async () => {
    await go(p, '/finance?tab=capex');
    show('SR-001 row before', await rows(p, 'SR-001'));
    await p.getByRole('button', { name: 'SR-001 — ətraflı bax' }).first().click();
    await wait(p, 900);
    await setDate(p, '2026-10-06');
    await saveBtn(p).click();
    await wait(p, 1300);
    show('SR-001 toasts', await toastTexts(p));
    await closeDialog(p);
    show('D-17 Sərmayə row SR-001', await rows(p, 'SR-001'));
  });
  flush('app', log);
} finally {
  await browser.close();
}
