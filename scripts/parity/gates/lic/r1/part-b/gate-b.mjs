// LIC2 group gate round 1, part B: «Lisenziya» page, İcmal KPI, customers sort / column / CSV, row buttons.
// Usage: node scripts/parity/gates/lic/r1/part-b/gate-b.mjs [section]. Out: ./out/gate-b-<section>.json (gitignored).
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = 'http://localhost:5173';
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const section = process.argv[2] ?? 'main';
const r = {};
const browser = await chromium.launch();

async function signIn(width, height, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, acceptDownloads: true, ...extra });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.reqs = [];
  page.on('request', (req) => {
    const u = new URL(req.url());
    if (u.pathname.includes('/v1/platform/')) page.reqs.push(`${req.method()} ${u.pathname}${u.search}`);
  });
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await page.getByRole('button', { name: /Daxil ol/ }).click();
  await wait(2000);
  return page;
}

const licences = (page) =>
  page.evaluate(() => {
    const label = [...document.querySelectorAll('div')].find((d) => d.textContent === 'Bu ay daxil olan');
    const grid = label?.parentElement?.parentElement;
    const box = (el) => {
      const b = el.getBoundingClientRect();
      return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) };
    };
    const wrap = document.querySelector('table')?.parentElement;
    return {
      title: document.querySelector('h1')?.textContent,
      subtitle: document.querySelector('h1')?.parentElement?.textContent,
      kpis: grid ? [...grid.children].map((c) => ({ text: c.textContent, ...box(c) })) : null,
      head: [...document.querySelectorAll('thead th')].map((t) => t.textContent),
      rows: [...document.querySelectorAll('tbody tr')].map((tr) => ({
        cells: [...tr.children].map((td) => td.textContent),
        tones: [...tr.querySelectorAll('td div')]
          .filter((d) => d.childElementCount === 0 && d.textContent)
          .map((d) => `${d.textContent}:${getComputedStyle(d).color}`),
        bar: (() => {
          const b = tr.querySelector('.rounded-full > .rounded-full');
          return b ? `${b.style.width} ${getComputedStyle(b).backgroundColor}` : null;
        })(),
        buttons: [...tr.querySelectorAll('button')].map((b) => ({ t: b.textContent, ...box(b) })),
        link: tr.querySelector('a')?.getAttribute('href'),
      })),
      pager: document.querySelector('nav[aria-label], [class*="pager"]')?.textContent ?? null,
      bodyText: document.querySelector('main')?.innerText.slice(0, 400),
      wrap: wrap ? { sw: wrap.scrollWidth, cw: wrap.clientWidth } : null,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      coarse: matchMedia('(pointer: coarse)').matches,
    };
  });

async function main() {
  for (const [w, h, extra] of [
    [1280, 900, {}],
    [390, 844, {}],
    [390, 844, { hasTouch: true, isMobile: true }],
  ]) {
    const key = `${w}${extra.hasTouch ? '-touch' : ''}`;
    const page = await signIn(w, h, extra);
    r[key] = {};
    r[key].nav = await page.evaluate(() => [...document.querySelectorAll('nav a')].map((a) => a.textContent));
    r[key].overview = await page.evaluate(() => {
      const label = [...document.querySelectorAll('*')].find((d) => d.childElementCount === 0 && d.textContent === 'Bu ay daxil olan');
      let card = label;
      while (card && card.parentElement && card.parentElement.children.length < 7) card = card.parentElement;
      const grid = card?.parentElement;
      return grid
        ? [...grid.children].map((c) => `${c.textContent} @${Math.round(c.getBoundingClientRect().left)},${Math.round(c.getBoundingClientRect().top)} w${Math.round(c.getBoundingClientRect().width)}`)
        : null;
    });
    r[key].overviewOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    page.reqs.length = 0;
    await page.goto(APP + '/platform/licences');
    await wait(1500);
    r[key].licences = await licences(page);
    r[key].reqs = [...page.reqs];
    await page.screenshot({ path: new URL(`b-licences-${key}.png`, outDir).pathname.slice(1), fullPage: true });
    // Customers list: sort options, column, CSV
    page.reqs.length = 0;
    await page.goto(APP + '/platform/customers');
    await wait(1500);
    const select = page.getByLabel('Sıralama');
    r[key].sortOptions = await select.evaluate((s) => [...s.options].map((o) => `${o.value}:${o.textContent}`));
    await select.selectOption('paidUntil');
    await wait(1200);
    r[key].customers = await page.evaluate(() => ({
      head: [...document.querySelectorAll('thead th')].map((t) => t.textContent),
      rows: [...document.querySelectorAll('tbody tr')].map((tr) => {
        const s = [...tr.querySelectorAll('td span.block')][0];
        const n = s?.nextElementSibling;
        return `${tr.children[0]?.textContent} | ${s?.textContent} / ${n?.textContent}:${n ? getComputedStyle(n).color : ''}`;
      }),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }));
    if (w === 1280) {
      const dl = page.waitForEvent('download');
      const btn = page.getByRole('button', { name: /CSV/ });
      await btn.dblclick();
      const d = await dl;
      const path = new URL('b-customers.csv', outDir).pathname.slice(1);
      await d.saveAs(path);
      r[key].csvName = d.suggestedFilename();
      r[key].csv = (await import('node:fs')).readFileSync(path, 'utf8');
      await wait(800);
    }
    r[key].customerReqs = [...page.reqs];
    await page.context().close();
  }
}

// Writes and states at 1280: dialogs, busy, failures, empty, pager, KPI edge values.
async function states() {
  const st = '**/v1/platform/statistics';
  const orgs = '**/v1/platform/organizations?*';
  // 1 fail list then retry
  let page = await signIn(1280, 900);
  let failList = true;
  await page.route(orgs, (route) => (failList ? route.fulfill({ status: 500, body: '{}' }) : route.continue()));
  await page.goto(APP + '/platform/licences');
  await wait(2500);
  r.listFail = await page.evaluate(() => document.querySelector('main')?.innerText.slice(0, 200));
  failList = false;
  await page.getByRole('button', { name: /Yenidən|Təkrar/ }).first().click().catch((e) => (r.listRetryErr = String(e)));
  await wait(1500);
  r.listAfterRetry = (await licences(page)).rows.length;
  await page.context().close();
  // 2 fail statistics
  page = await signIn(1280, 900);
  await page.route(st, (route) => route.fulfill({ status: 500, body: '{}' }));
  await page.goto(APP + '/platform/licences');
  await wait(2500);
  r.statsFail = await page.evaluate(() => document.querySelector('main')?.innerText.slice(0, 200));
  await page.context().close();
  // 3 empty list + KPI edge values (b8 / b10) then b9
  page = await signIn(1280, 900);
  let amount = 0;
  await page.route(st, async (route) => {
    const res = await route.fetch();
    const j = await res.json();
    Object.assign(j, { receivedThisMonthAmount: amount, farmLimitTotal: amount ? j.farmLimitTotal : 0, activeFarmCount: amount ? j.activeFarmCount : 0, farmUseBp: amount ? j.farmUseBp : 0 });
    route.fulfill({ response: res, json: j });
  });
  await page.route(orgs, async (route) => {
    const res = await route.fetch();
    const j = await res.json();
    if (!amount) {
      j.items = [];
      j.meta.total = 0;
    }
    route.fulfill({ response: res, json: j });
  });
  await page.goto(APP + '/platform/licences');
  await wait(2000);
  r.emptyZero = await licences(page);
  amount = 123456700 / 100; // 1 234 567 qəpik
  await page.reload();
  await page.getByLabel('E-poçt').isVisible({ timeout: 1500 }).then(async (v) => {
    if (v) {
      await page.getByLabel('E-poçt').fill('admin@shoomla.az');
      await page.getByLabel('Şifrə').fill('demo1234');
      await page.getByRole('button', { name: /Daxil ol/ }).click();
      await wait(1500);
      await page.goto(APP + '/platform/licences');
    }
  }).catch(() => {});
  await wait(2000);
  r.bigAmount = (await licences(page)).kpis?.[0];
  await page.context().close();
  // 4 pager: 30 customers
  page = await signIn(1280, 900);
  await page.route(orgs, async (route) => {
    const url = new URL(route.request().url());
    const res = await route.fetch();
    const j = await res.json();
    const base = j.items;
    const p = Number(url.searchParams.get('page') ?? 1);
    const all = Array.from({ length: 30 }, (_, i) => ({ ...base[i % base.length], id: `${base[i % base.length].id}-x${i}`, name: `${base[i % base.length].name} ${i + 1}` }));
    j.items = all.slice((p - 1) * 25, p * 25);
    j.meta = { ...j.meta, page: p, limit: 25, total: 30 };
    route.fulfill({ response: res, json: j });
  });
  page.reqs.length = 0;
  await page.goto(APP + '/platform/licences');
  await wait(2000);
  const p1 = await licences(page);
  r.pager1 = { rows: p1.rows.length, text: await page.locator('main').innerText().then((t) => t.slice(-200)) };
  await page.getByRole('button', { name: /növbəti|Sonrakı|›|Next/i }).last().click().catch((e) => (r.pagerErr = String(e)));
  await wait(1500);
  r.pager2 = { rows: (await licences(page)).rows.length, reqs: page.reqs.filter((x) => x.includes('/organizations?')) };
  await page.context().close();
  // 5 payment dialog from a row: Escape clean, dirty ask, outside click, double click busy, failed POST, success refresh
  page = await signIn(1280, 900);
  await page.goto(APP + '/platform/licences');
  await wait(1500);
  const rowsBefore = await licences(page);
  r.rowsBefore = rowsBefore.rows.map((x) => x.cells.join(' | ')) ;
  r.kpiBefore = rowsBefore.kpis.map((k) => k.text);
  const row = page.locator('tbody tr').nth(2);
  r.payRow = await row.textContent();
  await row.getByRole('button', { name: 'Ödəniş' }).click();
  let dlg = page.getByRole('dialog');
  await dlg.waitFor();
  r.payDialog = { name: await dlg.getAttribute('aria-labelledby').then(async (id) => (id ? page.locator(`#${id}`).textContent() : null)), text: (await dlg.innerText()).slice(0, 300) };
  await page.keyboard.press('Escape');
  await wait(400);
  r.escClean = await page.getByRole('dialog').count();
  await row.getByRole('button', { name: 'Ödəniş' }).click();
  dlg = page.getByRole('dialog');
  await dlg.getByLabel(/Məbləğ/).fill('100');
  await page.keyboard.press('Escape');
  await wait(400);
  r.escDirty = await page.locator('[role=dialog], [role=alertdialog]').allInnerTexts();
  await page.mouse.click(5, 5);
  await wait(400);
  r.outsideDirty = await page.locator('[role=dialog], [role=alertdialog]').count();
  // failed POST
  let posts = 0;
  let mode = 'fail';
  await page.route('**/v1/platform/organizations/*/payments', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    posts += 1;
    r.postBody = route.request().postDataJSON();
    await wait(1200);
    if (mode === 'fail') return route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":{"code":"INTERNAL","message":"x"}}' });
    return route.continue();
  });
  const payDlg = page.getByRole('dialog').filter({ has: page.getByLabel(/Məbləğ/) });
  const save = payDlg.getByRole('button', { name: 'Yadda saxla' });
  await save.click();
  await wait(200);
  r.busyDuring = { disabled: await save.isDisabled(), aria: await save.getAttribute('aria-busy') };
  await page.keyboard.press('Escape');
  await wait(200);
  r.escWhileBusy = await page.getByRole('dialog').count();
  await wait(1500);
  r.afterFail = { dialogs: await page.getByRole('dialog').count(), toast: await page.locator('[data-sonner-toast], [role=status]').allInnerTexts() };
  mode = 'ok';
  posts = 0;
  await save.dblclick();
  await wait(2500);
  r.okPosts = posts;
  r.afterOk = await licences(page);
  r.statsRefetched = page.reqs.filter((x) => x.includes('/statistics')).length;
  // Limit dialog: Escape
  await page.locator('tbody tr').nth(0).getByRole('button', { name: 'Limit' }).click();
  await wait(400);
  r.limitDialog = (await page.getByRole('dialog').innerText()).slice(0, 200);
  await page.keyboard.press('Escape');
  await wait(400);
  r.limitEsc = await page.getByRole('dialog').count();
  await page.context().close();
  // 6 CSV failed
  page = await signIn(1280, 900);
  await page.route('**/v1/platform/exports?*', (route) => route.fulfill({ status: 500, body: '{}' }));
  await page.goto(APP + '/platform/customers');
  await wait(1500);
  await page.getByRole('button', { name: /CSV/ }).click();
  await wait(1500);
  r.csvFail = await page.locator('[data-sonner-toast]').allInnerTexts();
  await page.context().close();
}

try {
  if (section === 'main') await main();
  else await states();
} catch (e) {
  r.error = String(e).slice(0, 600);
} finally {
  await browser.close();
  writeFileSync(new URL(`gate-b-${section}.json`, outDir), JSON.stringify(r, null, 2));
}
console.log(JSON.stringify(r, null, 1).slice(0, 9000));
