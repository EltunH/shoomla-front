// LIC2 gate round 2: B-1, A-4 (+ two other confirm dialogs), A-5, A-6, B-5, B-3 re-check at 1280 x 900 and 390 x 844.
// Usage: node scripts/parity/gates/lic/r2/ui-fixes.mjs   -> out/ui-fixes.json, out/*.png, out/csv-*.csv
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = 'http://localhost:5173';
const OUT = new URL('./out/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const file = (n) => decodeURIComponent(new URL(n, OUT).pathname.slice(1));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const r = {};
const browser = await chromium.launch();

async function open(width, height, { farm = false, emptyList = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
  await context.addInitScript((EMPTY) => {
    window.__calls = [];
    const orig = window.fetch.bind(window);
    window.fetch = async (input, init = {}) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init.method || (typeof input === 'string' ? 'GET' : input.method) || 'GET').toUpperCase();
      const res = await orig(input, init);
      if (/\/v1\//.test(url)) window.__calls.push({ method, url: url.replace(/^.*\/v1/, ''), body: init.body ?? null, status: res.status });
      if (EMPTY && method === 'GET' && /\/v1\/platform\/organizations\?/.test(url)) {
        const j = await res.json();
        for (const k of ['data', 'items']) if (Array.isArray(j[k])) j[k] = [];
        if (j.meta) j.meta.total = 0;
        return new Response(JSON.stringify(j), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      return res;
    };
  }, emptyList);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(APP + (farm ? '/login' : '/platform/login'));
  await page.getByLabel('E-poçt').fill(farm ? 'sahib@shoomla.az' : 'admin@shoomla.az');
  await page.getByLabel(farm ? 'Parol' : 'Şifrə').fill('demo1234');
  await page.getByRole('button', { name: /Daxil ol/ }).click();
  await wait(2500);
  return page;
}
const spa = async (page, path) => {
  await page.evaluate((p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await wait(1500);
};
const box = async (loc) => {
  const b = await loc.boundingBox();
  return b && { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
};
const dlg = (page) =>
  page.evaluate(() => {
    const all = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')];
    const d = all.at(-1);
    if (!d) return null;
    const bx = (el) => { const b = el.getBoundingClientRect(); return { x: Math.round(b.left), w: Math.round(b.width), h: Math.round(b.height) }; };
    return {
      count: all.length,
      card: bx(d),
      title: d.querySelector('h2')?.textContent,
      titleFont: d.querySelector('h2') ? getComputedStyle(d.querySelector('h2')).fontSize : null,
      fields: [...d.querySelectorAll('input,textarea,select')].map((i) => ({ label: i.labels?.[0]?.textContent, tag: i.tagName, value: i.value, ...bx(i) })),
      buttons: [...d.querySelectorAll('button')].map((b) => ({ t: b.textContent.trim() || b.getAttribute('aria-label'), dis: b.disabled, ...bx(b) })),
      alerts: [...d.querySelectorAll('[role=alert]')].map((a) => a.textContent),
      text: d.innerText.replace(/\s+/g, ' ').slice(0, 400),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
const asks = async (page) => (await page.getByText('Yazdıqlarınız yadda saxlanmayıb').count()) > 0;
const step = async (name, fn) => { try { await fn(); } catch (e) { (r.errors ??= {})[name] = String(e).slice(0, 300); } };

for (const [w, h] of [[1280, 900], [390, 844]]) {
  const R = (r[w] = {});
  const page = await open(w, h);
  // B-1: licences row buttons.
  await step(`b1-${w}`, async () => {
    await spa(page, '/platform/licences');
    R.b1 = await page.evaluate(() => [...document.querySelectorAll('tbody tr')].map((tr) =>
      [...tr.querySelectorAll('button')].map((b) => { const x = b.getBoundingClientRect(); return `${b.textContent} ${Math.round(x.width)}x${Math.round(x.height)}`; })));
    R.b1coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
    R.b1pager = await page.getByRole('button', { name: /Növbəti/ }).count();
  });
  // A-6: profile licence tab actions.
  await step(`a6-${w}`, async () => {
    await spa(page, '/platform/customers/org-1');
    await page.getByRole('tab', { name: 'Lisenziya' }).click();
    await wait(900);
    R.a6 = {
      record: await box(page.getByRole('button', { name: 'Ödəniş qeyd et' }).first()),
      limit: await box(page.getByRole('button', { name: 'Limiti dəyiş' }).first()),
      heading: await box(page.getByRole('heading', { name: 'Ödənişlər' }).first()),
      overflow: await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    };
    await page.screenshot({ path: file(`a6-${w}.png`) });
  });
  // A-4: void confirm.
  await step(`a4-${w}`, async () => {
    await page.getByRole('button', { name: 'Ləğv et' }).first().click();
    await wait(500);
    R.a4 = { open: await dlg(page) };
    await page.keyboard.press('Escape');
    await wait(400);
    R.a4.escEmpty = { dialogs: await page.locator('[role=dialog],[role=alertdialog]').count(), asks: await asks(page) };
    await page.getByRole('button', { name: 'Ləğv et' }).first().click();
    await wait(500);
    const d = page.getByRole('dialog').last();
    await d.locator('textarea, input').first().fill('Səhv köçürmə');
    await page.keyboard.press('Escape');
    await wait(400);
    R.a4.escTyped = { asks: await asks(page), dialogs: await page.locator('[role=dialog],[role=alertdialog]').count() };
    await page.screenshot({ path: file(`a4-ask-${w}.png`) });
  });
  await page.context().close();

  // A-5: farm limit stepper (fresh mock).
  const p2 = await open(w, h);
  await step(`a5-${w}`, async () => {
    await spa(p2, '/platform/customers/org-1');
    await p2.getByRole('tab', { name: 'Lisenziya' }).click();
    await wait(900);
    await p2.getByRole('button', { name: 'Limiti dəyiş' }).first().click();
    await wait(500);
    const d = p2.getByRole('dialog').last();
    const input = d.getByLabel(/Bağ limiti/);
    const dec = d.getByRole('button', { name: 'Limiti azalt' });
    const inc = d.getByRole('button', { name: 'Limiti artır' });
    const st = async () => ({ v: await input.inputValue(), decDis: await dec.isDisabled(), incDis: await inc.isDisabled() });
    R.a5 = { open: await dlg(p2), start: await st(), dec: await box(dec), inc: await box(inc), input: await box(input) };
    const seq = [];
    for (let i = 0; i < 6; i++) { if (await dec.isDisabled()) break; await dec.click(); seq.push(await st()); }
    R.a5.downSeq = seq;
    await input.fill('98');
    await inc.click();
    R.a5.after98plus = await st();
    await input.fill('7');
    R.a5.typed7 = await st();
    await inc.click();
    R.a5.typed7plus = await st();
    await input.fill('');
    R.a5.emptyState = await st();
    await inc.click();
    R.a5.emptyPlus = await st();
    // 422 R-51: below the active farms by typing.
    await input.fill('1');
    await d.getByLabel(/Səbəb/).fill('Limit azaldılır');
    await p2.evaluate(() => { window.__calls.length = 0; });
    await d.getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(1200);
    R.a5.save1 = { calls: await p2.evaluate(() => window.__calls.filter((c) => c.method !== 'GET')), dlg: await dlg(p2) };
    // Save a stepped value.
    await input.fill('5');
    await inc.click();
    await p2.evaluate(() => { window.__calls.length = 0; });
    await d.getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(1500);
    R.a5.save6 = { calls: await p2.evaluate(() => window.__calls.filter((c) => c.method !== 'GET')), dialogs: await p2.locator('[role=dialog]').count() };
  });
  await p2.context().close();

  // B-5: licences with no customers; customers search with no match.
  const p3 = await open(w, h, { emptyList: true });
  await step(`b5-${w}`, async () => {
    await spa(p3, '/platform/licences');
    await wait(800);
    R.b5empty = {
      text: await p3.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ').slice(0, 500)),
      pagerButtons: await p3.getByRole('button', { name: /Növbəti|Əvvəlki/ }).count(),
    };
    await p3.screenshot({ path: file(`b5-empty-${w}.png`) });
  });
  await p3.context().close();
  const p4 = await open(w, h);
  await step(`b5s-${w}`, async () => {
    await spa(p4, '/platform/customers');
    await wait(800);
    await p4.getByPlaceholder(/Ad, sahib, rayon/).fill('zzzz-yoxdur');
    await wait(1500);
    R.b5search = await p4.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ').slice(0, 500));
    R.b5searchHasFilterText = await p4.getByText('Süzgəcə uyğun müştəri yoxdur.').count();
  });
  // B-3: customers CSV order for two sorts (1280 only).
  if (w === 1280) {
    await step('b3', async () => {
      await p4.getByPlaceholder(/Ad, sahib, rayon/).fill('');
      await wait(1200);
      R.b3 = {};
      for (const sort of ['name', 'paidUntil', 'sales']) {
        await p4.getByLabel('Sıralama').selectOption(sort);
        await wait(1500);
        const table = await p4.evaluate(() => [...document.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('a')?.textContent ?? tr.children[0]?.textContent));
        const dl = p4.waitForEvent('download');
        await p4.getByRole('button', { name: /CSV/ }).click();
        const d = await dl;
        await d.saveAs(file(`csv-${sort}.csv`));
        const csv = readFileSync(file(`csv-${sort}.csv`), 'utf8');
        R.b3[sort] = { table, csvName: d.suggestedFilename(), csv: csv.split(/\r?\n/).filter(Boolean) };
      }
    });
  }
  await p4.context().close();

  // Two other confirm dialogs (default frame): registry party deactivate and delete.
  const p5 = await open(w, h, { farm: true });
  await step(`other-${w}`, async () => {
    await spa(p5, '/registry/customers');
    await wait(1500);
    R.other = {};
    const sw = p5.getByRole('switch').first();
    if (await sw.count()) {
      await sw.click();
      await wait(500);
      R.other.deactivate = await dlg(p5);
      await p5.keyboard.press('Escape');
      await wait(400);
      R.other.deactivateAfterEsc = await p5.locator('[role=dialog],[role=alertdialog]').count();
    }
    const del = p5.locator('main button[aria-label*="Sil"], main button[title*="Sil"]').first();
    R.other.delCount = await p5.locator('main button[aria-label*="Sil"], main button[title*="Sil"]').count();
    if (R.other.delCount) {
      await del.click();
      await wait(1200);
      R.other.del = await dlg(p5);
      await p5.getByRole('dialog').last().getByRole('button', { name: /Ləğv et|Bağla|İmtina/ }).first().click();
      await wait(400);
      R.other.delAfterCancel = await p5.locator('[role=dialog],[role=alertdialog]').count();
    }
    await p5.screenshot({ path: file(`other-${w}.png`) });
  });
  await p5.context().close();
}
await browser.close();
writeFileSync(file('ui-fixes.json'), JSON.stringify(r, null, 2));
console.log('written out/ui-fixes.json', Object.keys(r.errors ?? {}));
