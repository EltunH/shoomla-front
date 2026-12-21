// LIC2 gate round 2, C-1 re-check: the mock's «today» is the local date. Browser clock fixed (page.clock) at three
// local times (Asia/Baku): 00:30 (UTC still yesterday), 14:00, and 00:30 on the 1st (month window).
// Usage: node scripts/parity/gates/lic/r2/c1-clock.mjs   -> out/c1-clock.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = 'http://localhost:5173';
const OUT = new URL('./out/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const RUNS = [
  { key: 'night', at: '2026-12-11T00:30:00+04:00', today: '2026-12-11', yesterday: '2026-12-10', full: true },
  { key: 'day', at: '2026-12-11T14:00:00+04:00', today: '2026-12-11', yesterday: '2026-12-10', full: true },
  { key: 'first', at: '2026-12-01T00:30:00+04:00', today: '2026-12-01', yesterday: '2026-11-30', full: false },
];

const lines = (page, re) =>
  page.evaluate((src) => document.body.innerText.split('\n').filter((l) => new RegExp(src).test(l)), re);

async function signIn(page) {
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await page.getByRole('button', { name: /Daxil ol/ }).click();
  await wait(2000);
}

/** SPA navigation: keeps the in-memory mock. */
async function go(page, path) {
  await page.evaluate((p) => {
    history.pushState({}, '', p);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(1500);
}

const dlgText = (page) =>
  page.evaluate(() => [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].map((d) => d.innerText.replace(/\s+/g, ' ')));

const result = {};
const browser = await chromium.launch();
for (const run of RUNS) {
  const r = (result[run.key] = { at: run.at });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'Asia/Baku' });
  await context.clock.setFixedTime(new Date(run.at));
  await context.addInitScript(() => {
    window.__calls = [];
    const orig = window.fetch.bind(window);
    window.fetch = async (input, init = {}) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init.method || (typeof input === 'string' ? 'GET' : input.method) || 'GET').toUpperCase();
      const auth = new Headers(init.headers || (typeof input === 'string' ? undefined : input.headers)).get('Authorization');
      if (auth) window.__auth = auth;
      const res = await orig(input, init);
      if (method !== 'GET' && /platform/.test(url)) window.__calls.push({ method, url: url.replace(/^.*\/platform/, ''), body: init.body || null, status: res.status });
      return res;
    };
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  try {
    await signIn(page);
    r.pageNow = await page.evaluate(() => new Date().toString());
    await go(page, '/platform');
    r.overview = await page.evaluate(() => {
      const t = document.body.innerText;
      const i = t.indexOf('Diqqət tələb edir');
      return i < 0 ? null : t.slice(i, i + 900).split('\n').filter(Boolean);
    });
    await go(page, '/platform/licences');
    r.licences = await page.evaluate(() => {
      const label = [...document.querySelectorAll('div')].find((d) => d.textContent === 'Bu ay daxil olan');
      const grid = label?.parentElement?.parentElement;
      return {
        kpis: grid ? [...grid.children].map((c) => c.innerText.replace(/\s+/g, ' ')) : null,
        rows: [...document.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((td) => td.innerText.replace(/\s+/g, ' '))),
      };
    });
    r.profiles = {};
    for (const id of ['org-1', 'org-2', 'org-3', 'org-4']) {
      await go(page, `/platform/customers/${id}`);
      r.profiles[id] = await lines(page, 'gün qalıb|gün keçib|Sınaq|yaxınlaşır|Gecik|bitib');
    }
    if (run.full) {
      // Record payment with the default «Köçürmə tarixi» (org-2).
      await go(page, '/platform/customers/org-2');
      await page.getByRole('tab', { name: 'Lisenziya' }).click();
      await wait(900);
      await page.getByRole('button', { name: 'Ödəniş qeyd et' }).first().click();
      const dlg = page.getByRole('dialog');
      await dlg.waitFor();
      const paidOn = dlg.getByLabel(/Köçürmə tarixi/);
      r.record = { paidOnDefault: await paidOn.inputValue(), paidOnMax: await paidOn.getAttribute('max') };
      await dlg.getByLabel(/Məbləğ, ₼/).fill('100');
      await dlg.getByLabel(/Ödənilib \(tarixə qədər\)/).fill('2027-06-30');
      await dlg.getByRole('button', { name: 'Yadda saxla' }).click();
      await wait(1500);
      r.record.dialogsAfter = await dlgText(page);
      r.record.calls = await page.evaluate(() => window.__calls.splice(0));
      // KPI «Bu ay daxil olan» after the payment (SPA, same mock).
      await go(page, '/platform/licences');
      r.kpisAfterPayment = await page.evaluate(() => {
        const label = [...document.querySelectorAll('div')].find((d) => d.textContent === 'Bu ay daxil olan');
        const grid = label?.parentElement?.parentElement;
        return grid ? [...grid.children].map((c) => c.innerText.replace(/\s+/g, ' ')) : null;
      });
      // Status dialog «Sınaq bitir»: yesterday refused, today accepted (org-1, ACTIVE).
      await go(page, '/platform/customers/org-1');
      await page.getByRole('button', { name: 'Dondur', exact: true }).click();
      const sd = page.getByRole('dialog');
      await sd.waitFor();
      await sd.getByLabel(/Yeni status/).selectOption('TRIAL');
      await wait(300);
      const date = sd.getByLabel(/Sınaq bitir/);
      r.status = { min: await date.getAttribute('min') };
      await sd.getByLabel(/Səbəb/).fill('Pilot başlayır');
      await date.fill(run.yesterday);
      await sd.getByRole('button', { name: 'Sınağa keçir' }).click();
      await wait(800);
      r.status.yesterday = { dialogs: await dlgText(page), calls: await page.evaluate(() => window.__calls.splice(0)) };
      await date.fill(run.today);
      await sd.getByRole('button', { name: 'Sınağa keçir' }).click();
      await wait(1500);
      r.status.today = { dialogs: await dlgText(page), calls: await page.evaluate(() => window.__calls.splice(0)) };
      r.status.profileAfter = await lines(page, 'gün qalıb|gün keçib|Sınaq|bitir');
      // Bypass the client check: the mock itself must answer 422 for yesterday.
      r.status.mockYesterday = await page.evaluate(async (y) => {
        const res = await fetch('http://localhost:3000/v1/platform/organizations/org-3/status', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json', Authorization: window.__auth ?? '' },
          credentials: 'include',
          body: JSON.stringify({ status: 'TRIAL', trialUntil: y, reason: 'Gate yoxlaması' }),
        });
        return { status: res.status, body: (await res.text()).slice(0, 300) };
      }, run.yesterday);
    }
  } catch (e) {
    r.error = String(e).slice(0, 400);
  }
  await context.close();
}
await browser.close();
writeFileSync(new URL('c1-clock.json', OUT), JSON.stringify(result, null, 2));
console.log('written out/c1-clock.json');
