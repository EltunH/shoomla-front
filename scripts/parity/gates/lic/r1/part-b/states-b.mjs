// LIC2 gate r1 part B: states by in-page fetch interception (MSW's worker hides requests from page.route).
// Usage: node scripts/parity/gates/lic/r1/part-b/states-b.mjs. Out: ./out/states-b.json, ./out/b-*.png (gitignored).
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = 'http://localhost:5173';
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const png = (n) => decodeURIComponent(new URL(n, outDir).pathname.slice(1));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const r = {};
const browser = await chromium.launch();

async function open(width = 1280, height = 900, rules = [], target = null) {
  const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
  await context.addInitScript((RULES) => {
    const gate = { rules: [...RULES], calls: [] };
    window.__gate = gate;
    const orig = window.fetch.bind(window);
    window.fetch = async (input, init = {}) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init.method || (typeof input === 'string' ? 'GET' : input.method) || 'GET').toUpperCase();
      if (url.includes('/v1/platform/')) gate.calls.push({ method, url: url.replace(/^.*\/v1\/platform/, ''), body: init.body ?? null });
      for (const rule of gate.rules) {
        if ((rule.method ?? 'GET') !== method || !new RegExp(rule.url).test(url)) continue;
        if (rule.delay) await new Promise((res) => setTimeout(res, rule.delay));
        if (rule.status) {
          if (rule.once) gate.rules.splice(gate.rules.indexOf(rule), 1);
          return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'gate', requestId: 'gate' } }), { status: rule.status, headers: { 'content-type': 'application/json' } });
        }
        if (rule.patch) {
          const res = await orig(input, init);
          const j = await res.json();
          const out = new Function('j', 'url', rule.patch)(j, new URL(url, location.origin)) ?? j;
          return new Response(JSON.stringify(out), { status: 200, headers: { 'content-type': 'application/json' } });
        }
      }
      return orig(input, init);
    };
  }, rules);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await page.getByRole('button', { name: /Daxil ol/ }).click();
  await wait(2000);
  page.on('console', (m) => m.type() === 'error' && (r.console ??= []).push(m.text().slice(0, 200)));
  if (target) { await page.goto(APP + target); await wait(2500); }
  return page;
}
const rule = (page, x) => page.evaluate((y) => window.__gate.rules.push(y), x);
const clearRules = (page) => page.evaluate(() => { window.__gate.rules.length = 0; });
const calls = (page) => page.evaluate(() => window.__gate.calls.map((c) => `${c.method} ${c.url}${c.body ? ' ' + c.body : ''}`));
const clearCalls = (page) => page.evaluate(() => { window.__gate.calls.length = 0; });
const main = (page) => page.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ').slice(0, 700));
const spa = async (page, path) => {
  // client-side navigation keeps the mock state and the init script rules
  await page.evaluate((p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await wait(1500);
};

try {
  // b14: list read fails, then retry
  let page = await open(1280, 900, [{ url: '/v1/platform/organizations\\?', status: 500 }], '/platform/licences');
  r.listFail = await main(page);
  r.listFailButtons = await page.locator('main button').allInnerTexts();
  await clearRules(page);
  await page.locator('main button').first().click().catch((e) => (r.listRetryErr = String(e).slice(0, 200)));
  await wait(1500);
  r.listAfterRetry = await page.locator('tbody tr').count();
  await page.context().close();
  // statistics read fails
  page = await open(1280, 900, [{ url: '/v1/platform/statistics', status: 500 }], '/platform/licences');
  r.statsFail = await main(page);
  await page.screenshot({ path: png('b-stats-fail-1280.png') });
  await page.context().close();

  // b8 / b10 + empty list; b9 big amount
  const K = "const k=Array.isArray(j.items)?'items':'data';";
  page = await open(1280, 900, [
    { url: '/v1/platform/statistics', patch: "Object.assign(j.data??j,{receivedThisMonthAmount:0,farmLimitTotal:0,activeFarmCount:0,farmUseBp:0});" },
    { url: '/v1/platform/organizations\\?', patch: K + "j[k]=[];j.meta.total=0;" },
  ], '/platform/licences');
  r.zeroEmpty = await main(page);
  await page.screenshot({ path: png('b-empty-1280.png') });
  await page.context().close();
  page = await open(1280, 900, [{ url: '/v1/platform/statistics', patch: 'Object.assign(j.data??j,{receivedThisMonthAmount:1234567});' }], '/platform/licences');
  r.bigAmount = (await main(page)).slice(0, 80);
  await page.goto(APP + '/platform');
  await wait(2500);
  r.overviewBig = (await main(page)).match(/Bu ay daxil olan [^₼]+₼/)?.[0];
  await page.context().close();

  // b13: 30 customers, pager
  page = await open(1280, 900, [{
    url: '/v1/platform/organizations\\?',
    patch:
      K + "const p=Number(url.searchParams.get('page')||1);if(p===1)window.__b=j[k];const b=window.__b;const all=Array.from({length:30},(_,i)=>({...b[i%b.length],id:b[i%b.length].id+'-x'+i,name:b[i%b.length].name+' '+(i+1)}));j[k]=all.slice((p-1)*25,p*25);j.meta={...j.meta,page:p,limit:25,total:30};",
  }], '/platform/licences');
  r.pager1 = { rows: await page.locator('tbody tr').count(), tail: (await main(page)).slice(-60) };
  await clearCalls(page);
  await page.getByRole('button', { name: /Növbəti/ }).click();
  await wait(1500);
  r.pager2 = { rows: await page.locator('tbody tr').count(), tail: (await main(page)).slice(-60), calls: (await calls(page)).filter((c) => c.includes('/organizations?')) };
  await page.context().close();

  // b11 / b12: «Ödəniş» from the org-2 row; busy, Escape while busy, double click, failure, success refresh
  page = await open(1280, 900, [], '/platform/licences');
  const row = () => page.locator('tbody tr').filter({ hasText: 'Xaçmaz' });
  r.rowBefore = await row().innerText();
  await row().getByRole('button', { name: 'Ödəniş' }).click();
  const dlg = page.getByRole('dialog', { name: 'Ödəniş qeyd et' });
  await dlg.waitFor();
  r.dlgInputs = await dlg.evaluate((d) => [...d.querySelectorAll('input')].map((i) => `${i.labels?.[0]?.textContent}=${i.value}`));
  await dlg.getByLabel(/Məbləğ/).fill('100');
  await rule(page, { method: 'POST', url: '/payments', delay: 1500, status: 500, once: true });
  await clearCalls(page);
  const save = dlg.getByRole('button', { name: 'Yadda saxla' });
  await save.click();
  await wait(250);
  r.busy = { disabled: await save.isDisabled(), aria: await save.getAttribute('aria-busy') };
  await page.keyboard.press('Escape');
  await wait(200);
  r.escWhileBusy = await page.locator('[role=dialog],[role=alertdialog]').count();
  await wait(2000);
  r.afterFail = { dialogs: await page.locator('[role=dialog]').count(), alert: await dlg.locator('[role=alert]').allInnerTexts().catch(() => []), toasts: await page.locator('[data-sonner-toast]').allInnerTexts() };
  await clearCalls(page);
  await rule(page, { method: 'POST', url: '/payments', delay: 800 });
  await save.dblclick();
  await wait(2500);
  const c = await calls(page);
  r.okPosts = c.filter((x) => x.startsWith('POST'));
  r.okRefetch = c.filter((x) => x.startsWith('GET')).map((x) => x.split('?')[0]);
  r.rowAfter = await row().innerText();
  r.kpiAfter = (await main(page)).slice(0, 260);
  // «Limit» on the same row: dialog and Escape
  await row().getByRole('button', { name: 'Limit' }).click();
  await wait(400);
  r.limit = (await page.locator('[role=dialog]').innerText()).replace(/\s+/g, ' ').slice(0, 160);
  await page.keyboard.press('Escape');
  await wait(400);
  r.limitEsc = await page.locator('[role=dialog]').count();
  await page.context().close();

  // customers: column cells, CSV busy (double click) and failure
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    page = await open(w, h, [], '/platform/customers');
    await page.getByLabel('Sıralama').selectOption('paidUntil');
    await wait(1200);
    r[`cust${w}`] = await page.evaluate(() =>
      [...document.querySelectorAll('tbody tr')].map((tr) => {
        const idx = [...document.querySelectorAll('thead th')].findIndex((t) => t.textContent === 'Ödənilib / Bağ');
        const td = tr.children[idx];
        return [...(td?.children ?? [])].map((s) => `${s.textContent}:${getComputedStyle(s).color}`).join(' / ') + ' <- ' + tr.children[0].textContent.slice(0, 12);
      }),
    );
    if (w === 1280) {
      await clearCalls(page);
      await rule(page, { url: '/v1/platform/exports', delay: 1200 });
      const btn = page.getByRole('button', { name: /CSV/ });
      const dl = page.waitForEvent('download');
      await btn.dblclick();
      await wait(200);
      r.csvBusy = { disabled: await btn.isDisabled(), aria: await btn.getAttribute('aria-busy') };
      await dl;
      await wait(800);
      r.csvCalls = (await calls(page)).filter((x) => x.includes('/exports'));
      await clearRules(page);
      await rule(page, { url: '/v1/platform/exports', status: 500, once: true });
      await btn.click();
      await wait(600);
      r.csvFail = await page.locator('[data-sonner-toaster] li, [data-sonner-toast], [role=status]').allInnerTexts();
      r.csvFailBody = (await page.locator('body').innerText()).match(/CSV[^\n]*|ixrac[^\n]*|Xəta[^\n]*/gi);
    }
    await page.context().close();
  }
} catch (e) {
  r.error = String(e).slice(0, 600);
} finally {
  await browser.close();
  writeFileSync(new URL('states-b.json', outDir), JSON.stringify(r, null, 2));
}
console.log(JSON.stringify(r, null, 1).slice(0, 7000));
