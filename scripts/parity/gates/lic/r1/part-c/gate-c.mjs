// Gate LIC2 round 1, part C: alerts, status dialog TRIAL end, journals (C-1 .. C-19, c1 .. c22), live on the mock
// app :5173 at 1280 x 900 (full) and 390 x 844 (look + overflow). Writes are kept in the in-memory mock by
// client-side navigation only. Usage: node scripts/parity/gates/lic/r1/part-c/gate-c.mjs. Out: ./out/gate-c.json.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { APP, chromium, wait } from '../../../../agv/sa/lib.mjs';

const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const shot = (name) => fileURLToPath(new URL(name, outDir));

const browser = await chromium.launch();
const r = {};

function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
const az = (iso) => iso.split('-').reverse().join('.');

async function go(page, path) {
  await page.evaluate((p) => {
    history.pushState({}, '', p);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(1300);
}
const lines = (page, re) =>
  page.evaluate(
    (src) => document.body.innerText.split('\n').filter((l) => new RegExp(src).test(l)),
    re,
  );
const overflow = (page) =>
  page.evaluate(() => ({
    doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    dialog: [...document.querySelectorAll('[role=dialog]')].map((d) => d.scrollWidth - d.clientWidth),
  }));
async function tab(page, name) {
  await page.getByRole('tab', { name }).click();
  await wait(800);
}
const dialogText = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].map((d) =>
      d.innerText.replace(/\s+/g, ' ').slice(0, 500),
    ),
  );
const toasts = (page) => page.evaluate(() => window.__g?.toasts ?? []);
/** The alert boxes of the profile head: text + computed colours. */
const alertBoxes = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('main *')]
      .filter(
        (e) =>
          /Ödəniş gecikib|Ödəniş yaxınlaşır|Ödəniş qeydi yoxdur|Sınaq müddəti|Hesab dondurulub|Bağ limiti dolub|Uzun müddət/.test(
            e.innerText ?? '',
          ) &&
          e.children.length > 0 &&
          e.innerText.length < 200 &&
          getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)',
      )
      .map((e) => ({
        text: e.innerText.replace(/\s+/g, ' '),
        bg: getComputedStyle(e).backgroundColor,
        color: getComputedStyle(e).color,
        w: Math.round(e.getBoundingClientRect().width),
      })),
  );

async function signIn(page) {
  await page.goto(APP + '/login');
  await page.locator('input[type=email], input[name=email]').first().fill('sahib@shoomla.az');
  await page.locator('input[type=password]').first().fill('demo1234');
  await page.locator('button[type=submit]').first().click();
  await wait(2500);
  await page.evaluate(() => {
    window.__gateC = 1;
  });
  await go(page, '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await page.getByRole('button', { name: /Daxil ol/ }).click();
  await wait(2000);
}

/**
 * page.route never sees what the MSW service worker answers, so the requests are wrapped in the page: a status PATCH
 * is recorded and answered by `__g.mode`; listed GET answers get `__g.inject[key]` rows put first.
 */
async function installHook(page) {
  await page.evaluate(() => {
    if (window.__g) return;
    window.__g = { mode: 'pass', patches: [], inject: {}, injected: 0, toasts: [] };
    setInterval(() => {
      for (const t of document.querySelectorAll('[role=status],[role=alert]')) {
        const x = t.innerText.replace(/\s+/g, ' ');
        if (!window.__g.toasts.includes(x)) window.__g.toasts.push(x);
      }
    }, 100);
    const orig = window.fetch.bind(window);
    window.fetch = async (input, init = {}) => {
      const url = typeof input === 'string' ? input : input.url;
      const path = url.split('?')[0];
      const method = (init.method ?? 'GET').toUpperCase();
      const g = window.__g;
      if (method === 'PATCH' && /\/platform\/organizations\/[^/]+\/status$/.test(path)) {
        g.patches.push({ mode: g.mode, body: JSON.parse(init.body ?? 'null'), at: Date.now() });
        const json = (status, body) =>
          new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
        if (g.mode === '500') return json(500, { error: { code: 'INTERNAL', message: 'x', requestId: 'g' } });
        if (g.mode === '422past' || g.mode === '422req')
          return json(422, { error: {
            code: 'VALIDATION',
            message: 'trialUntil',
            requestId: 'g',
            rule: g.mode === '422past' ? 'platform-trial-until-past' : 'platform-trial-until',
            details: { field: 'trialUntil' },
          } });
        if (g.mode === 'delay') await new Promise((r) => setTimeout(r, 1500));
      }
      const res = await orig(input, init);
      const key = Object.keys(g.inject).find((k) => new RegExp(k).test(path));
      if (method !== 'GET' || !key || !res.ok) return res;
      const body = await res.clone().json();
      const listKey = Array.isArray(body) ? null : Object.keys(body).find((x) => Array.isArray(body[x]));
      const list = listKey ? body[listKey] : body;
      if (list.length > 0) {
        list.unshift(...g.inject[key].map((row) => ({ ...list[0], ...row })));
        g.injected += 1;
      }
      return new Response(JSON.stringify(body), { status: res.status, headers: res.headers });
    };
  });
}
const setMode = (page, mode) => page.evaluate((m) => (window.__g.mode = m), mode);
const patchesOf = (page) => page.evaluate(() => window.__g.patches);

async function openProfile(page, id) {
  await go(page, `/platform/customers/${id}`);
  await page.getByRole('tablist').waitFor();
}

async function auditBoth(page, k, tagName) {
  // c21: the customer's own journal, the selected orchard first, then «Bütün bağlar».
  await go(page, '/audit');
  await wait(1200);
  const rowsOf = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('tr, [role=row], li, article')]
        .filter((e) => /PT-777|Shoomla dəstək/.test(e.innerText) && e.innerText.length < 700)
        .map((e) => e.innerText.replace(/\s+/g, ' ').trim()),
    );
  const trigger = page.getByRole('button', { name: /^Bağ seçimi/ });
  k[`${tagName}_farmLabel`] = await trigger.getAttribute('aria-label');
  k[`${tagName}_oneFarm`] = await rowsOf();
  await trigger.click();
  await wait(500);
  const all = page.getByRole('menuitemradio', { name: /Bütün bağlar/ });
  k[`${tagName}_allOffered`] = (await all.count()) > 0;
  if (k[`${tagName}_allOffered`]) {
    await all.click();
    await wait(1800);
    k[`${tagName}_allFarms`] = await rowsOf();
    k[`${tagName}_allFarmsRed`] = await page.evaluate(() =>
      [...document.querySelectorAll('*')]
        .filter((c) => c.children.length === 0 && /ləğv edildi/.test(c.textContent))
        .map((c) => getComputedStyle(c).color),
    );
    k[`${tagName}_overflow`] = await overflow(page);
    await page.screenshot({ path: shot(`audit-all-${tagName}.png`) });
  } else {
    await page.keyboard.press('Escape');
  }
}

async function recordAndVoid(page, k) {
  await openProfile(page, 'org-1');
  await tab(page, 'Lisenziya');
  await page.getByRole('button', { name: 'Ödəniş qeyd et' }).first().click();
  const dlg = page.getByRole('dialog');
  await dlg.waitFor();
  await dlg.getByLabel(/Köçürmə tarixi/).fill(day(0));
  await dlg.getByLabel(/Məbləğ, ₼/).fill('250,50');
  await dlg.getByLabel(/Ödənilib \(tarixə qədər\)/).fill(day(400));
  await dlg.getByLabel(/Qəbz/).fill('PT-777');
  await dlg.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(1500);
  await page.getByRole('button', { name: 'Ləğv et' }).first().click();
  const vd = page.getByRole('dialog');
  await vd.waitFor();
  await vd.getByLabel(/Səbəb/).fill('Səhv məbləğ yazılıb');
  await vd.getByRole('button', { name: /Ləğv et/ }).last().click();
  await wait(1500);
  await tab(page, 'Platforma tarixçəsi');
  k.c18_c19_history = await lines(page, 'PT-777');
  await tab(page, 'Aktivlik');
  k.c21_profileActivity = await lines(page, 'PT-777');
}

// ---------- 1280: full pass ----------
{
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  page.setDefaultTimeout(8000);
  const k = { pageErrors: [], consoleErrors: [] };
  r['1280'] = k;
  page.on('pageerror', (e) => k.pageErrors.push(String(e).slice(0, 300)));
  page.on('console', (m) => m.type() === 'error' && k.consoleErrors.push(m.text().slice(0, 300)));
  const step = async (name, fn) => {
    try {
      await fn();
    } catch (e) {
      k[`${name}_error`] = String(e).slice(0, 400);
      await page.keyboard.press('Escape').catch(() => {});
    }
  };
  await signIn(page);

  // c1 .. c7: profile alerts
  for (const id of ['org-1', 'org-2', 'org-3', 'org-4']) {
    await step(`alerts_${id}`, async () => {
      await openProfile(page, id);
      k[`alerts_${id}`] = await alertBoxes(page);
    });
  }
  // c8: İcmal
  await step('c8', async () => {
    await go(page, '/platform');
    k.c8 = await page.evaluate(() => { const t = document.body.innerText; const i = t.indexOf('Diqqət tələb edir'); return t.slice(i, i + 900).split('\n').filter(Boolean); });
  });
  // C-8: customers list «Vəziyyət»
  await step('c8list', async () => {
    await go(page, '/platform/customers');
    k.c8list = await lines(page, 'Risk|Diqqət|Sağlam');
  });

  // c9 .. c16, c13: status dialog on org-1 (ACTIVE) with the PATCH intercepted
  const oldDiff = [
    { field: 'plan', old: 'BASIC', new: 'PRO' },
    { field: 'startsOn', old: '2026-01-01', new: '2026-02-01' },
    { field: 'expiresOn', old: '2026-12-01', new: '2027-12-01' },
  ];
  await installHook(page);
  await page.evaluate((d) => {
    window.__g.inject = {
      '/platform/audit$': [
        { id: 'old-1', action: 'lic', operation: null, sourceModule: null, reason: 'Köhnə tarif', diff: [...d, { field: 'farmLimit', old: 2, new: 3 }] },
        { id: 'old-2', action: 'lic', operation: null, sourceModule: null, reason: 'Köhnə müddət', diff: d },
      ],
      '/platform/organizations/org-1/audit-entries$': [
        { id: 'old-3', sourceModule: 'platform', operation: 'organization_licence_changed', reason: 'Köhnə', diff: d },
      ],
      '^(?!.*platform).*/audit$': [
        { id: 'old-4', actorKind: 'PLATFORM', actorId: null, actorRole: null, farmId: null, sourceModule: 'platform', operation: 'organization_licence_changed', reason: 'Köhnə', diff: d, errorCode: null, rule: null, docNo: null },
      ],
    };
  }, oldDiff);
  const count = async () => (await patchesOf(page)).length;
  await step('status', async () => {
    await openProfile(page, 'org-1');
    await page.getByRole('button', { name: 'Dondur', exact: true }).click();
    const sd = page.getByRole('dialog');
    await sd.waitFor();
    const sel = sd.getByLabel(/Yeni status/);
    k.c9_options = await sel.evaluate((s) => [...s.options].map((o) => `${o.value}:${o.text}`));
    k.c9_before = await dialogText(page);
    await sel.selectOption('TRIAL');
    await wait(300);
    const date = sd.getByLabel(/Sınaq bitir/);
    k.c9_after = await dialogText(page);
    k.c9_date = { value: await date.inputValue(), min: await date.getAttribute('min'), type: await date.getAttribute('type') };
    k.c9_title = await page.evaluate(() => document.querySelector('[role=dialog] h2')?.textContent);
    await sd.getByLabel(/Səbəb/).fill('Pilot başlayır');
    // c10 empty date
    await sd.getByRole('button', { name: 'Sınağa keçir' }).click();
    await wait(400);
    k.c10 = { text: await dialogText(page), patches: await count() };
    // c11 yesterday
    await date.fill(day(-1));
    await sd.getByRole('button', { name: 'Sınağa keçir' }).click();
    await wait(400);
    k.c11 = { text: await dialogText(page), patches: await count() };
    // c12 a date, back to «Dondurulub»; 500 answers so nothing is written
    await date.fill(day(10));
    await sel.selectOption('SUSPENDED');
    await wait(300);
    k.c12_dateFields = await sd.getByLabel(/Sınaq bitir/).count();
    await setMode(page, '500');
    await sd.getByRole('button', { name: /Dondur/ }).last().click();
    await wait(800);
    k.c12_body = (await patchesOf(page)).at(-1);
    k.c15 = await dialogText(page);
    // c14: 422 on trialUntil, both rules
    await sel.selectOption('TRIAL');
    await wait(300);
    k.c14_dateKept = await sd.getByLabel(/Sınaq bitir/).inputValue();
    await setMode(page, '422past');
    await sd.getByRole('button', { name: 'Sınağa keçir' }).click();
    await wait(800);
    k.c14_past = { text: await dialogText(page), body: (await patchesOf(page)).at(-1) };
    await setMode(page, '422req');
    await sd.getByRole('button', { name: 'Sınağa keçir' }).click();
    await wait(800);
    k.c14_req = await dialogText(page);
    // c16: Escape with the date picked (dirty) -> ask
    await page.keyboard.press('Escape');
    await wait(500);
    k.c16_escape = await dialogText(page);
    // keep editing (the confirm's cancel-ish button), then outside click
    const keep = page.getByRole('button', { name: /Davam et|Redaktəyə qayıt|Geri|Ləğv et|Xeyr/ });
    k.c16_keepButtons = await keep.allInnerTexts();
    await page.keyboard.press('Escape');
    await wait(400);
    k.c16_afterSecondEscape = await dialogText(page);
    await page.mouse.click(5, 5);
    await wait(500);
    k.c16_outside = await dialogText(page);
    await page.keyboard.press('Escape');
    await wait(400);
    k.c16_end = await dialogText(page);
  });
  // c13: a fresh dialog, valid, double click with a slow answer
  await step('c13', async () => {
    if ((await page.getByRole('dialog').count()) > 0) {
      await page.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click();
      await wait(400);
      await page.getByRole('button', { name: 'Bəli, bağla' }).click();
      await wait(400);
      k.c16_cancelClosed = (await page.getByRole('dialog').count()) === 0;
    }
    await openProfile(page, 'org-1');
    await page.getByRole('button', { name: 'Dondur', exact: true }).click();
    const sd = page.getByRole('dialog');
    await sd.getByLabel(/Yeni status/).selectOption('TRIAL');
    await sd.getByLabel(/Sınaq bitir/).fill(day(10));
    await sd.getByLabel(/Səbəb/).fill('Pilot başlayır');
    await setMode(page, 'delay');
    const before = await count();
    const ok = sd.getByRole('button', { name: 'Sınağa keçir' });
    await ok.dblclick();
    await wait(200);
    k.c13_busy = await ok.evaluate((b) => ({ disabled: b.disabled, aria: b.getAttribute('aria-busy'), text: b.innerText }));
    await wait(2200);
    k.c13_patches = (await patchesOf(page)).slice(before);
    k.c13_toast = await toasts(page);
    k.c13_dialogOpen = await page.getByRole('dialog').count();
    await tab(page, 'Lisenziya');
    k.c13_tab = await lines(page, 'Sınaq bitir|Sınaq');
    await tab(page, 'Platforma tarixçəsi');
    k.c13_history = await lines(page, 'Aktiv → Sınaq');
    k.c13_expected = `Aktiv → Sınaq · sınaq: — → ${az(day(10))}`;
  });
  // c17: org-3 TRIAL, extend
  await step('c17', async () => {
    await setMode(page, 'pass');
    await openProfile(page, 'org-3');
    k.c7_alerts = await alertBoxes(page);
    await page.getByRole('button', { name: 'Dondur', exact: true }).click();
    const sd = page.getByRole('dialog');
    const sel = sd.getByLabel(/Yeni status/);
    k.c17_options = await sel.evaluate((s) => [...s.options].map((o) => `${o.value}:${o.text}`));
    await sel.selectOption('TRIAL');
    await wait(300);
    k.c17_title = await page.evaluate(() => document.querySelector('[role=dialog] h2')?.textContent);
    k.c17_prefill = await sd.getByLabel(/Sınaq bitir/).inputValue();
    await sd.getByLabel(/Səbəb/).fill('Sınaq uzadılır');
    const before = await count();
    await sd.getByRole('button', { name: 'Uzat' }).click();
    await wait(500);
    k.c17_same = { text: await dialogText(page), patches: (await count()) - before };
    await sd.getByLabel(/Sınaq bitir/).fill(day(20));
    await sd.getByRole('button', { name: 'Uzat' }).click();
    await wait(1500);
    k.c17_body = (await patchesOf(page)).at(-1);
    k.c17_toast = await toasts(page);
    k.c17_alertsAfter = await alertBoxes(page);
    await tab(page, 'Platforma tarixçəsi');
    k.c17_history = await lines(page, 'sınaq:');
  });

  // c18, c19, c20, c21 (+ the orchard scopes)
  await step('c18', () => recordAndVoid(page, k));
  await step('c20', async () => {
    await go(page, '/platform/audit');
    k.c20_all = await lines(page, 'PT-777');
  });
  await step('c21', () => auditBoth(page, k, 'c21'));

  // Old rows carrying plan / startsOn / expiresOn on the three journals, injected into the answers
  await step('old', async () => {
    await go(page, '/platform/audit');
    k.old_platformAudit = await lines(page, 'Köhnə');
    await openProfile(page, 'org-1');
    await tab(page, 'Platforma tarixçəsi');
    k.old_history = await lines(page, 'Köhnə');
    await tab(page, 'Aktivlik');
    k.old_activity = await lines(page, 'Köhnə');
    await go(page, '/audit');
    await wait(1500);
    k.old_tenantAudit = await lines(page, 'Köhnə|tarif|plan|startsOn|expiresOn');
    k.old_errorBoundary = await lines(page, 'xəta|Xəta|Something went wrong');
    k.injected = await page.evaluate(() => window.__g.injected);
    // open the detail card of the old row
    const row = page.locator('tr', { hasText: 'Köhnə' }).first();
    if ((await row.count()) > 0) {
      await row.getByRole('button').first().click().catch(() => {});
      await wait(800);
      k.old_tenantDetail = await dialogText(page);
      await page.keyboard.press('Escape');
    }
  });
  await page.screenshot({ path: shot('old-tenant-1280.png') });
  await page.close();
}

// ---------- 390: look and overflow ----------
{
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  page.setDefaultTimeout(8000);
  const k = { pageErrors: [] };
  r['390'] = k;
  page.on('pageerror', (e) => k.pageErrors.push(String(e).slice(0, 300)));
  const step = async (name, fn) => {
    try {
      await fn();
    } catch (e) {
      k[`${name}_error`] = String(e).slice(0, 400);
      await page.keyboard.press('Escape').catch(() => {});
    }
  };
  await signIn(page);
  for (const id of ['org-2', 'org-3', 'org-4']) {
    await step(`alerts_${id}`, async () => {
      await openProfile(page, id);
      k[`alerts_${id}`] = await alertBoxes(page);
      k[`overflow_${id}`] = await overflow(page);
    });
  }
  await step('icmal', async () => {
    await go(page, '/platform');
    k.icmalOverflow = await overflow(page);
  });
  await step('dialog', async () => {
    await openProfile(page, 'org-3');
    await page.getByRole('button', { name: 'Dondur', exact: true }).click();
    const sd = page.getByRole('dialog');
    await sd.getByLabel(/Yeni status/).selectOption('TRIAL');
    await wait(400);
    k.dialog = await dialogText(page);
    k.dialogOverflow = await overflow(page);
    k.dialogDateBox = await sd.getByLabel(/Sınaq bitir/).evaluate((e) => {
      const b = e.getBoundingClientRect();
      return { x: Math.round(b.x), w: Math.round(b.width), h: Math.round(b.height) };
    });
    await page.screenshot({ path: shot('status-trial-390.png') });
    await page.keyboard.press('Escape');
    await wait(400);
    // not dirty after the select changed? (status !== preset makes it dirty) -> a confirm may show
    k.dialogAfterEscape = await dialogText(page);
  });
  await step('c18', () => recordAndVoid(page, k));
  await step('c21', () => auditBoth(page, k, 'c21'));
  await page.close();
}

await browser.close();
writeFileSync(new URL('gate-c.json', outDir), JSON.stringify(r, null, 2));
console.log('done');
