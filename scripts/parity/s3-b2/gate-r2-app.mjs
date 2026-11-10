// S3 B2 gate round 2, app side (dev server 5173, MSW): re-checks the round 1 fixes with snapshots (no auto-wait):
// G-3 the ÖD strip while the summary or the book is slow (chip switch, search), G-4 a failed summary (block, retry,
// chip switch away), G-1 the salary row of a reader without «Təsdiqlə» (geometry, focusables), G-6 the voided receipt
// detail amount (in and out), G-7 the en strings live.
// Usage: node scripts/parity/s3-b2/gate-r2-app.mjs [width] [part: strip|error|roles|detail|en|all]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const browser = await chromium.launch();

async function open(email = 'sahib@shoomla.az', lang = null) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    window.__g = { rules: [], seen: [] };
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method) ?? 'GET').toUpperCase();
      window.__g.seen.push(`${method} ${url.replace(location.origin, '')}`);
      for (const r of window.__g.rules) {
        if (url.includes(r.match) && !(r.not && url.includes(r.not)) && (!r.method || r.method === method)) {
          if (r.delay) await new Promise((res) => setTimeout(res, r.delay));
          if (r.fail) return new Response('{"code":"INTERNAL","message":"gate"}', { status: r.fail, headers: { 'content-type': 'application/json' } });
        }
      }
      return original(input, init);
    };
  });
  const p = await context.newPage();
  await p.goto('http://localhost:5173/finance?tab=cash');
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  if (lang) {
    await p.evaluate((l) => localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: l }, version: 1 })), lang);
    await p.reload();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(1500);
  }
  return p;
}
const rules = (p, r) => p.evaluate((r) => { window.__g.rules = r; }, r);
// Snapshot, never waits: the strip text, the table opacity and top, the error block.
const snap = (p) =>
  p.evaluate(() => {
    const s = [...document.querySelectorAll('main p span')].find((e) => /^(Cəmi (alınan|verilən)|Total (received|paid)):/.test(e.innerText.trim()));
    const wrap = document.querySelector('main table')?.parentElement;
    const err = [...document.querySelectorAll('main *')].filter((e) => e.children.length === 0 && /^Xəta baş verdi/.test((e.textContent || "").trim()));
    return {
      strip: s ? s.innerText.trim() : null,
      rows: document.querySelectorAll('main tbody tr').length,
      tableOpacity: wrap ? getComputedStyle(wrap).opacity : null,
      tableTop: wrap ? Math.round(wrap.getBoundingClientRect().top + window.scrollY) : null,
      errors: err.length,
    };
  });
const chip = (p, name) => p.getByRole('button', { name, exact: true }).click();

if (part === 'strip' || part === 'all') {
  const p = await open();
  await chip(p, 'ÖD — alınan'); await p.waitForTimeout(900);
  show('in loaded', await snap(p));
  // Slow summary, chip switch in → out.
  await rules(p, [{ match: 'cashbook/summary', method: 'GET', delay: 1500 }]);
  await chip(p, 'ÖD — verilən');
  for (const ms of [50, 400, 1200, 2200]) {
    await p.waitForTimeout(ms === 50 ? 50 : ms - [50, 400, 1200, 2200][[50, 400, 1200, 2200].indexOf(ms) - 1]);
    show(`switch in→out, summary slow, t=${ms}ms`, await snap(p));
  }
  // Slow summary, search.
  const search = p.getByPlaceholder('hərəkətlərdə axtar…');
  await search.fill('ÖD-00');
  for (const ms of [200, 600, 1200, 2400]) {
    await p.waitForTimeout(ms === 200 ? 200 : ms - [200, 600, 1200, 2400][[200, 600, 1200, 2400].indexOf(ms) - 1]);
    show(`search «ÖD-00», summary slow, t=${ms}ms`, await snap(p));
  }
  await search.fill(''); await p.waitForTimeout(2500);
  // Slow book, fast summary: chip switch out → in.
  await rules(p, [{ match: 'accounts/cashbook', not: 'summary', method: 'GET', delay: 1500 }]);
  await chip(p, 'ÖD — alınan');
  for (const ms of [100, 600, 2200]) {
    await p.waitForTimeout(ms === 100 ? 100 : ms - [100, 600, 2200][[100, 600, 2200].indexOf(ms) - 1]);
    show(`switch out→in, book slow, t=${ms}ms`, await snap(p));
  }
  await p.context().close();
}

if (part === 'error' || part === 'all') {
  const p = await open();
  await chip(p, 'ÖD — alınan'); await p.waitForTimeout(900);
  await rules(p, [{ match: 'cashbook/summary', method: 'GET', fail: 500 }]);
  await chip(p, 'ÖD — verilən');
  for (const ms of [100, 600, 1500]) {
    await p.waitForTimeout(ms === 100 ? 100 : ms - [100, 600, 1500][[100, 600, 1500].indexOf(ms) - 1]);
    show(`summary 500, t=${ms}ms`, await snap(p));
  }
  const block = await p.evaluate(() => {
    const t = [...document.querySelectorAll('main *')].find((e) => e.children.length === 0 && /^Xəta baş verdi/.test((e.textContent || "").trim()));
    let box = t;
    while (box && box.parentElement && !/rounded|border/.test(box.className) && box.getBoundingClientRect().height < 60) box = box.parentElement;
    const r = box.getBoundingClientRect();
    const btn = [...document.querySelectorAll('main button')].find((b) => /Yenidən cəhd et/.test(b.innerText));
    const br = btn?.getBoundingClientRect();
    return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, x: Math.round(r.left), cls: box.className, btn: br && `${Math.round(br.width)}x${Math.round(br.height)}`, docW: document.documentElement.scrollWidth };
  });
  show('summary 500 block', block);
  // Retry with the request healthy again.
  await rules(p, []);
  await p.getByRole('button', { name: 'Yenidən cəhd et' }).click();
  await p.waitForTimeout(1200);
  show('after retry', await snap(p));
  // Fail again, then leave the ÖD chips.
  await rules(p, [{ match: 'cashbook/summary', method: 'GET', fail: 500 }]);
  await chip(p, 'ÖD — alınan'); await p.waitForTimeout(900);
  show('in, summary 500', await snap(p));
  await chip(p, 'Hamısı'); await p.waitForTimeout(900);
  show('Hamısı after summary 500', await snap(p));
  // Both requests fail.
  await rules(p, [{ match: 'accounts/cashbook', method: 'GET', fail: 500 }]);
  await chip(p, 'ÖD — verilən'); await p.waitForTimeout(400);
  await p.getByPlaceholder('hərəkətlərdə axtar…').fill('x1'); await p.waitForTimeout(1500);
  show('book + summary 500', await snap(p));
  await p.context().close();
}

if (part === 'roles' || part === 'all') {
  for (const who of ['sahib', 'muhasib', 'menecer', 'baxis']) {
    const p = await open(`${who}@shoomla.az`);
    const g = await p.evaluate(() => {
      const row = document.querySelector('[data-salary-group]');
      if (!row) return null;
      const r = row.getBoundingClientRect();
      const amt = [...row.querySelectorAll('span')].find((s) => /₼$/.test(s.innerText.trim()) && s.className.includes('tnum'));
      const ar = amt.getBoundingClientRect();
      return {
        row: `${Math.round(r.width)}x${Math.round(r.height)}`,
        amountRightGap: Math.round(r.right - ar.right),
        buttons: [...row.querySelectorAll('button')].map((b) => b.innerText.trim()),
        focusables: row.querySelectorAll('button, a, [tabindex]').length,
        docW: document.documentElement.scrollWidth,
      };
    });
    show(`row ${who}`, g);
    await p.context().close();
  }
}

if (part === 'detail' || part === 'all') {
  const p = await open();
  const amtOf = (d) => d.locator('.tnum').first().evaluate((e) => { const c = getComputedStyle(e); return `${e.innerText} ${c.fontSize}/${c.fontWeight} ${c.color} ${c.textDecorationLine}`; }).catch(() => null);
  // Void the in receipt ÖD-001, then its detail.
  await chip(p, 'ÖD — alınan'); await p.waitForTimeout(800);
  await p.getByRole('button', { name: /ÖD-001/ }).filter({ has: p.locator('svg') }).first().click(); await p.waitForTimeout(500);
  const vd = p.getByRole('dialog').last();
  const reason = vd.locator('textarea, input[type=text]').first();
  if (await reason.count()) await reason.fill('Gate R2');
  await vd.getByRole('button', { name: /Ləğv et/ }).last().click(); await p.waitForTimeout(1500);
  for (const doc of ['ÖD-001', 'ÖD-002']) {
    const row = p.locator('main tbody tr', { hasText: doc });
    if (!(await row.count())) { show(`detail ${doc}`, 'no row'); continue; }
    await row.first().locator('td').first().click(); await p.waitForTimeout(500);
    const d = p.getByRole('dialog').last();
    show(`detail ${doc}`, { amt: await amtOf(d), status: (await d.innerText()).includes('LƏĞV') });
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  }
  await chip(p, 'ÖD — verilən'); await p.waitForTimeout(800);
  for (const doc of ['ÖD-004', 'ÖD-003']) {
    await p.locator('main tbody tr', { hasText: doc }).first().locator('td').first().click(); await p.waitForTimeout(500);
    const d = p.getByRole('dialog').last();
    show(`detail ${doc}`, { amt: await amtOf(d), status: (await d.innerText()).includes('LƏĞV') });
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  }
  await p.context().close();
}

if (part === 'en' || part === 'all') {
  const p = await open('sahib@shoomla.az', 'en');
  show('en lang', await p.evaluate(() => document.documentElement.lang));
  show('en salary row', await p.locator('[data-salary-group]').allInnerTexts().then((a) => a.map((t) => t.replace(/\s*\n+\s*/g, ' | '))));
  await chip(p, 'Receipts — in'); await p.waitForTimeout(900);
  show('en strip', (await snap(p)).strip);
  await p.getByPlaceholder('search movements…').fill('ÖD-001'); await p.waitForTimeout(1200);
  show('en strip ÖD-001', (await snap(p)).strip);
  await p.getByPlaceholder('search movements…').fill('zzzz'); await p.waitForTimeout(1200);
  show('en strip zzzz', (await snap(p)).strip);
  await p.getByPlaceholder('search movements…').fill(''); await p.waitForTimeout(800);
  await chip(p, 'Receipts — out'); await p.waitForTimeout(900);
  show('en strip out', (await snap(p)).strip);
  await p.locator('main tbody tr', { hasText: 'ÖD-004' }).first().locator('td').first().click(); await p.waitForTimeout(500);
  show('en void detail head', (await p.getByRole('dialog').last().innerText()).split('\n').filter(Boolean).slice(0, 4));
  await p.context().close();
}
await browser.close();
