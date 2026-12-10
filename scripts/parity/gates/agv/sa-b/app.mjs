// SA-B gate round 1: live run of the app customer profile + modals (/platform/customers/:id, MSW mock).
// Usage: node scripts/parity/gates/agv/sa-b/app.mjs <1280|390>   (app on :5173). Out: ./out/app-<w>.json
// Failures: window.__fail = { re, method, status, body }; slow answers: window.__delay = { re, method, ms }.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = 'http://localhost:5173';
const W = Number(process.argv[2] ?? 1280);
const H = W === 390 ? 844 : 900;
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const R = { width: W };
async function step(name, fn) {
  try {
    R[name] = await fn();
  } catch (e) {
    R[name] = { error: String(e?.message ?? e).slice(0, 300) };
  }
}

const reqs = [];
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.replace(/\s+/g, ' ').trim()));
const dlg = (p) => p.locator('[role="dialog"]').first();
const dlgText = (p) => p.evaluate(() => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].map((d) => d.innerText.replace(/\s+/g, ' ').slice(0, 900)));
const dlgCount = (p) => p.evaluate(() => document.querySelectorAll('[role="dialog"],[role="alertdialog"]').length);
const btn = (p, name) => p.getByRole('button', { name, exact: true });
const dBtn = (p, name) => dlg(p).getByRole('button', { name, exact: true });
const setFail = (p, s) => p.evaluate((x) => { window.__fail = x; }, s);
const setDelay = (p, s) => p.evaluate((x) => { window.__delay = x; }, s);
const count = (re, method) => reqs.filter((r) => re.test(r.url) && r.method === method).length;
async function openOrg(p, id) {
  await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, '/platform/customers/' + id);
  await wait(1100);
}
const tab = async (p, label) => { await p.getByRole('tab', { name: label, exact: true }).click(); await wait(700); };
const mainAfterTabs = (p) => p.evaluate(() => { const nav = document.querySelector('[role="tablist"]'); let s = ''; let el = nav.nextElementSibling; while (el) { s += el.innerText + '\n'; el = el.nextElementSibling; } return s.replace(/\n+/g, ' | ').slice(0, 1500); });
const docOverflow = (p) => p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
const head = (p) =>
  p.evaluate(() => {
    const card = document.querySelector('main h1').closest('[class*="rounded-card"]');
    const r = card.getBoundingClientRect();
    return {
      text: card.innerText.replace(/\n+/g, ' | '),
      box: { x: Math.round(r.x), w: Math.round(r.width) },
      h1: getComputedStyle(document.querySelector('main h1')).fontSize,
      controls: [...card.querySelectorAll('button, span.min-h-11')].map((b) => { const q = b.getBoundingClientRect(); const cs = getComputedStyle(b); return { t: b.innerText.trim(), tag: b.tagName, h: Math.round(q.height), x: Math.round(q.x), y: Math.round(q.y), color: cs.color, border: cs.borderColor, bg: cs.backgroundColor }; }),
      alerts: [...card.querySelectorAll('div.rounded-lg.border')].map((a) => ({ t: a.innerText.replace(/\s+/g, ' '), bg: getComputedStyle(a).backgroundColor, color: getComputedStyle(a).color, border: getComputedStyle(a).borderColor })),
    };
  });
const dlgMeasure = (p) =>
  p.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    if (!d) return null;
    const r = d.getBoundingClientRect();
    const box = (el) => { if (!el) return null; const q = el.getBoundingClientRect(); return { t: el.innerText?.trim().slice(0, 30) ?? '', x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height), right: Math.round(r.right - q.right) }; };
    const close = d.querySelector('button[aria-label]');
    const footBtns = [...d.querySelectorAll('button')].filter((b) => /Ləğv et|Yadda saxla|Sessiyanı başlat|Dondur|Aktivləşdir|Sınağa keçir/.test(b.innerText));
    return {
      dialog: { x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height) },
      close: box(close),
      footer: footBtns.map(box),
      fields: [...d.querySelectorAll('select, input, textarea')].map((f) => ({ tag: f.tagName, type: f.type, h: Math.round(f.getBoundingClientRect().height), w: Math.round(f.getBoundingClientRect().width), value: f.value, ph: f.placeholder })),
      cards: [...d.querySelectorAll('label.rounded-xl')].map((c) => ({ ...box(c), border: getComputedStyle(c).borderColor, bg: getComputedStyle(c).backgroundColor })),
      opts: [...d.querySelectorAll('select option')].map((o) => o.textContent),
      okBg: footBtns.length > 1 ? getComputedStyle(footBtns[footBtns.length - 1]).backgroundColor : null,
    };
  });
const errText = (p) => p.evaluate(() => [...document.querySelectorAll('[role="dialog"] [role="alert"]')].map((a) => a.innerText));

async function run() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: W, height: H } });
  try {
    await context.addInitScript(() => {
      const orig = window.fetch.bind(window);
      window.__fail = null;
      window.__delay = null;
      window.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        const method = (init && init.method) || (typeof input === 'string' ? 'GET' : input.method) || 'GET';
        const f = window.__fail;
        if (f && new RegExp(f.re).test(url) && (!f.method || f.method === method)) {
          return new Response(JSON.stringify(f.body ?? { error: { code: 'INTERNAL', message: 'forced' } }), { status: f.status ?? 500, headers: { 'content-type': 'application/json' } });
        }
        const d = window.__delay;
        if (d && new RegExp(d.re).test(url) && (!d.method || d.method === method)) await new Promise((r) => setTimeout(r, d.ms));
        return orig(input, init);
      };
    });
    const p = await context.newPage();
    p.setDefaultTimeout(6000);
    p.on('request', (r) => { if (r.url().includes('/platform/')) reqs.push({ url: r.url(), method: r.method() }); });

    await p.goto(APP + '/platform/login');
    await p.getByLabel('E-poçt').fill('admin@shoomla.az');
    await p.getByLabel('Şifrə').fill('demo1234');
    await btn(p, 'Daxil ol').click();
    await p.waitForURL(/\/platform$/);
    await wait(1200);

    // ---- profile head / tabs on each org ----
    for (const id of ['org-1', 'org-2', 'org-3', 'org-4']) {
      await step(`head.${id}`, async () => { await openOrg(p, id); return head(p); });
    }
    await step('back', async () => { await openOrg(p, 'org-1'); const a = p.locator('main a', { hasText: 'Müştərilər' }).first(); return a.evaluate((b) => { const q = b.getBoundingClientRect(); return { t: b.innerText, h: Math.round(q.height), color: getComputedStyle(b).color, fs: getComputedStyle(b).fontSize, tabFs: getComputedStyle(document.querySelector('[role="tab"]')).fontSize }; }); });
    await step('tabs', () => p.evaluate(() => { const nav = document.querySelector('[role="tablist"]'); return { scrollW: nav.scrollWidth, clientW: nav.clientWidth, tabs: [...nav.querySelectorAll('[role="tab"]')].map((b) => ({ t: b.innerText, h: Math.round(b.getBoundingClientRect().height), sel: b.getAttribute('aria-selected'), color: getComputedStyle(b).color, bb: getComputedStyle(b).borderBottomColor, fw: getComputedStyle(b).fontWeight })) }; }));
    for (const [k, label] of [['sum', 'Xülasə'], ['farms', 'Bağlar'], ['users', 'İstifadəçilər'], ['act', 'Aktivlik'], ['lic', 'Lisenziya'], ['notes', 'Qeydlər'], ['hist', 'Platforma tarixçəsi']]) {
      await step(`o1.tab.${k}`, async () => { await tab(p, label); return { text: await mainAfterTabs(p), doc: await docOverflow(p) }; });
    }
    await step('o1.kpiGrid', async () => { await tab(p, 'Xülasə'); return p.evaluate(() => { const g = document.querySelector('main .grid'); return { gtc: getComputedStyle(g).gridTemplateColumns, cards: [...g.children].map((c) => { const q = c.getBoundingClientRect(); return [Math.round(q.x), Math.round(q.y), Math.round(q.width)]; }) }; }); });

    // ---- history read failure on a customer not opened on that tab yet ----
    await step('o3.histFail', async () => { await openOrg(p, 'org-3'); await setFail(p, { re: '/platform/audit', method: 'GET' }); await tab(p, 'Platforma tarixçəsi'); await wait(1500); const t = await mainAfterTabs(p); await setFail(p, null); return t; });
    await step('o3.emptyTabs', async () => { const out = {}; for (const l of ['Aktivlik', 'Qeydlər']) { await tab(p, l); out[l] = await mainAfterTabs(p); } return out; });

    // ---- notes on org-3 ----
    const noteBox = () => p.getByLabel('Yeni daxili qeyd');
    const addNote = () => btn(p, 'Qeyd əlavə et');
    await step('notes.empty', async () => { await tab(p, 'Qeydlər'); await addNote().click(); await wait(300); return p.evaluate(() => [...document.querySelectorAll('main [role="alert"]')].map((a) => a.innerText)); });
    await step('notes.typeAfterError', async () => { await noteBox().fill('ab'); await wait(150); return p.evaluate(() => [...document.querySelectorAll('main [role="alert"]')].map((a) => a.innerText)); });
    await step('notes.dbl', async () => {
      const before = count(/\/notes$/, 'POST');
      await noteBox().fill('Birinci sətir\nİkinci sətir');
      await addNote().dblclick();
      await wait(1200);
      return { posts: count(/\/notes$/, 'POST') - before, field: await noteBox().inputValue(), toasts: await toasts(p), list: await mainAfterTabs(p) };
    });
    await step('notes.failed', async () => { await setFail(p, { re: '/notes$', method: 'POST' }); await noteBox().fill('uğursuz qeyd'); await addNote().click(); await wait(800); await setFail(p, null); return { alerts: await p.evaluate(() => [...document.querySelectorAll('main [role="alert"]')].map((a) => a.innerText)), field: await noteBox().inputValue() }; });
    await step('notes.slowDbl', async () => {
      await setDelay(p, { re: '/notes$', method: 'POST', ms: 1500 });
      const before = count(/\/notes$/, 'POST');
      await noteBox().fill('yavaş qeyd');
      await addNote().click();
      await wait(100);
      const busy = await addNote().evaluate((b) => ({ disabled: b.disabled, ariaBusy: b.getAttribute('aria-busy') })).catch((e) => String(e));
      await addNote().click({ force: true }).catch(() => {});
      await wait(2200);
      await setDelay(p, null);
      return { busy, posts: count(/\/notes$/, 'POST') - before };
    });

    // ---- invite link on org-3 (pending owner) ----
    await step('invite.row', async () => { await tab(p, 'İstifadəçilər'); return mainAfterTabs(p); });
    await step('invite.fail', async () => { await setFail(p, { re: 'invite-link', method: 'POST' }); await btn(p, 'Linki yenilə').click(); await wait(700); await setFail(p, null); return toasts(p); });
    await step('invite.ok', async () => { await btn(p, 'Linki yenilə').click(); await wait(900); return { text: await mainAfterTabs(p), toasts: await toasts(p) }; });
    await step('invite.copyRefused', async () => {
      await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('denied')); });
      await btn(p, 'Linki kopyala').click(); await wait(500); return toasts(p);
    });
    await step('invite.switchOrg', async () => { await openOrg(p, 'org-1'); await openOrg(p, 'org-3'); await tab(p, 'İstifadəçilər'); return (await mainAfterTabs(p)).includes('mock-inv'); });

    // ---- edit dialog on org-2 ----
    await openOrg(p, 'org-2');
    const openEdit = async () => { await btn(p, 'Redaktə et').click(); await wait(400); };
    await step('edit.open', async () => { await openEdit(); return { text: await dlgText(p), m: await dlgMeasure(p) }; });
    await step('edit.untouchedEscape', async () => { await p.keyboard.press('Escape'); await wait(300); return dlgCount(p); });
    await step('edit.noop', async () => { await openEdit(); const b = count(/organizations\/org-2$/, 'PATCH'); await dBtn(p, 'Yadda saxla').click(); await wait(300); return { err: await errText(p), patches: count(/organizations\/org-2$/, 'PATCH') - b }; });
    await step('edit.emptyName', async () => { await dlg(p).getByLabel(/Təsərrüfat adı/).fill('   '); await dBtn(p, 'Yadda saxla').click(); await wait(300); return errText(p); });
    await step('edit.escapeTyped', async () => { await p.keyboard.press('Escape'); await wait(300); const t = await dlgText(p); return t; });
    await step('edit.askBack', async () => { await btn(p, 'Formaya qayıt').click(); await wait(300); return { n: await dlgCount(p), name: await dlg(p).getByLabel(/Təsərrüfat adı/).inputValue() }; });
    await step('edit.outsideTyped', async () => { await p.mouse.click(3, 3); await wait(300); const t = await dlgText(p); await btn(p, 'Formaya qayıt').click().catch(() => {}); await wait(200); return t; });
    await step('edit.phoneBad', async () => { await dlg(p).getByLabel(/Təsərrüfat adı/).fill('Xaçmaz Aqro'); await dlg(p).getByLabel(/Telefon/).fill('+994 50 abc'); await dBtn(p, 'Yadda saxla').click(); await wait(300); return errText(p); });
    await step('edit.phoneLen', async () => { await dlg(p).getByLabel(/Telefon/).fill('1'.repeat(40)); return (await dlg(p).getByLabel(/Telefon/).inputValue()).length; });
    await step('edit.fail', async () => { await dlg(p).getByLabel(/Telefon/).fill('+994 50 111 22 33'); await setFail(p, { re: 'organizations/org-2$', method: 'PATCH' }); await dBtn(p, 'Yadda saxla').click(); await wait(700); await setFail(p, null); return { err: await errText(p), open: await dlgCount(p) }; });
    await step('edit.busyEscape', async () => {
      await setDelay(p, { re: 'organizations/org-2$', method: 'PATCH', ms: 1800 });
      const b = count(/organizations\/org-2$/, 'PATCH');
      await dBtn(p, 'Yadda saxla').dblclick();
      await wait(150);
      await p.keyboard.press('Escape'); await wait(150);
      await p.mouse.click(3, 3); await wait(150);
      const during = { n: await dlgCount(p), text: await dlgText(p), cancelDisabled: await dBtn(p, 'Ləğv et').isDisabled().catch(() => null) };
      await wait(2200);
      await setDelay(p, null);
      return { during, after: await dlgCount(p), patches: count(/organizations\/org-2$/, 'PATCH') - b, toasts: await toasts(p), head: (await head(p)).text };
    });

    // ---- licence dialog on org-2 (2 farms / limit 2) ----
    const openLic = async () => { await btn(p, 'Lisenziya').click(); await wait(400); };
    const limit = () => dlg(p).getByLabel(/Bağ limiti/);
    const reason = () => dlg(p).getByLabel(/Səbəb/);
    const save = async () => { await dBtn(p, 'Yadda saxla').click(); await wait(400); return errText(p); };
    await step('lic.open', async () => { await openLic(); return { text: await dlgText(p), m: await dlgMeasure(p) }; });
    await step('lic.emptyReasonNoop', () => save());
    for (const v of ['', '0', '100', '2.5', '-1', 'e']) {
      await step(`lic.limit[${v}]`, async () => { await limit().fill(v).catch(async () => { await limit().focus(); await p.keyboard.type(v); }); await reason().fill('kifayət səbəb'); const b = count(/licence$/, 'PUT'); const e = await save(); return { err: e, val: await limit().inputValue(), puts: count(/licence$/, 'PUT') - b }; });
    }
    await step('lic.noop', async () => { await limit().fill('2'); await reason().fill('kifayət səbəb'); const b = count(/licence$/, 'PUT'); const e = await save(); return { err: e, puts: count(/licence$/, 'PUT') - b, open: await dlgCount(p) }; });
    await step('lic.noopLeadingZero', async () => { await limit().fill('02'); const e = await save(); return e; });
    await step('lic.r51', async () => { await limit().fill('1'); const b = count(/licence$/, 'PUT'); const e = await save(); await wait(400); return { err: await errText(p), first: e, puts: count(/licence$/, 'PUT') - b }; });
    await step('lic.reason4', async () => { await limit().fill('3'); await reason().fill('abcd'); return save(); });
    const dates = () => dlg(p).locator('input[type="date"]');
    await step('lic.expiryEmpty', async () => { await reason().fill('kifayət səbəb'); await dates().nth(1).fill(''); return save(); });
    await step('lic.reversed', async () => { await dates().nth(0).fill('2027-05-01'); await dates().nth(1).fill('2027-01-01'); return save(); });
    await step('lic.fail', async () => { await dates().nth(0).fill('2026-01-01'); await dates().nth(1).fill('2027-03-01'); await setFail(p, { re: 'licence$', method: 'PUT' }); const e = await save(); await setFail(p, null); return { err: e, open: await dlgCount(p) }; });
    await step('lic.busy', async () => {
      await setDelay(p, { re: 'licence$', method: 'PUT', ms: 1800 });
      const b = count(/licence$/, 'PUT');
      await dBtn(p, 'Yadda saxla').dblclick();
      await wait(150);
      await p.keyboard.press('Escape'); await wait(150);
      await p.mouse.click(3, 3); await wait(150);
      const during = { n: await dlgCount(p), text: await dlgText(p) };
      await wait(2300);
      await setDelay(p, null);
      return { during, after: await dlgCount(p), puts: count(/licence$/, 'PUT') - b, toasts: await toasts(p), head: (await head(p)).text };
    });
    await step('lic.tabAfter', async () => { await tab(p, 'Lisenziya'); return mainAfterTabs(p); });
    await step('lic.reopenFresh', async () => { await openLic(); const m = await dlgMeasure(p); await dBtn(p, 'Ləğv et').click(); await wait(300); return { fields: m.fields, n: await dlgCount(p) }; });

    // ---- status dialog on org-2 ----
    const openStatus = async (label) => { await btn(p, label).click(); await wait(400); };
    await step('status.open', async () => { await openStatus('Dondur'); return { text: await dlgText(p), m: await dlgMeasure(p) }; });
    await step('status.empty', () => dBtn(p, 'Dondur').click().then(() => wait(300)).then(() => errText(p)));
    await step('status.spaces', async () => { await reason().fill('     '); await dBtn(p, 'Dondur').click(); await wait(300); return errText(p); });
    await step('status.pickTrial', async () => { await dlg(p).locator('select').selectOption('TRIAL'); await wait(200); const m = await dlgMeasure(p); return { text: await dlgText(p), okBg: m.okBg, err: await errText(p) }; });
    await step('status.escapeDirtySelect', async () => { await reason().fill(''); await p.keyboard.press('Escape'); await wait(300); const t = await dlgText(p); await btn(p, 'Formaya qayıt').click().catch(() => {}); await wait(200); return t; });
    await step('status.freezeDbl', async () => {
      await dlg(p).locator('select').selectOption('SUSPENDED');
      await reason().fill('2 aydır ödəniş yoxdur');
      const b = count(/status$/, 'PATCH');
      await dBtn(p, 'Dondur').dblclick();
      await wait(1500);
      return { patches: count(/status$/, 'PATCH') - b, n: await dlgCount(p), toasts: await toasts(p), head: await head(p) };
    });
    await step('status.activateOpen', async () => { await openStatus('Aktivləşdir'); return { text: await dlgText(p), m: await dlgMeasure(p) }; });
    await step('status.fail', async () => { await reason().fill('ödəniş alındı'); await setFail(p, { re: 'status$', method: 'PATCH' }); await dBtn(p, 'Aktivləşdir').click(); await wait(600); await setFail(p, null); return { err: await errText(p), n: await dlgCount(p) }; });
    await step('status.cancelDirty', async () => { await dBtn(p, 'Ləğv et').click(); await wait(300); const t = await dlgText(p); await btn(p, 'Bəli, bağla').click().catch(() => {}); await wait(300); return { ask: t, n: await dlgCount(p) }; });
    await step('status.activate', async () => { await openStatus('Aktivləşdir'); await reason().fill('ödəniş alındı'); await dBtn(p, 'Aktivləşdir').click(); await wait(1200); return { toasts: await toasts(p), head: (await head(p)).text }; });
    await step('status.histTab', async () => { await tab(p, 'Platforma tarixçəsi'); return mainAfterTabs(p); });

    // ---- entry dialog on org-2 ----
    const openEnter = async () => { await btn(p, 'Profilə daxil ol').click(); await wait(400); };
    await step('enter.open', async () => { await openEnter(); return { text: await dlgText(p), m: await dlgMeasure(p) }; });
    await step('enter.empty', async () => { await dBtn(p, 'Sessiyanı başlat').click(); await wait(300); return errText(p); });
    await step('enter.spaces', async () => { await dlg(p).locator('textarea').fill('   abc    '); await dBtn(p, 'Sessiyanı başlat').click(); await wait(300); return errText(p); });
    await step('enter.pickB', async () => { await dlg(p).getByText('B · Səssiz giriş').click(); await wait(200); const m = await dlgMeasure(p); return { err: await errText(p), cards: m.cards, fields: m.fields }; });
    await step('enter.backA', async () => { await dlg(p).getByText('A · Auditli giriş').click(); await wait(200); return dlg(p).locator('textarea').inputValue(); });
    await step('enter.keyboardRadio', async () => { await dlg(p).locator('input[type="radio"]').first().focus(); await p.keyboard.press('ArrowRight'); await wait(150); return p.evaluate(() => [...document.querySelectorAll('[role="dialog"] input[type="radio"]')].map((r) => r.checked)); });
    await step('enter.fail', async () => { await dlg(p).getByText('A · Auditli giriş').click(); await dlg(p).locator('textarea').fill('müştəri zəng etdi — rəqəm uyğun deyil'); await setFail(p, { re: 'org-2/session$', method: 'POST' }); await dBtn(p, 'Sessiyanı başlat').click(); await wait(600); await setFail(p, null); return { err: await errText(p), n: await dlgCount(p) }; });
    await step('enter.dbl', async () => {
      const b = count(/org-2\/session$/, 'POST');
      await dBtn(p, 'Sessiyanı başlat').dblclick();
      await wait(2000);
      return { posts: count(/org-2\/session$/, 'POST') - b, url: p.url(), n: await dlgCount(p), toasts: await toasts(p), head: await head(p).catch((e) => String(e)) };
    });
    await step('enter.otherOrg', async () => { await openOrg(p, 'org-1'); const h = await head(p); await btn(p, 'Profilə daxil ol').click(); await wait(500); return { head: h.controls, toasts: await toasts(p), n: await dlgCount(p) }; });

    // ---- null licence: a customer made with «Yeni müştəri» ----
    await step('nullLic', async () => {
      await p.evaluate(() => { history.pushState({}, '', '/platform/customers'); dispatchEvent(new PopStateEvent('popstate')); });
      await wait(1200);
      await p.getByRole('button', { name: /Yeni müştəri/ }).first().click();
      await wait(400);
      await dlg(p).getByLabel(/Təsərrüfat adı/).fill('Gate Test Bağı');
      await dlg(p).getByLabel(/Sahibin adı/).fill('Gate Sahib');
      await dlg(p).getByLabel(/Sahibin e-poçtu/).fill('gate@test.az');
      await dBtn(p, 'Yarat').click();
      await wait(1200);
      const createdText = await dlgText(p);
      await p.keyboard.press('Escape'); await wait(300);
      if (await dlgCount(p)) { await btn(p, 'Bəli, bağla').click().catch(() => {}); await dBtn(p, 'Bağla').click().catch(() => {}); await wait(300); }
      await p.getByText('Gate Test Bağı').first().click();
      await wait(1200);
      const h = await head(p);
      await btn(p, 'Lisenziya').click(); await wait(400);
      const m = await dlgMeasure(p);
      await reason().fill('ilk lisenziya');
      const e1 = await save();
      await dlg(p).locator('select').selectOption('START');
      const e2 = await save();
      await dates().nth(0).fill('2026-12-01');
      const e3 = await save();
      await dates().nth(1).fill('2027-12-01');
      const e4 = await save();
      await wait(800);
      return { createdText, url: p.url(), head: h.text, fields: m.fields, opts: m.opts, e1, e2, e3, e4, after: (await head(p)).text, toasts: await toasts(p) };
    });
  } finally {
    await context.close();
    await browser.close();
  }
  writeFileSync(new URL(`app-${W}.json`, outDir), JSON.stringify(R, null, 2));
  console.log('saved app-' + W);
}
run();
