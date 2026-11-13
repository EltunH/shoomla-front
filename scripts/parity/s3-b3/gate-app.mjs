// S3 B3 gate round 1 (app side, dev server 5173 + MSW): Ziyan «Material» with a kvartal — the same edge set as
// gate-proto.mjs, plus failed / slow requests (fetch gate: MSW answers in the service worker, page.route never sees
// it), double click, roles, and the effect on the Materials «Yararsız» list.
// Usage: node scripts/parity/s3-b3/gate-app.mjs [width] [part: all|edge|save|fail|roles]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const browser = await chromium.launch();

async function login(email = 'sahib@shoomla.az', path = '/finance?tab=write-offs') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  // window.__gate = { match: substring, method, delay, fail } slows or fails matching requests at `fetch`.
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
const gate = (p, rules) => p.evaluate((rules) => { window.__gate.rules = rules; window.__gate.hits = []; }, rules);
const hits = (p) => p.evaluate(() => window.__gate.hits);
const dialog = (p) => p.getByRole('dialog', { name: 'Ziyan qeydi' });
const notes = (p) =>
  dialog(p).evaluate((d) =>
    [...d.querySelectorAll('p, [role=alert], [class*="Callout"], div')]
      .filter((e) => e.offsetParent && e.children.length === 0 && /^(Bu kvartalda qeydli|Bu bağın anbarında|Yadda saxlayanda|Qalıqdan|Dəyər partiya|Partiya qiymətsiz|Miqdar və ya|Sorğu|Xəta|Bağlantı|Server|Gözlənilməz|Bir şey)/.test(e.innerText.trim()))
      .map((e) => { const c = getComputedStyle(e); return `${e.innerText.trim().slice(0, 140)} | ${c.fontSize} ${c.fontWeight} ${c.color}`; }),
  );
const label = (p) => dialog(p).locator('label').filter({ hasText: /^Material/ }).innerText().catch(() => null);
const saveBtn = (p) =>
  dialog(p).getByRole('button', { name: 'Qeyd et' }).evaluate((b) => { const c = getComputedStyle(b); return `${b.disabled ? 'disabled' : 'enabled'} ${c.backgroundColor} ${c.cursor}${b.getAttribute('aria-busy') === 'true' ? ' busy' : ''}`; });
const inputs = (p) =>
  dialog(p).evaluate((d) => [...d.querySelectorAll('input, select')].filter((i) => i.offsetParent).map((i) => `${i.tagName === 'SELECT' ? 'select' : i.type}=${i.value}${i.disabled ? ' (disabled)' : ''}`));
const options = async (p, name) => {
  await dialog(p).getByRole('combobox', { name }).click();
  await p.waitForTimeout(400);
  const all = await p.getByRole('listbox').last().getByRole('option').allInnerTexts().catch(() => []);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  return all;
};
const choose = async (p, name, option) => {
  await dialog(p).getByRole('combobox', { name }).click();
  await p.waitForTimeout(300);
  await p.getByRole('option', { name: option }).first().click();
  await p.waitForTimeout(600);
};
async function openAdd(p) {
  await p.getByRole('button', { name: 'Yeni qeyd' }).click();
  await p.waitForTimeout(500);
  await dialog(p).getByRole('combobox', { name: 'Kateqoriya' }).selectOption('MATERIAL');
  await p.waitForTimeout(400);
}
async function typeQty(p, v) {
  const q = dialog(p).getByRole('textbox', { name: /^Miqdar/ });
  await q.fill(v);
  await q.press('Tab');
  await p.waitForTimeout(900);
}
const KV = /^Alma bağı · 1-ci/;

if (part === 'all' || part === 'edge') {
  const p = await login();
  await openAdd(p);
  await choose(p, /^Kvartal/, KV);
  show('E0 label', await label(p));
  show('E0 options', await options(p, /^Material/));
  await choose(p, /^Material/, /^Tros/);
  show('E1 picked', await inputs(p));
  show('E1 box', await dialog(p).evaluate((d) => {
    const r = d.getBoundingClientRect();
    const l = [...d.querySelectorAll('label')].find((x) => /^Material/.test(x.innerText.trim()));
    const lr = l?.getBoundingClientRect();
    return { card: `${Math.round(r.width)}x${Math.round(r.height)}`, docScroll: document.documentElement.scrollWidth, label: lr && `${Math.round(lr.width)}x${Math.round(lr.height)}`, labelFont: l && getComputedStyle(l).fontSize };
  }));
  for (const v of ['', '0', '-3', 'abc', '2,5', '2.5', '0,001', '1200', '1200,004', '1200,01', '1201', '99999999']) {
    await typeQty(p, v);
    show(`E2 qty «${v}»`, { notes: (await notes(p)).filter((n) => !/^Yadda/.test(n)), save: await saveBtn(p) });
  }
  await typeQty(p, '5');
  await typeQty(p, '5');
  show('E3 qty 5 twice', { notes: (await notes(p)).filter((n) => !/^Yadda/.test(n)), save: await saveBtn(p) });
  await choose(p, /^Material/, /^Məftil/);
  await typeQty(p, '5');
  show('E4 Məftil 5', { f: await inputs(p), notes: (await notes(p)).filter((n) => !/^Yadda/.test(n)), save: await saveBtn(p) });
  // Material × (the second clear button of the dialog belongs to the material picker).
  const clears = dialog(p).getByRole('button', { name: 'Təmizlə' });
  show('E5 clear buttons', await clears.count());
  await clears.last().click();
  await p.waitForTimeout(500);
  show('E5 material cleared', { f: await inputs(p), notes: (await notes(p)).filter((n) => !/^Yadda/.test(n)), save: await saveBtn(p) });
  await choose(p, /^Material/, /^Tros/);
  await typeQty(p, '5');
  await clears.first().click();
  await p.waitForTimeout(600);
  show('E6 kvartal cleared', { label: await label(p), f: await inputs(p), notes: await notes(p), save: await saveBtn(p) });
  await choose(p, /^Kvartal/, KV);
  show('E7 kvartal back', { label: await label(p), f: await inputs(p), save: await saveBtn(p) });
  await choose(p, /^Material/, /^Tros/);
  await typeQty(p, '5');
  await choose(p, /^Kvartal/, /^Alma bağı · 2-ci/);
  show('E8 kvartal 2', { label: await label(p), f: await inputs(p), notes: await notes(p), save: await saveBtn(p) });
  await choose(p, /^Kvartal/, KV);
  await choose(p, /^Material/, /^Tros/);
  await dialog(p).getByRole('combobox', { name: 'Bağ', exact: true }).selectOption({ index: 1 });
  await p.waitForTimeout(600);
  show('E9 farm changed', { label: await label(p), f: await inputs(p), notes: await notes(p), save: await saveBtn(p) });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('E10 after Escape open', await dialog(p).count());
  if (await dialog(p).count()) {
    await p.mouse.click(5, 5);
    await p.waitForTimeout(300);
    show('E10 after outside click open', await dialog(p).count());
  }
  await p.context().close();
}

if (part === 'all' || part === 'save') {
  const p = await login();
  await openAdd(p);
  await choose(p, /^Kvartal/, KV);
  await choose(p, /^Material/, /^Tros/);
  await typeQty(p, '5');
  await dialog(p).getByRole('textbox', { name: /^Səbəb/ }).fill('Sel');
  // Slow the POST so the busy state can be read, then double click.
  await gate(p, [{ match: '/finance/write-offs', method: 'POST', delay: 1500 }]);
  await dialog(p).getByRole('button', { name: 'Qeyd et' }).dblclick();
  await p.waitForTimeout(200);
  show('S0 busy', await saveBtn(p).catch(() => 'gone'));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  show('S0 Escape while busy: open', await dialog(p).count());
  await p.waitForTimeout(4000);
  show('S1 posts', (await hits(p)).filter((h) => h.startsWith('POST') && !h.includes('preview')));
  show('S1 toasts / open', [await p.locator('[data-toast]').allInnerTexts().catch(() => []), await dialog(p).count()]);
  await gate(p, []);
  const rows = p.getByRole('button', { name: /Tros — Alma bağı · 1-ci kvartal/ });
  show('S2 Tros rows', await rows.count());
  show('S2 row', (await rows.first().locator('xpath=..').innerText().catch(() => '')).replace(/\n/g, ' | '));
  await rows.first().click();
  await p.waitForTimeout(500);
  show('S3 detail', (await p.getByRole('dialog').last().innerText()).split('\n').filter(Boolean));
  show('S3 detail buttons', await p.getByRole('dialog').last().getByRole('button').allInnerTexts());
  await p.getByRole('dialog').last().getByRole('button', { name: 'Bağla' }).last().click();
  await p.waitForTimeout(300);
  const del = rows.first().locator('xpath=..').getByRole('button', { name: /Sil|sil/ });
  show('S4 delete buttons', await del.count());
  if (await del.count()) {
    await del.first().click();
    await p.waitForTimeout(400);
    show('S4 delete dialog', (await p.getByRole('alertdialog').or(p.getByRole('dialog')).last().innerText()).split('\n').filter(Boolean));
    await p.getByRole('button', { name: /^(İmtina|Ləğv et)$/ }).last().click();
    await p.waitForTimeout(300);
  }
  // The field after the save, through the dialog.
  await openAdd(p);
  await choose(p, /^Kvartal/, KV);
  show('S5 field options after the save', await options(p, /^Material/));
  await dialog(p).getByRole('button', { name: 'İmtina' }).click();
  // Materials «Yararsız» — client-side navigation: a reload would reset the in-memory mock db.
  if (width < 820) await p.getByRole('button', { name: /Menyu|menu/i }).first().click().catch(() => {});
  await p.locator('a[href="/materials"]').first().click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1500);
  show('S6 url', p.url());
  const main = () => p.locator('main').innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean));
  await p.getByRole('button', { name: /Yararsız/ }).first().click().catch((e) => show('S6 err', String(e).slice(0, 80)));
  await p.waitForTimeout(700);
  const lines = await main();
  const i = lines.findIndex((x) => x === 'Yararsız' );
  show('S6 Yararsız group', lines.slice(lines.lastIndexOf('Yararsız'), lines.lastIndexOf('Yararsız') + 14));
  show('S6 Tros anywhere', lines.filter((x) => /Tros|Sel ·|sahə:/.test(x)));
  show('S6 index', i);
  await p.context().close();
}

if (part === 'all' || part === 'fail') {
  const p = await login();
  // Field materials read fails.
  await gate(p, [{ match: '/field-materials', fail: 500 }]);
  await openAdd(p);
  await choose(p, /^Kvartal/, KV);
  await p.waitForTimeout(2500);
  show('F1 field read 500: notes', await notes(p));
  show('F1 dialog text', (await dialog(p).innerText()).split('\n').filter(Boolean).slice(6, 16));
  show('F1 options', await options(p, /^Material/));
  show('F1 hits', (await hits(p)).length);
  await dialog(p).getByRole('button', { name: 'İmtina' }).click();
  await p.waitForTimeout(300);
  // Save fails with 500, then with 409.
  await gate(p, []);
  await openAdd(p);
  await choose(p, /^Kvartal/, KV);
  await choose(p, /^Material/, /^Tros/);
  await typeQty(p, '5');
  await gate(p, [{ match: '/finance/write-offs', method: 'POST', fail: 500 }]);
  await dialog(p).getByRole('button', { name: 'Qeyd et' }).click();
  await p.waitForTimeout(900);
  show('F2 save 500: toasts / open / save', [await p.locator('[data-toast]').allInnerTexts().catch(() => []), await dialog(p).count(), await saveBtn(p).catch(() => null)]);
  await gate(p, [{ match: '/finance/write-offs', method: 'POST', fail: 409, code: 'STOCK_INSUFFICIENT' }]);
  await dialog(p).getByRole('button', { name: 'Qeyd et' }).click();
  await p.waitForTimeout(1200);
  show('F3 save 409: toasts / open', [await p.locator('[data-toast]').allInnerTexts().catch(() => []), await dialog(p).count()]);
  await gate(p, []);
  show('F4 options after the fails', await options(p, /^Material/));
  // Slow field read: what shows while loading.
  await dialog(p).getByRole('button', { name: 'İmtina' }).click();
  await gate(p, [{ match: '/field-materials', delay: 3000 }]);
  await openAdd(p);
  await choose(p, /^Kvartal/, /^Alma bağı · 2-ci/);
  await p.waitForTimeout(300);
  show('F5 slow field read: notes', await notes(p));
  show('F5 options while loading', await options(p, /^Material/));
  await p.context().close();
}

if (part === 'all' || part === 'roles') {
  for (const who of ['sahib', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis', 'yeni']) {
    const p = await login(`${who}@shoomla.az`);
    const yeni = await p.getByRole('button', { name: 'Yeni qeyd' }).count();
    const out = { yeni, url: p.url().replace('http://localhost:5173', '') };
    if (yeni) {
      await openAdd(p);
      out.kvartals = await options(p, /^Kvartal/);
      if (out.kvartals.some((o) => /^Alma bağı · 1-ci/.test(o))) {
        await choose(p, /^Kvartal/, KV);
        out.field = await options(p, /^Material/);
      }
      out.notes = await notes(p);
    }
    show(`R ${who}`, out);
    await p.context().close();
  }
}
await browser.close();
