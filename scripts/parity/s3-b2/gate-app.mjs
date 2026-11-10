// S3 B2 gate (round 1), app side (dev server 5173, MSW): roles, «Bütün bağlar», the salary row edges (Escape, outside
// click, double click, hover, save → leaves the list), the ÖD strip edges (search, 0 receipts, a slow and a failed
// summary request, chip switch while loading), «Bu gün» failed / empty, the movement detail of a void targeted receipt.
// Usage: node scripts/parity/s3-b2/gate-app.mjs [width] [part: roles|salary|strip|detail|all]
// MSW answers in the service worker, so page.route never sees a request: `window.__g` slows or fails it at `fetch`.
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const browser = await chromium.launch();

async function open(email = 'sahib@shoomla.az') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    // rules: [{ match, method, delay, fail }]
    // Rules survive a reload through sessionStorage (`__g_rules`), so a failing first load can be set up.
    window.__g = { rules: JSON.parse(sessionStorage.getItem('__g_rules') || '[]'), seen: [] };
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method) ?? 'GET').toUpperCase();
      window.__g.seen.push(`${method} ${url.replace(location.origin, '')}`);
      for (const r of window.__g.rules) {
        if (url.includes(r.match) && (!r.method || r.method === method)) {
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
  return p;
}
const rules = (p, r) => p.evaluate((r) => { window.__g.rules = r; }, r);
const lines = (loc) => loc.innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean)).catch(() => null);
const salRows = (p) => p.locator('[data-salary-group]').allInnerTexts().then((a) => a.map((t) => t.replace(/\s*\n+\s*/g, ' | ')));
const payCard = (p) => p.locator('section', { has: p.getByRole('heading', { name: 'Verəcəyik — bu gün' }) }).first();
const todayCard = (p) => p.getByRole('button', { name: /^Bu gün/ }).first().innerText().then((t) => t.replace(/\n/g, ' | ')).catch(() => null);
const strip = (p) => p.getByText(/^Cəmi (alınan|verilən):/).first().innerText().catch(() => null);
async function allFarms(p) {
  await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
  await p.waitForTimeout(400);
  await p.getByRole('option', { name: /Bütün bağlar/ }).or(p.getByRole('menuitemradio', { name: /Bütün bağlar/ })).or(p.getByText('Bütün bağlar', { exact: true })).first().click();
  await p.waitForTimeout(1200);
}

if (part === 'roles' || part === 'all') {
  for (const who of ['sahib', 'muhasib', 'menecer', 'baxis', 'aqronom', 'operator', 'yeni']) {
    const p = await open(`${who}@shoomla.az`);
    const kassa = await p.getByRole('heading', { name: 'Verəcəyik — bu gün' }).count();
    const out = { url: p.url().replace('http://localhost:5173', ''), kassa: kassa > 0 };
    if (kassa) {
      out.card = await todayCard(p);
      out.salary = await salRows(p);
      out.payCard = (await lines(payCard(p)))?.slice(0, 8);
      const approve = p.getByRole('button', { name: 'Təsdiqlə' });
      if (await approve.count()) {
        await approve.first().click();
        await p.waitForTimeout(1200);
        out.dialog = (await lines(p.getByRole('dialog').last()))?.slice(0, 22);
        out.dialogButtons = await p.getByRole('dialog').last().getByRole('button').evaluateAll((bs) => bs.map((b) => `${b.innerText.trim() || b.getAttribute('aria-label')}${b.disabled ? ' (disabled)' : ''}`));
      }
    }
    show(`roles ${who}`, out);
    await p.context().close();
  }
  const p = await open();
  await allFarms(p);
  show('all farms card', await todayCard(p));
  show('all farms salary', await salRows(p));
  show('all farms payCard', (await lines(payCard(p)))?.slice(0, 10));
  await p.getByRole('button', { name: 'Təsdiqlə' }).first().click(); await p.waitForTimeout(1200);
  const d = await lines(p.getByRole('dialog').last());
  show('all farms modal', d && { sub: d[1], staff: d.filter((t) => / · ödəniş: /.test(t)), footer: d.slice(-5) });
  await p.context().close();
}

if (part === 'salary' || part === 'all') {
  const p = await open();
  const approve = p.getByRole('button', { name: 'Təsdiqlə' }).first();
  const css = () => approve.evaluate((b) => { const c = getComputedStyle(b); return { filter: c.filter, cursor: c.cursor, bg: c.backgroundColor }; });
  show('hover before', await css());
  await approve.hover(); await p.waitForTimeout(250);
  show('hover on', await css());
  // Double click: one dialog.
  await approve.dblclick(); await p.waitForTimeout(1000);
  show('dblclick dialogs', await p.getByRole('dialog').count());
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  show('Escape keeps', await p.getByRole('dialog').count());
  await p.mouse.click(4, 4); await p.waitForTimeout(300);
  show('outside click keeps', await p.getByRole('dialog').count());
  const d = p.getByRole('dialog').last();
  show('dialog head', (await lines(d))?.slice(0, 6));
  show('month input', await d.locator('input[type=month]').inputValue().catch(() => null));
  // Save the month as «Veriləcək» for everybody? Use the dialog's own defaults and press its «Təsdiqlə».
  const persons = d.getByRole('combobox');
  show('person fields', await persons.count());
  const save = d.getByRole('button', { name: 'Təsdiqlə', exact: true });
  show('save state', await save.evaluate((b) => ({ disabled: b.disabled, text: b.innerText })).catch(() => null));
  // Fill «Tapşırıq verən» / «Ödəyən» if present (search selects): pick the first option each.
  for (let i = 0; i < (await persons.count()); i++) {
    await persons.nth(i).click(); await p.waitForTimeout(300);
    const opt = p.getByRole('option').first();
    if (await opt.count()) { await opt.click(); await p.waitForTimeout(300); }
  }
  await p.waitForTimeout(800);
  show('save state after persons', await save.evaluate((b) => ({ disabled: b.disabled, text: b.innerText })).catch(() => null));
  if (!(await save.isDisabled().catch(() => true))) {
    await save.click(); await p.waitForTimeout(1500);
    show('after save dialogs', await p.getByRole('dialog').count());
    show('after save toasts', await p.locator('[data-toast]').allInnerTexts().catch(() => []));
    show('after save salary rows', await salRows(p));
    show('after save card', await todayCard(p));
    show('after save payCard', (await lines(payCard(p)))?.slice(0, 6));
  }
  await p.context().close();

  // «Bu gün» request fails / slow.
  const q = await open();
  await q.evaluate(() => sessionStorage.setItem('__g_rules', JSON.stringify([{ match: 'balances/today', method: 'GET', fail: 500 }])));
  await q.reload(); await q.waitForTimeout(6000);
  show('today GET 500 rules', await q.evaluate(() => window.__g.rules.length));
  show('today GET 500', (await lines(q.locator('main')))?.filter((l) => /Bu gün|Verəcəyik|Alacağıq|xəta|Xəta|Yenidən|alınmadı|bilmədik/.test(l)).slice(0, 10));
  await q.context().close();
  // A targeted receipt voided through the app, then its detail (I-20).
  const v = await open();
  await v.getByRole('button', { name: 'ÖD — alınan', exact: true }).click(); await v.waitForTimeout(800);
  const x = v.getByRole('button', { name: /ÖD-001/ }).filter({ has: v.locator('svg') });
  show('void × for ÖD-001', await x.count());
  if (await x.count()) {
    await x.first().click(); await v.waitForTimeout(600);
    const d = v.getByRole('dialog').last();
    show('void dialog', (await lines(d))?.slice(0, 12));
    const reason = d.locator('textarea, input[type=text]').first();
    if (await reason.count()) await reason.fill('Gate yoxlama səbəbi');
    const confirm = d.getByRole('button', { name: /Ləğv et/ }).last();
    if (await confirm.count()) { await confirm.click(); await v.waitForTimeout(1500); }
    show('after void toasts', await v.locator('[data-toast]').allInnerTexts().catch(() => []));
    show('after void strip', await strip(v));
    await v.getByRole('button', { name: /ÖD-001/ }).first().click(); await v.waitForTimeout(600);
    show('void targeted detail', await lines(v.getByRole('dialog').last()));
  }
  await v.context().close();
}

if (part === 'strip' || part === 'all') {
  const p = await open();
  const chip = (name) => p.getByRole('button', { name, exact: true }).click();
  await chip('ÖD — alınan'); await p.waitForTimeout(800);
  show('in', await strip(p));
  const box = await p.getByText(/^Cəmi alınan:/).first().locator('..').evaluate((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), pad: c.padding, bg: c.backgroundColor, bb: `${c.borderBottomWidth} ${c.borderBottomColor}`, gap: c.gap, svg: getComputedStyle(e.querySelector('svg')).color + ' ' + Math.round(e.querySelector('svg').getBoundingClientRect().width) }; });
  show('in box', box);
  const search = p.getByPlaceholder('hərəkətlərdə axtar…');
  for (const v of ['ÖD-001', 'zzzz', '']) {
    await search.fill(v); await p.waitForTimeout(1000);
    show(`search «${v}»`, { strip: await strip(p), rows: await p.locator('main tbody tr').count(), empty: await p.getByText(/Hələ kassa hərəkəti yoxdur/).count() });
  }
  // Slow summary: switch alınan → verilən while the summary answer is held 2.5 s.
  await rules(p, [{ match: 'cashbook/summary', method: 'GET', delay: 2500 }]);
  await chip('ÖD — verilən'); await p.waitForTimeout(400);
  show('switch in→out, summary slow (0.4 s)', await strip(p));
  await p.waitForTimeout(2800);
  show('switch in→out, summary answered', await strip(p));
  await chip('Hamısı'); await p.waitForTimeout(500);
  show('Hamısı strip', await strip(p));
  await chip('ÖD — alınan'); await p.waitForTimeout(400);
  show('Hamısı→in, summary slow (0.4 s)', await strip(p));
  await p.waitForTimeout(2800);
  show('Hamısı→in answered', await strip(p));
  // Failed summary.
  await rules(p, [{ match: 'cashbook/summary', method: 'GET', fail: 500 }]);
  await chip('ÖD — verilən'); await p.waitForTimeout(400);
  await p.getByPlaceholder('hərəkətlərdə axtar…').fill('ÖD'); await p.waitForTimeout(3500);
  show('summary 500', { strip: await strip(p), errors: (await lines(p.locator('main')))?.filter((l) => /xəta|Xəta|Yenidən|alınmadı/.test(l)) });
  // Requests seen (no summary request outside the ÖD chips).
  await rules(p, []);
  await p.getByPlaceholder('hərəkətlərdə axtar…').fill(''); await p.waitForTimeout(600);
  await p.evaluate(() => { window.__g.seen = []; });
  for (const c of ['Hamısı', 'Satış', 'Köçürmə']) { await chip(c); await p.waitForTimeout(500); }
  show('summary requests on other chips', await p.evaluate(() => window.__g.seen.filter((s) => s.includes('summary'))));
  // Double click a chip.
  await p.evaluate(() => { window.__g.seen = []; });
  await p.getByRole('button', { name: 'ÖD — alınan', exact: true }).dblclick(); await p.waitForTimeout(800);
  show('dblclick chip summary requests', await p.evaluate(() => window.__g.seen.filter((s) => s.includes('summary'))));
  show('dblclick chip strip', await strip(p));
  await p.context().close();
  // Empty orchard.
  const y = await open('yeni@shoomla.az');
  show('yeni payCard', (await lines(payCard(y)))?.slice(0, 6));
  if (await y.getByRole('button', { name: 'ÖD — alınan', exact: true }).count()) {
    await y.getByRole('button', { name: 'ÖD — alınan', exact: true }).click(); await y.waitForTimeout(900);
    show('yeni ÖD strip', { strip: await strip(y), empty: await y.getByText(/Hələ kassa hərəkəti yoxdur/).count() });
  }
  await y.context().close();
  // Baxış: the strip and the detail.
  const b = await open('baxis@shoomla.az');
  if (await b.getByRole('button', { name: 'ÖD — alınan', exact: true }).count()) {
    await b.getByRole('button', { name: 'ÖD — alınan', exact: true }).click(); await b.waitForTimeout(900);
    show('baxis strip', await strip(b));
  } else show('baxis strip', 'no chip');
  await b.context().close();
}

if (part === 'detail' || part === 'all') {
  const p = await open();
  await p.getByRole('button', { name: 'ÖD — verilən', exact: true }).click(); await p.waitForTimeout(800);
  const rows = p.locator('main tbody tr');
  const n = await rows.count();
  for (let i = 0; i < n; i++) {
    await rows.nth(i).locator('td').first().click(); await p.waitForTimeout(500);
    const d = p.getByRole('dialog').last();
    const box = await d.evaluate((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; }).catch(() => null);
    const amt = await d.locator('.tnum').first().evaluate((e) => { const c = getComputedStyle(e); return `${e.innerText} ${c.fontSize}/${c.fontWeight} ${c.color} ${c.textDecorationLine}`; }).catch(() => null);
    show(`detail out row ${i}`, { box, amt, lines: await lines(d) });
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    show(`detail out row ${i} after Escape`, await p.getByRole('dialog').count());
  }
  await p.context().close();
}
await browser.close();
