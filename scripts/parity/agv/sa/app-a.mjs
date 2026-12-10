// AGV4-SA part A: live run of the app Super Admin (/platform, MSW mock), 1280 and 390.
// Usage: node scripts/parity/agv/sa/app-a.mjs [1280|390|expiry]   (app on :5173). Out: out/app-a-<w>.json
// A failed request is forced by a fetch wrapper (window.__fail = regex source), so MSW keeps its state.
import { APP, buttonBoxes, chromium, measure, save, stepper, wait } from './lib.mjs';

async function newPage(browser, width, height, clock = false) {
  const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
  await context.addInitScript(() => {
    const orig = window.fetch.bind(window);
    window.__fail = null;
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (window.__fail && new RegExp(window.__fail).test(url)) {
        return Promise.resolve(new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'forced by parity script' } }), { status: 500, headers: { 'content-type': 'application/json' } }));
      }
      return orig(input, init);
    };
  });
  const page = await context.newPage();
  if (clock) await page.clock.install();
  return { context, page };
}

const fail = (page, re) => page.evaluate((r) => { window.__fail = r; }, re);
const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.replace(/\s+/g, ' ').trim()));
const mainText = (page) => page.evaluate(() => document.querySelector('main')?.innerText ?? null);
const dialogText = (page) => page.evaluate(() => document.querySelector('[role="dialog"]')?.innerText ?? null);
const navText = (page) => page.evaluate(() => [...document.querySelectorAll('nav[aria-label] a')].map((a) => a.innerText.replace(/\s+/g, ' ').trim()));
const bannerText = (page) => page.evaluate(() => {
  const el = [...document.querySelectorAll('[role="status"]')].find((d) => d.className.includes('border-amber-400'));
  return el ? el.innerText.replace(/\s+/g, ' ').trim() : null;
});
const rows = (page) => page.evaluate(() => [...document.querySelectorAll('main tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').trim().slice(0, 90)));
const pager = (page) => page.evaluate(() => {
  const b = [...document.querySelectorAll('main button')].find((x) => x.innerText.trim() === 'Növbəti');
  return b ? b.closest('div.flex.items-center.justify-between')?.innerText.replace(/\s+/g, ' ') : null;
});
const nav = async (page, label) => {
  await page.locator('nav[aria-label] a', { hasText: label }).first().click();
  await wait(700);
};
const btn = (page, name) => page.getByRole('button', { name, exact: true });

async function login(page) {
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await btn(page, 'Daxil ol').click();
  await page.waitForURL(/\/platform$/);
  await wait(900);
}

async function startSession(page, orgName, mode, reason) {
  await nav(page, 'Müştərilər');
  await page.locator('main tbody tr', { hasText: orgName }).first().click();
  await wait(700);
  await btn(page, 'Profilə daxil ol').click();
  await wait(300);
  if (mode === 'B') await page.locator('[role="dialog"] select').selectOption('B');
  if (reason) await page.locator('[role="dialog"] textarea').fill(reason);
  await page.locator('[role="dialog"]').getByRole('button', { name: 'Sessiyanı başlat' }).click();
  await wait(900);
}

async function run(width, height) {
  const r = {};
  const step = stepper(r);
  const browser = await chromium.launch();
  try {
    const { context, page } = await newPage(browser, width, height);
    const downloads = [];
    page.on('download', (d) => downloads.push(d.suggestedFilename()));

    // Sign-in page
    await page.goto(APP + '/platform/login');
    await wait(1200);
    await step('login.text', () => page.evaluate(() => document.body.innerText));
    await step('login.measure', () => measure(page, { card: 'div.max-w-md', email: 'input[type="email"]', submit: 'button[type="submit"]' }));
    await step('login.empty', async () => { await btn(page, 'Daxil ol').click(); await wait(300); return page.locator('[role="alert"]').innerText(); });
    await step('login.spacesEmail', async () => { await page.getByLabel('E-poçt').fill('   '); await page.getByLabel('Şifrə').fill('x'); await btn(page, 'Daxil ol').click(); await wait(300); return page.locator('[role="alert"]').innerText(); });
    await step('login.wrong', async () => { await page.getByLabel('E-poçt').fill('admin@shoomla.az'); await page.getByLabel('Şifrə').fill('wrong'); await btn(page, 'Daxil ol').click(); await wait(800); return page.locator('[role="alert"]').innerText(); });
    await step('login.serverError', async () => {
      await fail(page, '/platform/auth/login');
      await page.getByLabel('Şifrə').fill('demo1234');
      await btn(page, 'Daxil ol').click();
      await wait(800);
      await fail(page, null);
      return page.locator('[role="alert"]').innerText();
    });
    // Overview read fails first (state "failed read"), then retry.
    await step('login.okDoubleClick_overviewFail', async () => {
      await fail(page, '/platform/statistics');
      await btn(page, 'Daxil ol').dblclick();
      await page.waitForURL(/\/platform$/);
      await wait(1500);
      const failed = await mainText(page);
      await fail(page, null);
      const retry = page.locator('main button').first();
      const retryLabel = await retry.innerText();
      await retry.click();
      await wait(1200);
      return { failed, retryLabel, url: page.url() };
    });

    await page.evaluate(() => { window.__mark = 1; });
    // Shell
    await step('shell.header', () => page.evaluate(() => document.querySelector('header').innerText));
    await step('shell.nav', () => navText(page));
    await step('shell.measure', () => measure(page, { header: 'header', nav: 'nav[aria-label]', navList: 'nav[aria-label] ul', main: 'main', h1: 'main h1' }));
    await step('shell.navBoxes', () => buttonBoxes(page, 'nav[aria-label]'));

    // Overview
    await step('icmal.main', () => mainText(page));
    await step('icmal.measure', () => measure(page, { kpiGrid: 'main .grid', table: 'main table', firstCard: 'main .grid > div' }));
    await step('icmal.alertClick', async () => {
      const b = page.locator('main ul button').first();
      const t = await b.innerText();
      await b.click();
      await wait(800);
      const url = page.url();
      await nav(page, 'İcmal');
      return { clicked: t, url };
    });

    // Customers: failed read first, then the list
    await step('cust.failed', async () => {
      await fail(page, '/platform/organizations\\?');
      await nav(page, 'Müştərilər');
      await wait(800);
      const failed = await mainText(page);
      await fail(page, null);
      await page.locator('main button', { hasText: /Yenidən|cəhd/ }).first().click().catch(() => {});
      await wait(900);
      return failed;
    });
    await step('cust.main', () => mainText(page));
    await step('cust.selects', () => page.evaluate(() => [...document.querySelectorAll('main select')].map((s) => [...s.options].map((o) => o.text))));
    await step('cust.measure', () => measure(page, { header: 'main header, main > div > div:first-child', chips: 'main button[aria-pressed]', search: 'main input', table: 'main table', tableWrap: 'main .overflow-x-auto' }));
    await step('cust.chipBoxes', () => page.evaluate(() => [...document.querySelectorAll('main button[aria-pressed]')].map((b) => { const q = b.getBoundingClientRect(); return { t: b.innerText, h: Math.round(q.height), w: Math.round(q.width) }; })));
    const search = page.locator('main input').first();
    for (const [k, v] of [['search1char', 'q'], ['searchRegion', 'Quba'], ['searchEmail', 'xacmaz'], ['searchNone', 'zzzz'], ['searchSpaces', '   ']]) {
      await step(`cust.${k}`, async () => { await search.fill(v); await wait(900); return { rows: await rows(page), empty: (await mainText(page)).slice(-160) }; });
    }
    await step('cust.searchClear', async () => { await search.fill(''); await wait(800); return page.evaluate(() => !window.__mark); });
    await step('cust.chips', async () => {
      const out = {};
      const chips = page.locator('main button[aria-pressed]');
      const n = await chips.count();
      for (let i = 0; i < n; i++) {
        const label = (await chips.nth(i).innerText()).replace(/\s+/g, ' ');
        await chips.nth(i).click();
        await wait(700);
        out[label] = await rows(page);
      }
      await chips.first().click();
      await wait(600);
      return out;
    });
    await step('cust.crop', async () => {
      const out = {};
      const opts = await page.evaluate(() => [...document.querySelectorAll('main select')[0].options].map((o) => o.value));
      for (const v of opts) {
        await page.locator('main select').nth(0).selectOption(v);
        await wait(600);
        out[v || 'all'] = (await rows(page)).length;
      }
      await page.locator('main select').nth(0).selectOption('');
      return out;
    });
    await step('cust.sort', async () => {
      const out = {};
      const opts = await page.evaluate(() => [...document.querySelectorAll('main select')[1].options].map((o) => o.value));
      for (const v of opts) {
        await page.locator('main select').nth(1).selectOption(v);
        await wait(600);
        out[v] = (await rows(page)).map((x) => x.split(' ').slice(0, 3).join(' '));
      }
      await page.locator('main select').nth(1).selectOption('area');
      await wait(500);
      return out;
    });
    await step('cust.pagerOnePage', () => pager(page));
    await step('cust.csv', async () => {
      const n0 = downloads.length;
      await page.getByRole('button', { name: 'CSV ixrac' }).click();
      await wait(1200);
      return { toasts: await toasts(page), downloads: downloads.slice(n0) };
    });
    await step('cust.csvDouble', async () => {
      const n0 = downloads.length;
      await page.getByRole('button', { name: 'CSV ixrac' }).dblclick();
      await wait(1500);
      return { downloadsAdded: downloads.length - n0 };
    });
    await step('cust.csvFail', async () => {
      await fail(page, '/platform/exports');
      await page.getByRole('button', { name: 'CSV ixrac' }).click();
      await wait(900);
      await fail(page, null);
      return toasts(page);
    });
    await step('cust.create', async () => {
      const out = {};
      await btn(page, 'Yeni müştəri').click();
      await wait(400);
      out.dialog = await dialogText(page);
      out.measure = await measure(page, { dialog: '[role="dialog"]' });
      await page.locator('[role="dialog"]').getByRole('button', { name: 'Yarat' }).click();
      await wait(300);
      out.empty = await page.locator('[role="dialog"] [role="alert"]').innerText().catch(() => null);
      await page.locator('[role="dialog"] input').first().fill('Typed name');
      await page.keyboard.press('Escape');
      await wait(400);
      out.escapeWithInput = (await dialogText(page)) === null ? 'closed, typed input lost' : 'stays open';
      await btn(page, 'Yeni müştəri').click();
      await wait(300);
      const inputs = page.locator('[role="dialog"] input');
      await inputs.nth(0).fill('Test MMC');
      await inputs.nth(1).fill('Test Sahib');
      await inputs.nth(2).fill('not-an-email');
      await page.locator('[role="dialog"]').getByRole('button', { name: 'Yarat' }).click();
      await wait(900);
      out.badEmail = await page.locator('[role="dialog"] [role="alert"]').innerText().catch(() => null);
      out.badEmailDialog = (await dialogText(page))?.slice(0, 200) ?? null;
      await page.keyboard.press('Escape');
      await wait(300);
      if (await dialogText(page)) await page.locator('[role="dialog"]').getByRole('button', { name: /Bağla|Ləğv et/ }).first().click();
      return out;
    });
    await step('cust.createMany', async () => {
      const added = [];
      for (let i = 1; i <= 8; i++) {
        await btn(page, 'Yeni müştəri').click();
        await wait(300);
        const inputs = page.locator('[role="dialog"] input');
        await inputs.nth(0).fill(`Parity Bağ ${i}`);
        await inputs.nth(1).fill(`Sahib ${i}`);
        await inputs.nth(2).fill(`sahib${i}@parity.az`);
        await page.locator('[role="dialog"]').getByRole('button', { name: 'Yarat' }).click();
        await wait(900);
        if (i === 1) added.push({ invite: await dialogText(page), toasts: await toasts(page) });
        await page.locator('[role="dialog"]').getByRole('button', { name: 'Bağla' }).first().click();
        await wait(300);
      }
      await wait(700);
      const p1 = await pager(page);
      const r1 = (await rows(page)).length;
      await btn(page, 'Növbəti').click();
      await wait(800);
      const p2 = await pager(page);
      const r2 = (await rows(page)).length;
      await btn(page, 'Əvvəlki').click();
      await wait(600);
      return { added, p1, r1, p2, r2, sub: await page.evaluate(() => document.querySelector('main h1')?.parentElement?.innerText) };
    });
    await step('cust.rowClick', async () => {
      await page.locator('main tbody tr td').nth(2).click();
      await wait(800);
      const url = page.url();
      await page.goBack();
      await wait(800);
      return url;
    });

    // Sessions: failed read first
    await step('sess.failed', async () => {
      await fail(page, '/platform/sessions');
      await nav(page, 'Sessiyalar');
      await wait(900);
      const t = await mainText(page);
      await fail(page, null);
      await page.locator('main button').first().click().catch(() => {});
      await wait(900);
      return t;
    });
    await step('sess.pageEmptyLive', () => mainText(page));
    await step('sess.start', async () => {
      await startSession(page, 'Şəfa Bağları', 'A', '  1234567890  ');
      const t0 = await bannerText(page);
      const ts = await toasts(page);
      await wait(2100);
      return { toasts: ts, banner: t0, banner2s: await bannerText(page), profileHead: await page.evaluate(() => document.querySelector('main')?.innerText.slice(0, 400)) };
    });
    await step('sess.measureBanner', () => measure(page, { banner: '[role="status"].border-amber-400, div.border-amber-400[role="status"]' }));
    await step('sess.bannerButtons', () => page.evaluate(() => {
      const el = [...document.querySelectorAll('[role="status"]')].find((d) => d.className.includes('border-amber-400'));
      return el ? [...el.querySelectorAll('button')].map((b) => { const q = b.getBoundingClientRect(); return { t: b.innerText, w: Math.round(q.width), h: Math.round(q.height), x: Math.round(q.x), y: Math.round(q.y), disabled: b.disabled }; }) : null;
    }));
    await step('sess.nav', () => navText(page));
    await step('sess.otherProfile', async () => {
      await nav(page, 'Müştərilər');
      await page.locator('main tbody tr', { hasText: 'Xaçmaz' }).first().click();
      await wait(800);
      const b = page.locator('main button', { hasText: /Profilə daxil ol|Sessiya aktivdir/ }).first();
      return { label: await b.innerText(), disabled: await b.isDisabled() };
    });
    await step('sess.extend', async () => {
      const out = [];
      for (let i = 0; i < 7; i++) {
        const b = page.locator('[role="status"] button', { hasText: '+15 dəq' }).first();
        const disabled = await b.isDisabled();
        if (!disabled) await b.click();
        await wait(700);
        out.push({ disabledBefore: disabled, toasts: await toasts(page), banner: await bannerText(page) });
      }
      return out;
    });
    await step('sess.pageLive', async () => { await nav(page, 'Sessiyalar'); return mainText(page); });
    await step('sess.pageMeasure', () => measure(page, { liveCard: 'main .border-amber-300', table: 'main table' }));
    await step('tenant.supportBar', async () => {
      const open = page.locator('[role="status"] button', { hasText: 'Müştəri panelinə keç' });
      if (!(await open.count())) return { openButton: false };
      await open.click();
      await wait(2500);
      const url = page.url();
      const bar = await page.evaluate(() => {
        const el = [...document.querySelectorAll('[role="status"]')].find((d) => d.className.includes('fixed'));
        if (!el) return null;
        const q = el.getBoundingClientRect();
        return { text: el.innerText.replace(/\s+/g, ' '), x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height), btns: [...el.querySelectorAll('button')].map((b) => { const z = b.getBoundingClientRect(); return { t: b.innerText, w: Math.round(z.width), h: Math.round(z.height), disabled: b.disabled }; }) };
      });
      const ring = await page.evaluate(() => !!document.querySelector('.ring-amber-400'));
      await page.locator('[role="status"] button', { hasText: 'Sessiyanı bitir' }).click();
      await wait(1800);
      return { url, bar, ring, backUrl: page.url(), bannerAfter: await bannerText(page), toasts: await toasts(page) };
    });
    await step('sess.endViaBanner', async () => {
      await startSession(page, 'Xaçmaz', 'B', null);
      const banner = await bannerText(page);
      await page.locator('[role="status"] button', { hasText: 'Sessiyanı bitir' }).click();
      await wait(900);
      return { banner, toasts: await toasts(page), bannerAfter: await bannerText(page) };
    });
    await step('sess.endFail', async () => {
      await startSession(page, 'Xaçmaz', 'B', null);
      await fail(page, '/end');
      await page.locator('[role="status"] button', { hasText: 'Sessiyanı bitir' }).click();
      await wait(900);
      await fail(page, null);
      const t = await toasts(page);
      const b = await bannerText(page);
      await page.locator('[role="status"] button', { hasText: 'Sessiyanı bitir' }).click();
      await wait(900);
      return { toasts: t, bannerStill: b };
    });
    await step('sess.endFromSessionsPage', async () => {
      await startSession(page, 'Xaçmaz', 'B', null);
      await nav(page, 'Sessiyalar');
      const live = await page.evaluate(() => document.querySelector('main .border-amber-300')?.innerText);
      await page.locator('main button', { hasText: 'Sessiyanı bitir' }).click();
      await wait(900);
      return { live, toasts: await toasts(page), after: (await mainText(page)).slice(0, 300) };
    });
    await step('sess.history', () => mainText(page));

    // Licences: failed read first
    await step('lic.failed', async () => {
      await fail(page, '/platform/organizations\\?.*limit=100');
      await nav(page, 'Lisenziya');
      await wait(900);
      const t = await mainText(page);
      await fail(page, null);
      await page.locator('main button').first().click().catch(() => {});
      await wait(900);
      return t;
    });
    await step('lic.main', () => mainText(page));
    await step('lic.measure', () => measure(page, { kpis: 'main .grid', table: 'main table', wrap: 'main .overflow-x-auto' }));
    await step('lic.editOpens', async () => {
      await btn(page, 'Dəyiş').first().click();
      await wait(400);
      const t = (await dialogText(page))?.slice(0, 160);
      await page.keyboard.press('Escape');
      return t;
    });

    // Audit: failed read first
    await step('audit.failed', async () => {
      await fail(page, '/platform/audit');
      await nav(page, 'Platforma auditi');
      await wait(900);
      const t = await mainText(page);
      await fail(page, null);
      await page.locator('main button').first().click().catch(() => {});
      await wait(900);
      return t;
    });
    await step('audit.main', () => mainText(page));
    await step('audit.selects', () => page.evaluate(() => [...document.querySelectorAll('main select')].map((s) => [...s.options].map((o) => o.text))));
    await step('audit.measure', () => measure(page, { filters: 'main .grid', table: 'main table', wrap: 'main .overflow-x-auto' }));
    await step('audit.filters', async () => {
      const out = {};
      const opts = await page.evaluate(() => [...document.querySelectorAll('main select')[0].options].map((o) => o.value));
      for (const v of opts) {
        await page.locator('main select').nth(0).selectOption(v);
        await wait(600);
        out[v] = { rows: (await rows(page)).length, pager: await pager(page), first: (await rows(page))[0] ?? (await mainText(page)).slice(-80) };
      }
      await page.locator('main select').nth(0).selectOption('ALL');
      await wait(500);
      return out;
    });
    const aSearch = page.locator('main input').first();
    await step('audit.search', async () => {
      const out = {};
      for (const q of ['x', 'səbəb', 'Admin', 'Şəfa', '1234567890', 'zzzz']) {
        await aSearch.fill(q);
        await wait(900);
        out[q] = { rows: (await rows(page)).length, tail: (await mainText(page)).slice(-120) };
      }
      await aSearch.fill('');
      await wait(700);
      return out;
    });
    await step('audit.pager', async () => {
      const p1 = await pager(page);
      if (!p1) return { p1 };
      await btn(page, 'Növbəti').click();
      await wait(800);
      return { p1, p2: await pager(page), rows2: (await rows(page)).length };
    });
    await step('audit.csv', async () => {
      const n0 = downloads.length;
      await page.getByRole('button', { name: 'CSV ixrac' }).click();
      await wait(1200);
      return { toasts: await toasts(page), downloads: downloads.slice(n0) };
    });

    // Tenant: suspend org-1, sign out, then the tenant sign-in card
    await step('tenant.suspend', async () => {
      await nav(page, 'Müştərilər');
      await page.locator('main tbody tr', { hasText: 'Şəfa Bağları' }).first().click();
      await wait(800);
      await btn(page, 'Status dəyiş').click();
      await wait(300);
      const dlg = await dialogText(page);
      await page.locator('[role="dialog"] select').selectOption('SUSPENDED');
      await page.locator('[role="dialog"] textarea').fill('2 aydır ödəniş yoxdur');
      await page.locator('[role="dialog"]').getByRole('button', { name: 'Yadda saxla' }).click();
      await wait(900);
      return { dlg, toasts: await toasts(page) };
    });
    await step('shell.signOut', async () => {
      await btn(page, 'Çıxış').click();
      await wait(1000);
      const url = page.url();
      await page.goBack();
      await wait(800);
      return { url, afterBack: page.url() };
    });
    await step('tenant.frozenCard', async () => {
      await page.evaluate(() => { history.pushState({}, '', '/login'); dispatchEvent(new PopStateEvent('popstate')); });
      await wait(1500);
      const before = await page.evaluate(() => document.body.innerText.includes('Hesabınız dondurulub'));
      await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
      await page.getByLabel('Parol').fill('wrong-pass');
      await btn(page, 'Daxil ol').click();
      await wait(1000);
      const wrong = await page.locator('[role="alert"]').first().innerText().catch(() => null);
      await page.getByLabel('Parol').fill('demo1234');
      await btn(page, 'Daxil ol').click();
      await wait(1200);
      const card = await page.locator('[role="alert"]').first().innerText().catch(() => null);
      const box = await measure(page, { card: '[role="alert"]' });
      return { cardBeforeSubmit: before, wrong, card, box };
    });

    r.downloads = downloads;
    r.reloadedDuringRun = await page.evaluate(() => !window.__mark).catch(() => 'unknown');
    await context.close();
  } finally {
    await browser.close();
  }
  return r;
}

// Session expiry with a fake clock: banner and toast after 30 minutes.
async function expiryRun() {
  const r = {};
  const step = stepper(r);
  const browser = await chromium.launch();
  try {
    const { page } = await newPage(browser, 1280, 900, true);
    await login(page);
    await startSession(page, 'Şəfa Bağları', 'B', null);
    await step('before', () => bannerText(page));
    await step('after30m', async () => {
      await page.clock.fastForward('30:10');
      await wait(2500);
      return { banner: await bannerText(page), toasts: await toasts(page), nav: await navText(page) };
    });
    await step('sessionsPage', async () => { await nav(page, 'Sessiyalar'); return (await mainText(page)).slice(0, 500); });
  } finally {
    await browser.close();
  }
  return r;
}

const which = process.argv[2];
if (which === 'expiry') console.log(save('app-a-expiry.json', await expiryRun()));
for (const [w, h] of which === '390' ? [[390, 844]] : which === '1280' ? [[1280, 900]] : which === 'expiry' ? [] : [[1280, 900], [390, 844]]) {
  console.log(save(`app-a-${w}.json`, await run(w, h)));
}
