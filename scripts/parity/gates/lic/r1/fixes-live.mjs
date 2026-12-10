// LIC2 gate round 1 fixes, live re-run (scripts/parity/gates/lic/R1-FIX-BRIEF.md): C-1, B-1, A-4, A-5, A-6, B-5, B-3 at
// 1280 and 390 on the mock app :5173 (running). In-page fetch wrapper as part-a/lib.mjs (page.route does not see MSW);
// here it also answers a JSON rule and keeps the bearer token for a direct export read.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = 'http://localhost:5173';
const OUT = new URL('./out/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pad = (n) => String(n).padStart(2, '0');
const day = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const dmy = (ymd) => ymd.split('-').reverse().join('.');

async function newPage(browser, width, height, clock, rules = []) {
  const context = await browser.newContext({ viewport: { width, height } });
  if (clock) await context.clock.setFixedTime(clock);
  await context.addInitScript((seed) => {
    const gate = { rules: seed, auth: null };
    window.__gate = gate;
    const orig = window.fetch.bind(window);
    window.fetch = async (input, init = {}) => {
      const url = typeof input === 'string' ? input : input.url;
      const h = new Headers(init.headers || (typeof input === 'string' ? {} : input.headers));
      if (h.get('authorization')) gate.auth = h.get('authorization');
      for (const rule of gate.rules) {
        if (new RegExp(rule.url).test(url) && !url.includes('/statistics'))
          return new Response(JSON.stringify(rule.json), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      return orig(input, init);
    };
  }, rules);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  return { context, page };
}

async function signIn(page) {
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await page.getByRole('button', { name: /Daxil ol/ }).click();
  await wait(2000);
}

async function profileTab(page, orgId) {
  await page.goto(`${APP}/platform/customers/${orgId}`);
  await page.getByRole('tablist').waitFor();
  await wait(600);
  await page.getByRole('tab', { name: 'Lisenziya' }).click();
  await wait(900);
}

const box = async (loc) => {
  const b = await loc.boundingBox();
  return b && { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
};

const result = {};
const browser = await chromium.launch();
for (const [width, height] of [[1280, 900], [390, 844]]) {
  const r = (result[width] = {});

  // C-1: the browser clock at local 00:30 today (UTC is yesterday in Asia/Baku).
  {
    const night = new Date();
    night.setHours(0, 30, 0, 0);
    const { context, page } = await newPage(browser, width, height, night);
    await signIn(page);
    await page.goto(`${APP}/platform`);
    await wait(1500);
    const body = await page.locator('body').innerText();
    r.c1AlertOrg2 = body.split('\n').find((l) => /Ödəniş yaxınlaşır/.test(l)) ?? null;
    r.c1AlertOk = body.includes(`5 gün qalıb · ${dmy(day(5))}`);
    await profileTab(page, 'org-2');
    await page.getByRole('button', { name: 'Ödəniş qeyd et' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    r.c1PaidOnDefault = await dialog.locator('input[type=date]').first().inputValue();
    await dialog.getByLabel(/Məbləğ/).fill('180');
    await dialog.getByRole('button', { name: /Yadda saxla|Qeyd et/ }).last().click();
    await wait(1500);
    r.c1RecordError = (await page.getByText('Köçürmə tarixi bu gündən sonra ola bilməz.').count()) > 0;
    r.c1DialogClosed = (await page.getByRole('dialog').count()) === 0;
    await context.close();
  }

  const { context, page } = await newPage(browser, width, height);
  await signIn(page);

  // B-1: «Ödəniş» / «Limit» row buttons 44 high.
  await page.goto(`${APP}/platform/licences`);
  await page.getByRole('button', { name: 'Ödəniş', exact: true }).first().waitFor();
  r.b1 = {
    payment: await box(page.getByRole('button', { name: 'Ödəniş', exact: true }).first()),
    limit: await box(page.getByRole('button', { name: 'Limit', exact: true }).first()),
  };

  // B-3: the customers CSV by paidUntil against the list in that order.
  r.b3 = await page.evaluate(async () => {
    const h = { Authorization: window.__gate.auth };
    const api = 'http://localhost:3000/v1/platform';
    const list = await (await fetch(`${api}/organizations?sort=paidUntil&page=1&limit=100`, { headers: h })).json();
    const text = await (await fetch(`${api}/exports?kind=organizations&sort=paidUntil`, { headers: h })).text();
    const rows = text.replace('﻿', '').split('\r\n').slice(1).map((l) => l.slice(1, -1).split('","'));
    return {
      listOrder: list.data.map((o) => o.name),
      csvOrder: rows.map((c) => c[0]),
      status: rows.map((c) => c[1]),
      sales: rows.map((c) => c[6]),
    };
  });

  // B-5: no customers at all.
  {
    const empty = await newPage(browser, width, height, null, [
      {
        url: '/platform/organizations\\?',
        json: { data: [], meta: { page: 1, limit: 25, total: 0, totalCapped: false, statusCounts: { all: 0, active: 0, trial: 0, suspended: 0, attention: 0 }, cropNames: {} } },
      },
    ]);
    await signIn(empty.page);
    await empty.page.goto(`${APP}/platform/licences`);
    await wait(2500);
    r.b5 = {
      plain: await empty.page.getByText('Hələ müştəri yoxdur.').count(),
      filterText: await empty.page.getByText('Süzgəcə uyğun müştəri yoxdur.').count(),
      pagerNext: await empty.page.getByRole('button', { name: /Növbəti/ }).count(),
    };
    await empty.page.screenshot({ path: decodeURIComponent(new URL(`b5-${width}.png`, OUT).pathname.slice(1)) });
    await empty.context.close();
  }

  // A-6: the two actions on one row.
  await profileTab(page, 'org-2');
  r.a6 = {
    record: await box(page.getByRole('button', { name: 'Ödəniş qeyd et' })),
    limit: await box(page.getByRole('button', { name: 'Limiti dəyiş' })),
  };
  await page.screenshot({ path: decodeURIComponent(new URL(`a6-${width}.png`, OUT).pathname.slice(1)) });

  // A-4: the void confirm frame.
  await page.getByTestId('lic-payments').getByRole('button', { name: 'Ləğv et' }).first().click();
  const voidDialog = page.getByRole('dialog', { name: 'Ödənişi ləğv et' });
  await voidDialog.waitFor();
  r.a4 = {
    card: await box(voidDialog),
    confirm: await box(voidDialog.getByRole('button', { name: 'Ləğv et' })),
    cancel: await box(voidDialog.getByRole('button', { name: 'İmtina' })),
    reason: (await voidDialog.getByLabel(/Səbəb/).count()) > 0,
  };
  await voidDialog.getByLabel(/Səbəb/).fill('abc');
  await page.keyboard.press('Escape');
  await wait(300);
  r.a4.closeAsks = (await page.getByText('Yazdıqlarınız yadda saxlanmayıb. Bağlansın?').count()) > 0;
  await page.getByRole('button', { name: 'Bəli, bağla' }).click();
  await wait(400);

  // A-5: the farm limit stepper (org-2: 2 active, limit 2).
  await page.getByRole('button', { name: 'Limiti dəyiş' }).click();
  const limitDialog = page.getByRole('dialog', { name: 'Bağ limiti' });
  await limitDialog.waitFor();
  const dec = limitDialog.getByRole('button', { name: 'Limiti azalt' });
  const inc = limitDialog.getByRole('button', { name: 'Limiti artır' });
  const input = limitDialog.getByRole('spinbutton');
  r.a5 = { dec: await box(dec), inc: await box(inc), start: await input.inputValue(), decDisabledAtActive: await dec.isDisabled() };
  await inc.click();
  r.a5.afterInc = await input.inputValue();
  await input.fill('9');
  r.a5.typed = await input.inputValue();
  await dec.click();
  r.a5.afterDecFromTyped = await input.inputValue();
  await page.screenshot({ path: decodeURIComponent(new URL(`a5-${width}.png`, OUT).pathname.slice(1)) });
  await context.close();
}
await browser.close();
writeFileSync(new URL('fixes-live.json', OUT), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 1));
