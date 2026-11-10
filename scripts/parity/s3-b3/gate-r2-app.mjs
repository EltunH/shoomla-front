// S3 B3 gate round 2 (app side, dev server 5173 + MSW): re-check of G-1 .. G-10 and of every control that reads the
// changed data / helpers: the Ziyan add dialog for each category and both material sources (stock read failing, the
// over rule on the stock source), the journal rows of every source (tree loss, disposal, manual, stock / field
// material, lot remainder) with their detail and delete dialogs, the detail's «Kvartal/cərgə detalına keç».
// Client-side navigation only (history.pushState + popstate): a reload resets the in-memory mock db.
// Usage: node scripts/parity/s3-b3/gate-r2-app.mjs [width] [part: all|rows|stockfail|over|fieldfail]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const browser = await chromium.launch();

async function login(email = 'sahib@shoomla.az', path = '/finance?tab=write-offs') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    window.__gate = { rules: [], hits: [] };
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method) ?? 'GET').toUpperCase();
      const rule = window.__gate.rules.find((r) => url.includes(r.match) && (!r.method || r.method === method));
      if (rule) {
        window.__gate.hits.push(`${method} ${url}`);
        if (rule.delay) await new Promise((r) => setTimeout(r, rule.delay));
        if (rule.fail) {
          return new Response(JSON.stringify({ error: { code: rule.code ?? 'INTERNAL', message: 'gate', requestId: 'gate' } }), {
            status: rule.fail,
            headers: { 'content-type': 'application/json' },
          });
        }
      }
      return original(input, init);
    };
  });
  const p = await context.newPage();
  await p.goto(`http://localhost:5173${path}`);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  return p;
}
const go = async (p, path) => {
  await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await p.waitForTimeout(1500);
};
const gate = (p, rules) => p.evaluate((rules) => { window.__gate.rules = rules; window.__gate.hits = []; }, rules);
const dialog = (p) => p.getByRole('dialog', { name: 'Ziyan qeydi' });
const top = (p) => p.locator('[role=dialog], [role=alertdialog]').last();
const lines = async (loc) => (await loc.innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
const box = (loc) =>
  loc.evaluate((d) => {
    const r = d.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), docScroll: document.documentElement.scrollWidth, inner: innerWidth };
  });
const choose = async (p, name, option) => {
  await dialog(p).getByRole('combobox', { name }).click();
  await p.waitForTimeout(300);
  await p.getByRole('option', { name: option }).first().click();
  await p.waitForTimeout(700);
};
const options = async (p, name) => {
  await dialog(p).getByRole('combobox', { name }).click();
  await p.waitForTimeout(400);
  const all = await p.getByRole('listbox').last().getByRole('option').allInnerTexts().catch(() => []);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  return all;
};
async function openAdd(p, category) {
  await p.getByRole('button', { name: 'Yeni qeyd' }).click();
  await p.waitForTimeout(500);
  await dialog(p).getByRole('combobox', { name: 'Kateqoriya' }).selectOption(category);
  await p.waitForTimeout(400);
}
const fill = async (p, name, v) => {
  const i = dialog(p).getByRole('textbox', { name });
  await i.fill(v);
  await i.press('Tab');
  await p.waitForTimeout(900);
};
const saveBtn = (p) =>
  dialog(p).getByRole('button', { name: 'Qeyd et' }).evaluate((b) => `${b.disabled ? 'disabled' : 'enabled'} ${getComputedStyle(b).backgroundColor}`);
const notes = (p) =>
  dialog(p).evaluate((d) =>
    [...d.querySelectorAll('p, [role=alert]')]
      .filter((e) => e.offsetParent && /^(Bu kvartalda|Bu bağın anbarında|Qalıqdan|Dəyər partiya|Partiya qiymətsiz|Xəta|Sorğu|Bağlantı|Server)/.test(e.innerText.trim()))
      .map((e) => e.innerText.trim().replace(/\n/g, ' / ').slice(0, 160)),
  );
async function save(p) {
  const b = dialog(p).getByRole('button', { name: 'Qeyd et' });
  show('  save state', await saveBtn(p));
  await b.click();
  await p.waitForTimeout(1500);
  show('  toasts / open', [await p.locator('[data-toast]').allInnerTexts().catch(() => []), await dialog(p).count()]);
  await p.locator('[data-toast] button').first().click().catch(() => {});
}

/** One journal row: its text, the detail (lines + buttons) and the delete dialog (cancelled). */
async function rowCheck(p, tag, object, { goTo = false, del = false, nth = 0 } = {}) {
  const open = p.getByRole('button', { name: `${object} — ətraflı`, exact: true });
  const n = await open.count();
  if (n <= nth) return show(`${tag} row`, `not found: ${object}`);
  show(`${tag} row`, (await open.nth(nth).locator('xpath=..').innerText()).replace(/\n/g, ' | '));
  await open.nth(nth).click();
  await p.waitForTimeout(500);
  const det = top(p);
  show(`${tag} detail`, await lines(det));
  show(`${tag} detail buttons`, await det.getByRole('button').allInnerTexts());
  if (width < 600) show(`${tag} detail box`, await box(det));
  const goBtn = det.getByRole('button', { name: 'Kvartal/cərgə detalına keç' });
  if (goTo && (await goBtn.count())) {
    show(`${tag} go style`, await goBtn.evaluate((b) => { const c = getComputedStyle(b); return `${c.backgroundColor} ${c.color} ${c.borderColor}`; }));
    await goBtn.click();
    await p.waitForTimeout(1500);
    show(`${tag} go → url`, p.url().replace('http://localhost:5173', ''));
    show(`${tag} go → main`, (await lines(p.locator('main'))).filter((x) => /kvartal|Kvartal 1/i.test(x)).slice(0, 8));
    show(`${tag} go → dialogs`, await p.locator('[role=dialog]').evaluateAll((ds) => ds.map((d) => d.innerText.split('\n').slice(0, 4).join(' / '))));
    show(`${tag} go → h1/h2`, await p.locator('h1, h2').allInnerTexts());
    await go(p, '/finance?tab=write-offs');
  } else {
    await det.getByRole('button', { name: 'Bağla' }).last().click();
    await p.waitForTimeout(300);
  }
  const delBtn = p.getByRole('button', { name: `${object} — sil`, exact: true });
  show(`${tag} delete buttons`, await delBtn.count());
  if ((await delBtn.count()) > nth) {
    await delBtn.nth(nth).click();
    await p.waitForTimeout(400);
    const d = top(p);
    show(`${tag} delete dialog`, await lines(d));
    if (width < 600) show(`${tag} delete box`, await box(d));
    if (del) {
      await d.getByRole('button', { name: 'Sil' }).click();
      await p.waitForTimeout(1200);
      show(`${tag} deleted: toasts / row left`, [await p.locator('[data-toast]').allInnerTexts().catch(() => []), await open.count()]);
    } else {
      await d.getByRole('button', { name: /^(Ləğv et|İmtina)$/ }).click();
      await p.waitForTimeout(300);
    }
  }
}

if (part === 'all' || part === 'rows') {
  const p = await login();
  // Lot remainder row: close the first open lot (Sahib), then back to Ziyan.
  await go(p, '/finance?tab=storage-lots');
  const lotLines = await lines(p.locator('main'));
  show('L0 lots page', lotLines.filter((x) => /^LT-|Yekun|Açıq/.test(x)).slice(0, 8));
  await p.getByText(/^LT-001/).first().click().catch((e) => show('L0 err', String(e).slice(0, 100)));
  await p.waitForTimeout(800);
  const closeBtn = p.getByRole('button', { name: 'Yekunlaşdır' });
  show('L1 close buttons', await closeBtn.count());
  if (await closeBtn.count()) {
    await closeBtn.first().click();
    await p.waitForTimeout(500);
    show('L1 confirm', (await lines(top(p))).slice(0, 4));
    await top(p).getByRole('button', { name: 'Yekunlaşdır' }).click();
    await p.waitForTimeout(1500);
    show('L1 toasts', await p.locator('[data-toast]').allInnerTexts().catch(() => []));
  }
  await go(p, '/finance?tab=write-offs');

  // A stock loss with a changed description.
  await openAdd(p, 'MATERIAL');
  const stockOpts = await options(p, /^Material/);
  show('A1 stock options', stockOpts);
  await choose(p, /^Material/, /^Parsinka/);
  await fill(p, /^Nə zərər gördü/, 'Stolba qırıldı');
  await fill(p, /^Miqdar/, '2');
  await save(p);
  // Produce with a kvartal.
  await openAdd(p, 'PRODUCE');
  await choose(p, /^Kvartal/, /^Alma bağı · 1-ci/);
  await fill(p, /^Nə zərər gördü/, 'Dolu vurdu');
  await fill(p, /^Miqdar/, '10');
  await fill(p, /^Vahid/, 'kq');
  await save(p);
  // Machinery: the first machine of the registry.
  await openAdd(p, 'MACHINERY');
  await dialog(p).getByRole('combobox', { name: /^Texnika/ }).selectOption({ index: 1 });
  await p.waitForTimeout(500);
  const machDesc = await dialog(p).getByRole('textbox', { name: /^Nə zərər gördü/ }).inputValue();
  show('A3 machine description', machDesc);
  await save(p);
  // Other, no kvartal.
  await openAdd(p, 'OTHER');
  await fill(p, /^Nə zərər gördü/, 'Hasar uçdu');
  await save(p);
  // Field loss with a changed description.
  await openAdd(p, 'MATERIAL');
  await choose(p, /^Kvartal/, /^Alma bağı · 1-ci/);
  await choose(p, /^Material/, /^Tros/);
  await fill(p, /^Nə zərər gördü/, 'Tros qırıldı');
  await fill(p, /^Miqdar/, '2,5');
  await save(p);

  show('J0 journal', (await lines(p.locator('main'))).filter((x) => /—|qeyd/.test(x)).slice(0, 40));
  await rowCheck(p, 'T tree', 'Fuji — Alma bağı · Kvartal 1 · cərgə 60–62', { goTo: true });
  await rowCheck(p, 'D disposal', 'Parsinka (stolba)', { nth: 1 });
  await rowCheck(p, 'M stock', 'Parsinka (stolba)');
  await rowCheck(p, 'P produce', 'Dolu vurdu — Kvartal 1', { goTo: true });
  await rowCheck(p, 'X machine', machDesc.split(' — ')[0]);
  await rowCheck(p, 'O other', 'Hasar uçdu');
  await rowCheck(p, 'L lot', 'Lot qalığı — LT-001 Alma (Golden 300 kq)');
  await rowCheck(p, 'F field', 'Tros — Alma bağı · 1-ci kvartal', { goTo: true });
  // Delete the field row for real: the field quantity stays (P:13887 «Silmək stoku GERİ QAYTARMIR»).
  await rowCheck(p, 'F2 field', 'Tros — Alma bağı · 1-ci kvartal', { del: true });
  await openAdd(p, 'MATERIAL');
  await choose(p, /^Kvartal/, /^Alma bağı · 1-ci/);
  show('F3 field options after the delete', await options(p, /^Material/));
  await dialog(p).getByRole('button', { name: 'İmtina' }).click();
  await p.context().close();
}

if (part === 'all' || part === 'stockfail') {
  const p = await login();
  await gate(p, [{ match: '/materials/stock', fail: 500 }]);
  await openAdd(p, 'MATERIAL');
  await p.waitForTimeout(2500);
  show('SF1 stock read 500: notes', await notes(p));
  show('SF1 retry buttons', await dialog(p).getByRole('button', { name: 'Yenidən cəhd et' }).count());
  show('SF1 options', await options(p, /^Material/));
  show('SF1 hits', (await p.evaluate(() => window.__gate.hits)).length);
  await p.context().close();
}

if (part === 'all' || part === 'over') {
  const p = await login();
  await openAdd(p, 'MATERIAL');
  const opts = await options(p, /^Material/);
  show('O0 stock options', opts);
  await choose(p, /^Material/, /^Parsinka/);
  const m = /anbarda ([\d\s ,]+)/.exec(opts.find((o) => /^Parsinka/.test(o)) ?? '');
  const have = m ? m[1].replace(/[\s ]/g, '') : '0';
  for (const extra of ['', ',004', ',005', ',01']) {
    const v = extra ? `${have}${extra}` : have;
    await fill(p, /^Miqdar/, v);
    show(`O1 qty «${v}»`, { notes: await notes(p), save: await saveBtn(p) });
  }
  await p.context().close();
}

if (part === 'all' || part === 'fieldfail') {
  const p = await login();
  await gate(p, [{ match: '/field-materials', fail: 500 }]);
  await openAdd(p, 'MATERIAL');
  await choose(p, /^Kvartal/, /^Alma bağı · 1-ci/);
  await p.waitForTimeout(1500);
  const alert = dialog(p).getByRole('alert');
  show('FF1 alerts', await alert.allInnerTexts());
  show('FF1 alert box', await alert.first().evaluate((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return `${Math.round(r.width)}x${Math.round(r.height)} pad ${c.padding} bg ${c.backgroundColor}`; }).catch(() => null));
  show('FF1 dialog box', await box(dialog(p)));
  show('FF1 save', await saveBtn(p));
  await gate(p, []);
  await dialog(p).getByRole('button', { name: 'Yenidən cəhd et' }).click();
  await p.waitForTimeout(1200);
  show('FF2 after retry: alerts / options', [await alert.count(), await options(p, /^Material/)]);
  await p.context().close();
}
await browser.close();
