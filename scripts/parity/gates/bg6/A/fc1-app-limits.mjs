// Gate BG6 checker A: app «TARİXİ DÜZƏLT» failures and limits as Sahib at 1280 (FC1 D-6 .. D-9, B-4 .. B-11, B-14).
// page.route does not see MSW's service-worker answers, so the failed PATCH is stubbed in the page's own fetch (500,
// 423 R-52, 422 date-after-payment, network error), each answered after 1.5 s to read the busy button. Then: a sale
// with an incoming beh (GS-002, Q379 a: no limit), a targeted outgoing payment on MS-002 (payment line), the farm lock
// (lock line, lock before payment, lock day, lock day + 1).
// Usage: node scripts/parity/gates/bg6/A/fc1-app-limits.mjs > <scratch>/A-fc1-app-limits-1280.txt
import { dialog, flush, go, open, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { dateBoxStyles } from './h.mjs';

const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const toastTexts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
const clearToasts = async (p) => {
  await p.evaluate(() => document.querySelectorAll('[data-toast] button').forEach((b) => b.click()));
  await wait(p, 700);
};
const search = async (p, text) => {
  await p.locator('main input[placeholder^="axtar"]').first().fill(text, { timeout: 8000 });
  await wait(p, 900);
};
const openRecord = async (p, docNo) => {
  await search(p, docNo);
  await p.getByRole('button', { name: `${docNo} — ətraflı bax` }).first().click();
  await wait(p, 900);
};
const setDate = async (p, value) => {
  await dialog(p).locator('input[type=date]').fill(value);
  await wait(p, 300);
  return dateBoxStyles(p);
};
const closeDialog = async (p) => {
  await dialog(p).getByRole('button', { name: 'Bağla' }).last().click();
  await wait(p, 500);
};
const lim = (b) => ({ button: b.button?.replace(/ pad .* r 9px/, ''), red: b.red?.replace(/ mt .* «/, ' «') });

const browser = await launch();
try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=opex' });
  await wait(p, 900);
  await p.evaluate(() => {
    const orig = window.fetch;
    window.__stub = { mode: null, hits: 0 };
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method)).toUpperCase();
      const { mode } = window.__stub;
      if (!mode || method !== 'PATCH' || !url.includes('/business-date')) return orig(input, init);
      window.__stub.hits += 1;
      await new Promise((r) => setTimeout(r, 1500));
      if (mode === 'network') throw new TypeError('Failed to fetch');
      const body =
        mode === 500
          ? { error: { code: 'INTERNAL', message: 'stub', requestId: 'x' } }
          : mode === 423
            ? { error: { code: 'LOCKED', message: 'Period is locked', requestId: 'x', rule: 'R-52', details: { farmId: 'f1', lockDate: '2026-09-30', field: 'businessDate', date: '2026-09-20' } } }
            : { error: { code: 'VALIDATION', message: 'after payment', requestId: 'x', rule: 'date-after-payment', details: { field: 'businessDate', paymentDate: '2026-09-18' } } };
      return new Response(JSON.stringify(body), { status: mode, headers: { 'content-type': 'application/json' } });
    };
  });

  await step('open MS-002', () => openRecord(p, 'MS-002'));
  for (const m of [500, 423, 422, 'network']) {
    await step(`B-14 ${m}`, async () => {
      await p.evaluate((mode) => {
        window.__stub.mode = mode;
        window.__stub.hits = 0;
      }, m);
      await setDate(p, '2026-09-20');
      const btn = dialog(p).getByRole('button', { name: 'Tarixi saxla' });
      await btn.click();
      await wait(p, 300);
      show(`B-14 ${m} in flight`, (await dateBoxStyles(p)).button);
      await btn.click({ force: true, timeout: 2000 }).catch((e) => show(`B-14 ${m} second click`, String(e).split('\n')[0].slice(0, 90)));
      await wait(p, 2200);
      show(`B-14 ${m} PATCH calls`, await p.evaluate(() => window.__stub.hits));
      show(`B-14 ${m} toasts`, await toastTexts(p));
      const b = await dateBoxStyles(p);
      show(`B-14 ${m} after`, { input: b.input?.match(/value=\S+/)?.[0], button: b.button, red: b.red });
      show(`B-14 ${m} dialogs`, await p.locator('[role=dialog]').count());
      await clearToasts(p);
    });
  }
  await p.evaluate(() => {
    window.__stub.mode = null;
  });
  await step('stored date after failures', async () =>
    show('MS-002 date line', (await dialog(p).innerText()).split('\n').filter((x) => /^\d{2}\.\d{2}\.\d{4}/.test(x)).slice(0, 1)),
  );
  await step('close', () => closeDialog(p));

  await step('Q379 GS-002 incoming beh', async () => {
    await go(p, '/finance?tab=income');
    await p.getByRole('button', { name: 'GS-002 — ətraflı bax' }).first().click();
    await wait(p, 900);
    show('GS-002 payments', (await dialog(p).innerText()).split('\n').filter((x) => /^ÖD-|Beh/.test(x)).slice(0, 3));
    show('GS-002 stored', (await dateBoxStyles(p)).input?.match(/value=\S+/)?.[0]);
    show('Q379 GS-002 2026-10-30', lim(await setDate(p, '2026-10-30')));
    await closeDialog(p);
  });

  await step('targeted payment on MS-002', async () => {
    await go(p, '/finance?tab=opex');
    await search(p, 'MS-002');
    await p.locator('main tbody tr', { hasText: 'MS-002' }).first().getByRole('button', { name: /^Ödə — / }).click();
    await wait(p, 900);
    const d = dialog(p);
    await d.getByRole('textbox', { name: /^Məbləğ/ }).fill('200');
    await d.locator('input[type=date]').last().fill('2026-10-20');
    for (const combo of await d.getByRole('combobox').all()) {
      if (!(await combo.isVisible())) continue;
      if (await combo.inputValue().catch(() => '')) continue;
      await combo.click();
      await wait(p, 300);
      const option = p.getByRole('option').first();
      if (await option.count()) await option.click();
      await wait(p, 300);
    }
    await d.getByRole('button', { name: 'Ödənişi qeyd et' }).last().click({ timeout: 8000 });
    await wait(p, 1300);
    show('payment toasts', await toastTexts(p));
    if (await p.locator('[role=dialog]').count()) {
      show('payment dialog left', (await dialog(p).innerText()).split('\n').slice(0, 20));
      await p.keyboard.press('Escape');
      await wait(p, 400);
    }
    await clearToasts(p);
  });
  await step('B-4 / B-5 payment line', async () => {
    await openRecord(p, 'MS-002');
    show('MS-002 payments', (await dialog(p).innerText()).split('\n').filter((x) => /^ÖD-/.test(x)));
    for (const v of ['2026-10-21', '2026-10-20', '2026-09-01']) show(`MS-002 ${v}`, lim(await setDate(p, v)));
    const b = dialog(p).getByRole('button', { name: 'Tarixi saxla' });
    await setDate(p, '2026-10-21');
    show('B-5 grey button click (no PATCH expected)', await b.click({ timeout: 1500 }).then(() => 'clicked', (e) => String(e).split('\n')[0].slice(0, 80)));
    await closeDialog(p);
  });
  await step('lock 2026-09-20', async () => {
    await go(p, '/finance');
    await p.locator('button[title^="Dövr kilidi"]').first().click();
    await wait(p, 700);
    await dialog(p).getByLabel('Kilid tarixi').fill('2026-09-20');
    await dialog(p).getByRole('button', { name: 'Saxla' }).click();
    await wait(p, 1300);
    show('lock toasts', await toastTexts(p));
    if (await p.locator('[role=dialog]').count()) {
      show('lock dialog left', (await dialog(p).innerText()).split('\n').slice(0, 10));
      await p.keyboard.press('Escape');
      await wait(p, 400);
    }
  });
  await step('B-8 / B-11 / B-9 / B-10 lock line', async () => {
    await go(p, '/finance?tab=opex');
    await openRecord(p, 'MS-002');
    show('B-8 MS-002 (15.09 locked) → 2026-09-25', lim(await setDate(p, '2026-09-25')));
    show('B-11 MS-002 → 2026-10-25 (lock + payment)', lim(await setDate(p, '2026-10-25')));
    await closeDialog(p);
    await openRecord(p, 'MS-021');
    show('MS-021 stored', (await dateBoxStyles(p)).input?.match(/value=\S+/)?.[0]);
    show('B-9 MS-021 → 2026-09-20 (lock day)', lim(await setDate(p, '2026-09-20')));
    show('B-10 MS-021 → 2026-09-21', lim(await setDate(p, '2026-09-21')));
    await closeDialog(p);
  });
  flush('app', log);
} finally {
  await browser.close();
}
