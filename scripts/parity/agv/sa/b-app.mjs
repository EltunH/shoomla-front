// AGV4-SA part B: live run of the app customer profile + modals (/platform/customers/:id, MSW mock), 1280 and 390.
// Usage: node scripts/parity/agv/sa/b-app.mjs [1280|390]   (app on :5173). Out: out/b-app-<w>.json
// A failed answer is forced by a fetch wrapper: window.__fail = { re, status, body } (MSW keeps its state).
import { APP, chromium, measure, save, stepper, wait } from './lib.mjs';

const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.replace(/\s+/g, ' ').trim()));
const mainText = (page) => page.evaluate(() => document.querySelector('main')?.innerText ?? null);
const dialogText = (page) => page.evaluate(() => document.querySelector('[role="dialog"]')?.innerText ?? null);
const btn = (page, name) => page.getByRole('button', { name, exact: true });
const dlg = (page) => page.locator('[role="dialog"]').last();
const dlgBtn = (page, name) => dlg(page).getByRole('button', { name, exact: true });
const fail = (page, spec) => page.evaluate((s) => { window.__fail = s; }, spec);
const tab = async (page, label) => { await page.getByRole('tab', { name: label, exact: true }).click(); await wait(700); };
/** Since B2 (Q717 a) a changed form asks before it closes: record the ask, then answer «Bəli, bağla». */
const discardAsk = async (page) => {
  const ask = page.getByRole('button', { name: 'Bəli, bağla', exact: true });
  const asked = (await ask.count()) > 0;
  if (asked) { await ask.click(); await wait(400); }
  return { asked, openAfterDiscard: (await page.locator('[role="dialog"]').count()) > 0 };
};
const afterTabs = async (page) => (await mainText(page)).split('Platforma tarixçəsi').slice(1).join('Platforma tarixçəsi').slice(0, 2500);

async function newPage(browser, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, permissions: ['clipboard-read', 'clipboard-write'] });
  await context.addInitScript(() => {
    const orig = window.fetch.bind(window);
    window.__fail = null;
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init && init.method) || (typeof input === 'string' ? 'GET' : input.method) || 'GET';
      const f = window.__fail;
      if (f && new RegExp(f.re).test(url) && (!f.method || f.method === method)) {
        return Promise.resolve(new Response(JSON.stringify(f.body ?? { error: { code: 'INTERNAL', message: 'forced by parity script' } }), { status: f.status ?? 500, headers: { 'content-type': 'application/json' } }));
      }
      return orig(input, init);
    };
  });
  const page = await context.newPage();
  return { context, page };
}

async function login(page) {
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await btn(page, 'Daxil ol').click();
  await page.waitForURL(/\/platform$/);
  await wait(1200);
}
async function openOrg(page, id) {
  await page.evaluate((path) => { window.history.pushState({}, '', path); window.dispatchEvent(new PopStateEvent('popstate')); }, '/platform/customers/' + id);
  await wait(1200);
}

const head = (page) =>
  page.evaluate(() => {
    const card = document.querySelector('main h1').closest('[class*="rounded-card"]');
    const buttons = [...card.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); const cs = getComputedStyle(b); return { t: b.innerText.trim(), disabled: b.disabled, w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y), color: cs.color, border: cs.borderColor }; });
    const alertBox = card.querySelector('.bg-amber-50');
    // Since B1 an alert box has a dot span, no svg icon.
    const alertRows = alertBox ? [...alertBox.children].map((c) => ({ t: c.innerText, color: getComputedStyle(c).color, icon: c.querySelector('svg') ? getComputedStyle(c.querySelector('svg')).color : null })) : [];
    const r = card.getBoundingClientRect();
    return { text: card.innerText, buttons, alerts: alertBox ? { text: alertBox.innerText, bg: getComputedStyle(alertBox).backgroundColor, rows: alertRows } : null, h1: getComputedStyle(document.querySelector('main h1')).fontSize, box: { x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height) } };
  });
const tabBoxes = (page) =>
  page.evaluate(() => {
    const nav = document.querySelector('[role="tablist"]');
    const r = nav.getBoundingClientRect();
    return { nav: { w: Math.round(r.width), scrollW: nav.scrollWidth, clientW: nav.clientWidth }, tabs: [...nav.querySelectorAll('[role="tab"]')].map((b) => { const q = b.getBoundingClientRect(); return { t: b.innerText, h: Math.round(q.height), w: Math.round(q.width), x: Math.round(q.x), color: getComputedStyle(b).color }; }) };
  });
const tabLayout = (page) =>
  page.evaluate(() => {
    const nav = document.querySelector('[role="tablist"]');
    const after = [...document.querySelector('main').querySelectorAll('table, .grid, ul, textarea')].filter((s) => nav.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING);
    return {
      parts: after.slice(0, 4).map((s) => { const r = s.getBoundingClientRect(); const wrap = s.closest('.overflow-x-auto'); return { tag: s.tagName, cls: s.className.slice(0, 60), w: Math.round(r.width), h: Math.round(r.height), gtc: getComputedStyle(s).gridTemplateColumns, wrapScroll: wrap ? { scrollW: wrap.scrollWidth, clientW: wrap.clientWidth } : null }; }),
      doc: { scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth },
    };
  });
const dlgMeasure = (page) => measure(page, { dialog: '[role="dialog"]', select: '[role="dialog"] select', textarea: '[role="dialog"] textarea', submit: '[role="dialog"] button[type="submit"]', date: '[role="dialog"] input[type="date"]', number: '[role="dialog"] input[type="number"]' });

async function run(width, height) {
  const r = { width };
  const step = stepper(r);
  const browser = await chromium.launch();
  try {
    const { context, page } = await newPage(browser, width, height);
    await login(page);

    // Not found / failed read
    await step('read.notFound', async () => { await openOrg(page, 'nope'); return mainText(page); });
    await step('read.failed', async () => { await fail(page, { re: '/platform/organizations/org-2$' }); await openOrg(page, 'org-2'); const t = await mainText(page); await fail(page, null); return t; });

    // org-1 (active, PRO) every tab
    await openOrg(page, 'org-1');
    await step('o1.head', () => head(page));
    await step('o1.back', () => page.locator('main a').first().evaluate((a) => { const q = a.getBoundingClientRect(); return { t: a.innerText, h: Math.round(q.height), color: getComputedStyle(a).color, href: a.getAttribute('href') }; }));
    await step('o1.tabs', () => tabBoxes(page));
    for (const [k, label] of [['sum', 'Xülasə'], ['farms', 'Bağlar'], ['users', 'İstifadəçilər'], ['act', 'Aktivlik'], ['lic', 'Lisenziya'], ['notes', 'Qeydlər'], ['hist', 'Platforma tarixçəsi']]) {
      await step(`o1.tab.${k}`, async () => { await tab(page, label); return { text: await afterTabs(page), layout: await tabLayout(page) }; });
    }
    // failed tab reads
    await step('o4.readsFailed', async () => {
      await openOrg(page, 'org-4');
      await fail(page, { re: '/organizations/org-4/(users|audit-entries|notes)|/platform/audit\\?' });
      const out = {};
      for (const label of ['İstifadəçilər', 'Aktivlik', 'Qeydlər', 'Platforma tarixçəsi']) { await tab(page, label); await wait(1500); out[label] = await afterTabs(page); }
      await fail(page, null);
      return out;
    });
    await step('o3.emptyReads', async () => {
      await openOrg(page, 'org-3');
      const out = {};
      for (const label of ['Bağlar', 'Aktivlik', 'Lisenziya', 'Qeydlər', 'Platforma tarixçəsi']) { await tab(page, label); out[label] = await afterTabs(page); }
      return out;
    });
    await step('o3.tabKeptOnOrgSwitch', async () => { await openOrg(page, 'org-1'); return page.evaluate(() => document.querySelector('[role="tab"][aria-selected="true"]')?.innerText); });

    // Other orgs: heads (alerts)
    for (const id of ['org-2', 'org-3', 'org-4']) await step(`head.${id}`, async () => { await openOrg(page, id); return head(page); });
    await step('o4.tab.lic', async () => { await tab(page, 'Lisenziya'); return afterTabs(page); });

    // ---- Licence dialog (org-2: 2 farms / 2 limit) ----
    await openOrg(page, 'org-2');
    const reason = () => dlg(page).locator('textarea');
    await step('lic.open', async () => { await btn(page, 'Lisenziya').first().click(); await wait(400); return { text: await dialogText(page), opts: await dlg(page).locator('select option').allInnerTexts(), values: await dlg(page).locator('select, input').evaluateAll((els) => els.map((e) => e.value)), measure: await dlgMeasure(page) }; });
    await step('lic.emptyReason', async () => { await dlgBtn(page, 'Yadda saxla').click(); await wait(300); return dialogText(page); });
    await step('lic.reason4', async () => { await reason().fill('abcd'); await dlgBtn(page, 'Yadda saxla').click(); await wait(300); return dialogText(page); });
    await step('lic.limit0', async () => { await dlg(page).locator('input[type="number"]').fill('0'); await reason().fill('abcde'); await dlgBtn(page, 'Yadda saxla').click(); await wait(300); return dialogText(page); });
    await step('lic.limitEmpty', async () => { await dlg(page).locator('input[type="number"]').fill(''); await dlgBtn(page, 'Yadda saxla').click(); await wait(300); return dialogText(page); });
    await step('lic.limitBelowActive', async () => { await dlg(page).locator('input[type="number"]').fill('1'); await dlgBtn(page, 'Yadda saxla').click(); await wait(900); return dialogText(page); });
    await step('lic.limit100', async () => { await dlg(page).locator('input[type="number"]').fill('100'); const valid = await dlg(page).locator('input[type="number"]').evaluate((e) => e.validity.valid); return { valid }; });
    await step('lic.datesReversed', async () => { await dlg(page).locator('input[type="number"]').fill('2'); await dlg(page).locator('input[type="date"]').nth(1).fill('2020-01-01'); await dlgBtn(page, 'Yadda saxla').click(); await wait(300); return dialogText(page); });
    await step('lic.expiryEmpty', async () => { await dlg(page).locator('input[type="date"]').nth(1).fill(''); await dlgBtn(page, 'Yadda saxla').click(); await wait(300); return dialogText(page); });
    await step('lic.escapeTyped', async () => { await page.keyboard.press('Escape'); await wait(400); return discardAsk(page); });
    await step('lic.outsideTyped', async () => { await btn(page, 'Lisenziya').first().click(); await wait(400); await reason().fill('abcdef'); await page.mouse.click(3, height - 3); await wait(400); return discardAsk(page); });
    await step('lic.unchangedSave', async () => { if (!(await dialogText(page))) { await btn(page, 'Lisenziya').first().click(); await wait(400); } await reason().fill('heç nə dəyişmir'); await dlgBtn(page, 'Yadda saxla').click(); await wait(900); return { toasts: await toasts(page), open: (await dialogText(page)) !== null }; });
    // Since B2 the no-op save stays open with «Heç nə dəyişməyib.»: reopen only when closed.
    await step('lic.failed', async () => { if (!(await dialogText(page))) { await btn(page, 'Lisenziya').first().click(); await wait(400); } await fail(page, { re: '/licence$', method: 'PUT' }); await dlg(page).locator('select').selectOption('PRO'); await reason().fill('test səbəbi'); await dlgBtn(page, 'Yadda saxla').click(); await wait(800); await fail(page, null); return dialogText(page); });
    await step('lic.saveOkDbl', async () => { await dlg(page).locator('input[type="number"]').fill('3'); await dlgBtn(page, 'Yadda saxla').dblclick(); await wait(1200); return { toasts: await toasts(page), open: (await dialogText(page)) !== null, head: (await head(page)).text }; });
    await step('lic.tabAfter', async () => { await tab(page, 'Lisenziya'); return afterTabs(page); });
    await step('lic.histAfter', async () => { await tab(page, 'Platforma tarixçəsi'); return afterTabs(page); });

    // ---- Status dialog (org-2) ----
    // Since B2 the head button is «Dondur» / «Aktivləşdir» (P:961-962) and the dialog's ok button carries the same word;
    // since the AGV SA-B nits the reason is a single-line input (P:489).
    const statusReason = () => dlg(page).getByLabel(/Səbəb/);
    await step('status.open', async () => { await btn(page, 'Dondur').first().click(); await wait(400); return { text: await dialogText(page), opts: await dlg(page).locator('select option').allInnerTexts(), value: await dlg(page).locator('select').inputValue(), reasonTag: await statusReason().evaluate((e) => e.tagName), measure: await dlgMeasure(page) }; });
    await step('status.empty', async () => { await dlgBtn(page, 'Dondur').click(); await wait(300); return dialogText(page); });
    await step('status.spaces', async () => { await statusReason().fill('     '); await dlgBtn(page, 'Dondur').click(); await wait(300); return dialogText(page); });
    await step('status.failed', async () => { await fail(page, { re: '/status$', method: 'PATCH' }); await statusReason().fill('2 aydır ödəniş yoxdur'); await dlgBtn(page, 'Dondur').click(); await wait(800); await fail(page, null); return dialogText(page); });
    await step('status.escapeTyped', async () => { await page.keyboard.press('Escape'); await wait(400); return discardAsk(page); });
    await step('status.okDbl', async () => { if (!(await dialogText(page))) { await btn(page, 'Dondur').first().click(); await wait(400); } await statusReason().fill('2 aydır ödəniş yoxdur'); await dlgBtn(page, 'Dondur').dblclick(); await wait(1200); return { toasts: await toasts(page), head: await head(page) }; });
    await step('status.suspendedOpts', async () => { await btn(page, 'Aktivləşdir').first().click(); await wait(400); const v = await dlg(page).locator('select').inputValue(); const opts = await dlg(page).locator('select option').evaluateAll((els) => els.map((e) => e.value)); const title = await dlg(page).locator('h2').first().innerText(); await page.keyboard.press('Escape'); await wait(400); return { defaultValue: v, opts, title, open: (await dialogText(page)) !== null }; });
    await step('status.activate', async () => { await btn(page, 'Aktivləşdir').first().click(); await wait(400); await statusReason().fill('ödəniş alındı'); await dlgBtn(page, 'Aktivləşdir').click(); await wait(1000); return { toasts: await toasts(page), head: (await head(page)).text }; });

    // ---- Edit dialog (org-2) ----
    await step('edit.open', async () => { await btn(page, 'Redaktə et').click(); await wait(400); return { text: await dialogText(page), values: await dlg(page).locator('input').evaluateAll((els) => els.map((e) => e.value)), measure: await dlgMeasure(page) }; });
    await step('edit.emptyName', async () => { await dlg(page).locator('input').first().fill('   '); await dlgBtn(page, 'Yadda saxla').click(); await wait(300); return dialogText(page); });
    await step('edit.failed', async () => { await dlg(page).locator('input').first().fill('Xaçmaz Aqro'); await fail(page, { re: '/organizations/org-2$', method: 'PATCH' }); await dlgBtn(page, 'Yadda saxla').click(); await wait(800); await fail(page, null); return dialogText(page); });
    await step('edit.sameValues', async () => { await dlgBtn(page, 'Yadda saxla').click(); await wait(900); return { toasts: await toasts(page), open: (await dialogText(page)) !== null }; });
    await step('edit.okPhone', async () => { if (!(await dialogText(page))) { await btn(page, 'Redaktə et').click(); await wait(400); } await dlg(page).locator('input').nth(1).fill('+994 50 111 22 33'); await dlgBtn(page, 'Yadda saxla').dblclick(); await wait(1000); return { toasts: await toasts(page), head: (await head(page)).text }; });
    await step('edit.escapeTyped', async () => { await btn(page, 'Redaktə et').click(); await wait(400); await dlg(page).locator('input').nth(2).fill('Quba'); await page.keyboard.press('Escape'); await wait(400); return discardAsk(page); });

    // ---- Notes (org-2) ----
    await tab(page, 'Qeydlər');
    await step('notes.layout', () => measure(page, { textarea: 'main textarea', add: 'main form button[type="submit"]' }));
    // Since the AGV SA-B nits a too-short note and a failed add answer in a toast (P:1107), no inline alert.
    await step('notes.empty', async () => { await btn(page, 'Qeyd əlavə et').click(); await wait(300); return { alert: await page.locator('main [role="alert"]').innerText().catch(() => null), toasts: await toasts(page) }; });
    await step('notes.two', async () => { await page.locator('main textarea').fill('ab'); await btn(page, 'Qeyd əlavə et').click(); await wait(300); return { alert: await page.locator('main [role="alert"]').innerText().catch(() => null), toasts: await toasts(page), kept: await page.locator('main textarea').inputValue() }; });
    await step('notes.failed', async () => { await fail(page, { re: '/notes$', method: 'POST' }); await page.locator('main textarea').fill('server xətası testi'); await btn(page, 'Qeyd əlavə et').click(); await wait(800); await fail(page, null); return { alert: await page.locator('main [role="alert"]').innerText().catch(() => null), toasts: await toasts(page), kept: await page.locator('main textarea').inputValue() }; });
    await step('notes.multilineDbl', async () => {
      await page.locator('main textarea').fill('Birinci sətir\nİkinci sətir');
      await btn(page, 'Qeyd əlavə et').dblclick();
      await wait(1200);
      const note = await page.evaluate(() => { const p = [...document.querySelectorAll('main li p')].find((x) => x.innerText.includes('Birinci')); return p ? { ws: getComputedStyle(p).whiteSpace, h: Math.round(p.getBoundingClientRect().height), text: p.innerText } : null; });
      const count = await page.evaluate(() => [...document.querySelectorAll('main li p')].filter((x) => x.innerText.includes('Birinci')).length);
      return { toasts: await toasts(page), textarea: await page.locator('main textarea').inputValue(), note, count, main: await afterTabs(page) };
    });
    await step('notes.typedThenTab', async () => { await page.locator('main textarea').fill('yarımçıq'); await tab(page, 'Xülasə'); await tab(page, 'Qeydlər'); return page.locator('main textarea').inputValue(); });

    // ---- Users: invite link renew (org-3: since B1 only a pending user has «Linki yenilə», SA-19) ----
    await openOrg(page, 'org-3');
    await tab(page, 'İstifadəçilər');
    await step('invite.failed', async () => { await fail(page, { re: '/invite-link$' }); await btn(page, 'Linki yenilə').first().click(); await wait(800); await fail(page, null); return toasts(page); });
    await step('invite.ok', async () => { await btn(page, 'Linki yenilə').first().click(); await wait(1000); const t = await toasts(page); await btn(page, 'Linki kopyala').click(); await wait(400); return { toasts: t, afterCopy: await toasts(page), text: await afterTabs(page), clip: await page.evaluate(() => navigator.clipboard.readText().catch((e) => 'ERR ' + e)) }; });
    await step('invite.layout', () => tabLayout(page));
    await openOrg(page, 'org-2');

    // ---- Entry dialog (org-2) ----
    await step('enter.open', async () => { await btn(page, 'Profilə daxil ol').click(); await wait(400); return { text: await dialogText(page), opts: await dlg(page).locator('select option').allInnerTexts(), measure: await dlgMeasure(page) }; });
    await step('enter.empty', async () => { await dlgBtn(page, 'Sessiyanı başlat').click(); await wait(300); return dialogText(page); });
    await step('enter.nine', async () => { await reason().fill('123456789'); await dlgBtn(page, 'Sessiyanı başlat').click(); await wait(300); return dialogText(page); });
    await step('enter.spaces', async () => { await reason().fill('  abc      '); await dlgBtn(page, 'Sessiyanı başlat').click(); await wait(300); return dialogText(page); });
    // Since B2 the mode is two radio cards (P:447-450), not a select.
    await step('enter.pickB', async () => { await dlg(page).getByText('B · Səssiz giriş').click(); await wait(200); return { text: await dialogText(page), textarea: await dlg(page).locator('textarea').count() }; });
    await step('enter.backToAKeepsReason', async () => { await dlg(page).getByText('A · Auditli giriş').click(); await wait(200); return reason().inputValue(); });
    await step('enter.alreadyActive409', async () => { await fail(page, { re: '/org-2/session$', method: 'POST', status: 409, body: { error: { code: 'CONFLICT', message: 'active', rule: 'platform-session-active' } } }); await reason().fill('müştəri zəng etdi — satış hesabatı'); await dlgBtn(page, 'Sessiyanı başlat').click(); await wait(800); await fail(page, null); return dialogText(page); });
    await step('enter.escapeTyped', async () => { await page.keyboard.press('Escape'); await wait(400); return discardAsk(page); });
    await step('enter.okDbl', async () => { await btn(page, 'Profilə daxil ol').click(); await wait(400); await reason().fill('müştəri zəng etdi — satış hesabatı'); await dlgBtn(page, 'Sessiyanı başlat').dblclick(); await wait(1500); return { toasts: await toasts(page), open: (await dialogText(page)) !== null, head: await head(page) }; });
    await step('enter.otherOrgHead', async () => { await openOrg(page, 'org-1'); const h = await head(page); return { text: h.text, buttons: h.buttons }; });
    await step('enter.histAfter', async () => { await openOrg(page, 'org-2'); await tab(page, 'Platforma tarixçəsi'); return afterTabs(page); });
    await step('enter.actAfter', async () => { await tab(page, 'Aktivlik'); return afterTabs(page); });
    // Since SA-29 «Sessiyanı bitir» opens a confirm whose button has the same label.
    const endSession = async () => { await btn(page, 'Sessiyanı bitir').first().click(); await wait(400); await dlgBtn(page, 'Sessiyanı bitir').click(); await wait(1200); };
    await step('enter.end', async () => { await endSession(); return { toasts: await toasts(page), buttons: (await head(page)).buttons.map((b) => b.t + (b.disabled ? ' (disabled)' : '')) }; });
    await step('enter.okB', async () => { await btn(page, 'Profilə daxil ol').click(); await wait(400); await dlg(page).getByText('B · Səssiz giriş').click(); await dlgBtn(page, 'Sessiyanı başlat').click(); await wait(1200); const t = await toasts(page); await endSession(); return t; });

    // Back link + tab memory
    await step('back.toList', async () => { await tab(page, 'Bağlar'); await page.locator('main a').first().click(); await wait(900); const url = page.url(); await page.goBack(); await wait(1000); const sel = await page.evaluate(() => document.querySelector('[role="tab"][aria-selected="true"]')?.innerText); return { url, reopenedTab: sel }; });
    await context.close();
  } finally {
    await browser.close();
  }
  return r;
}

const arg = process.argv[2];
const widths = arg ? [Number(arg)] : [1280, 390];
for (const w of widths) {
  const res = await run(w, w <= 480 ? 844 : 900);
  console.log('saved', save(`b-app-${w}.json`, res));
}
