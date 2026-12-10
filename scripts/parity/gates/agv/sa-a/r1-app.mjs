// AGV SA-A gate round 1: live run of the app Super Admin after the part A / B2 fixes (MSW mock, :5173).
// Usage: node scripts/parity/gates/agv/sa-a/r1-app.mjs [1280|390|expiry]. Out: ./out/r1-app-<w>.json
// A failed request is forced by a fetch wrapper (window.__fail = regex source), so MSW keeps its state.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, measure, stepper, wait } from '../../../agv/sa/lib.mjs';

const APP = 'http://localhost:5173';
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const save = (name, data) => {
  const f = new URL(name, outDir);
  writeFileSync(f, JSON.stringify(data, null, 2));
  return f.pathname;
};

async function newPage(browser, width, height, clock = false) {
  const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
  await context.addInitScript(() => {
    const orig = window.fetch.bind(window);
    window.__fail = null;
    window.__reqs = [];
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      window.__reqs.push(url);
      if (window.__fail && new RegExp(window.__fail).test(url)) {
        return Promise.resolve(new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'forced' } }), { status: 500, headers: { 'content-type': 'application/json' } }));
      }
      return orig(input, init);
    };
  });
  const page = await context.newPage();
  if (clock) await page.clock.install();
  return { context, page };
}

const fail = (page, re) => page.evaluate((r) => { window.__fail = r; }, re);
const clean = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.replace(/\s+/g, ' ').trim()));
const mainText = (page) => page.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ').trim() ?? null);
const dialogText = (page) => page.evaluate(() => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].map((d) => d.innerText.replace(/\s+/g, ' ').trim()));
const navText = (page) => page.evaluate(() => [...document.querySelectorAll('nav a')].map((a) => { const q = a.getBoundingClientRect(); return { t: a.innerText.replace(/\s+/g, ' ').trim(), h: Math.round(q.height), w: Math.round(q.width), vis: q.width > 0 }; }));
const banner = (page) => page.evaluate(() => {
  const el = [...document.querySelectorAll('[role="status"]')].find((d) => d.className.includes('border-amber-400'));
  if (!el) return null;
  const q = el.getBoundingClientRect();
  return { text: el.innerText.replace(/\s+/g, ' ').trim(), h: Math.round(q.height), w: Math.round(q.width), btns: [...el.querySelectorAll('button')].map((b) => { const z = b.getBoundingClientRect(); return { t: b.innerText.trim(), h: Math.round(z.height), w: Math.round(z.width), disabled: b.disabled }; }) };
});
const rows = (page) => page.evaluate(() => [...document.querySelectorAll('main tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').trim().slice(0, 160)));
const pagerText = (page) => page.evaluate(() => {
  const b = [...document.querySelectorAll('main button')].find((x) => /Növbəti/.test(x.innerText));
  if (!b) return null;
  const box = b.parentElement?.parentElement ?? b.parentElement;
  return { text: box.innerText.replace(/\s+/g, ' ').trim(), btns: [...box.querySelectorAll('button')].map((x) => { const q = x.getBoundingClientRect(); return { t: x.innerText.trim(), h: Math.round(q.height), disabled: x.disabled, color: getComputedStyle(x).color }; }) };
});
const nav = async (page, label) => {
  await page.locator('nav a:visible', { hasText: label }).first().click();
  await wait(900);
};
const btn = (page, name) => page.getByRole('button', { name, exact: true });
const dlg = (page) => page.locator('[role="dialog"],[role="alertdialog"]').last();

async function login(page) {
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await btn(page, 'Daxil ol').click();
  await page.waitForURL(/\/platform$/);
  await wait(1200);
}

async function startSession(page, orgName, mode, reason) {
  await nav(page, 'Müştərilər');
  await page.locator('main tbody tr', { hasText: orgName }).first().click();
  await wait(900);
  await btn(page, 'Profilə daxil ol').click();
  await wait(400);
  if (mode === 'B') await page.locator('[role="dialog"] select').first().selectOption('B').catch(async () => {
    await page.locator('[role="dialog"]').getByText(/səssiz/i).first().click();
  });
  if (reason) await page.locator('[role="dialog"] textarea').fill(reason);
  await page.locator('[role="dialog"]').getByRole('button', { name: /Sessiyanı başlat|Daxil ol|Başlat/ }).last().click();
  await wait(1100);
}

async function endViaBanner(page) {
  await page.locator('[role="status"] button', { hasText: 'Sessiyanı bitir' }).first().click();
  await wait(300);
  await dlg(page).getByRole('button', { name: 'Sessiyanı bitir' }).click();
  await wait(1200);
}

async function run(width, height) {
  const r = { width };
  const step = stepper(r);
  const browser = await chromium.launch();
  try {
    const { context, page } = await newPage(browser, width, height);
    const downloads = [];
    page.on('download', (d) => downloads.push(d.suggestedFilename()));

    // Sign-in
    await page.goto(APP + '/platform/login');
    await wait(1200);
    await step('login.measure', () => measure(page, { email: 'input[type="email"]', pass: 'input[type="password"]', submit: 'button[type="submit"]' }));
    await step('login.emptyEnter', async () => { await page.getByLabel('Şifrə').press('Enter'); await wait(300); return page.locator('[role="alert"]').first().innerText().catch(() => null); });
    await login(page);

    // Shell + overview
    await step('shell.header', () => page.evaluate(() => document.querySelector('header')?.innerText.replace(/\s+/g, ' ')));
    await step('shell.headerMeasure', () => measure(page, { header: 'header' }));
    await step('shell.nav', () => navText(page));
    await step('icmal.main', () => mainText(page));
    await step('icmal.kpis', () => page.evaluate(() => [...document.querySelectorAll('main .grid')].slice(0, 1).map((g) => [...g.children].map((c) => c.innerText.replace(/\s+/g, ' ').trim()))));
    await step('icmal.alerts', () => page.evaluate(() => [...document.querySelectorAll('main ul button, main ul a')].map((b) => { const q = b.getBoundingClientRect(); return { t: b.innerText.replace(/\s+/g, ' ').trim(), h: Math.round(q.height) }; })));
    await step('icmal.tableHead', () => page.evaluate(() => [...document.querySelectorAll('main thead th')].map((th) => th.innerText.trim())));
    await step('icmal.measure', () => measure(page, { table: 'main table', wrap: 'main .overflow-x-auto' }));
    await step('icmal.failRetry', async () => {
      await fail(page, '/platform/statistics');
      await nav(page, 'Müştərilər');
      await nav(page, 'İcmal');
      await wait(800);
      const t = await mainText(page);
      await fail(page, null);
      return t.slice(0, 200);
    });
    await page.reload();
    await wait(1500);

    // Customers
    await nav(page, 'Müştərilər');
    await step('cust.main', () => mainText(page).then((t) => t.slice(0, 900)));
    await step('cust.chips', () => page.evaluate(() => [...document.querySelectorAll('main button[aria-pressed]')].map((b) => { const q = b.getBoundingClientRect(); return { t: b.innerText.trim(), h: Math.round(q.height) }; })));
    await step('cust.searchMeasure', () => measure(page, { search: 'main input' }));
    await step('cust.selects', () => page.evaluate(() => [...document.querySelectorAll('main select')].map((s) => { const q = s.getBoundingClientRect(); return { h: Math.round(q.height), opts: [...s.options].map((o) => o.text) }; })));
    await step('cust.pager', () => pagerText(page));
    await step('cust.rowHeights', () => page.evaluate(() => [...document.querySelectorAll('main tbody tr')].map((tr) => Math.round(tr.getBoundingClientRect().height))));
    await step('cust.wrap', () => measure(page, { table: 'main table', wrap: 'main .overflow-x-auto' }));
    const search = page.locator('main input').first();
    await step('cust.search1', async () => { await search.fill('q'); await wait(900); return { rows: (await rows(page)).length, count: (await mainText(page)).match(/\d+ müştəri · süzgəcdən sonra \d+/)?.[0] }; });
    await step('cust.searchNone', async () => { await search.fill('zzzzqq'); await wait(900); return { main: (await mainText(page)).slice(0, 400), pager: await pagerText(page) }; });
    await search.fill('');
    await wait(800);
    await step('cust.chipZero', async () => {
      const out = [];
      for (const b of await page.locator('main button[aria-pressed]').all()) {
        await b.click(); await wait(600);
        out.push({ chip: (await b.innerText()).trim(), rows: (await rows(page)).length, empty: (await mainText(page)).includes('Süzgəcə uyğun') });
      }
      await page.locator('main button[aria-pressed]').first().click(); await wait(600);
      return out;
    });
    await step('cust.csv', async () => { await btn(page, 'CSV ixrac').dblclick(); await wait(1500); return { downloads: [...downloads], toasts: await toasts(page) }; });

    // Create dialog edge set
    await step('create.empty', async () => {
      await btn(page, 'Yeni müştəri').click(); await wait(400);
      await dlg(page).getByRole('button', { name: 'Yarat' }).click(); await wait(300);
      return dialogText(page);
    });
    await step('create.escEmpty', async () => { await page.keyboard.press('Escape'); await wait(400); return dialogText(page); });
    await step('create.invalidEmail', async () => {
      await btn(page, 'Yeni müştəri').click(); await wait(400);
      const d = dlg(page);
      const inputs = d.locator('input');
      await inputs.nth(0).fill('Gate Bağ');
      await inputs.nth(1).fill('Gate Sahib');
      await inputs.nth(2).fill('not-an-email');
      const before = await page.evaluate(() => window.__reqs.length);
      await d.getByRole('button', { name: 'Yarat' }).click(); await wait(500);
      const reqs = await page.evaluate((n) => window.__reqs.slice(n).filter((u) => /organizations/.test(u)), before);
      return { dlg: await dialogText(page), postedTo: reqs };
    });
    await step('create.escTyped', async () => { await page.keyboard.press('Escape'); await wait(400); return dialogText(page); });
    await step('create.back', async () => { await page.getByRole('button', { name: 'Formaya qayıt' }).click(); await wait(300); return { dialogs: await dialogText(page), email: await dlg(page).locator('input').nth(2).inputValue().catch(() => null) }; });
    await step('create.outsideTyped', async () => { await page.mouse.click(5, height - 5); await wait(400); const d = await dialogText(page); if (d.length > 1) { await page.getByRole('button', { name: 'Formaya qayıt' }).click(); await wait(300); } return d; });
    await step('create.measure', () => page.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"]')].pop(); const q = d.getBoundingClientRect(); return { w: Math.round(q.width), h: Math.round(q.height), inputs: [...d.querySelectorAll('input')].map((i) => Math.round(i.getBoundingClientRect().height)), btns: [...d.querySelectorAll('button')].map((b) => ({ t: b.innerText.trim(), h: Math.round(b.getBoundingClientRect().height) })) }; }));
    await step('create.dblSubmit', async () => {
      const d = dlg(page);
      await d.locator('input').nth(2).fill('gate@example.az');
      const before = await page.evaluate(() => window.__reqs.length);
      await d.getByRole('button', { name: 'Yarat' }).dblclick(); await wait(1200);
      const posts = await page.evaluate((n) => window.__reqs.slice(n), before);
      return { dlg: await dialogText(page), toasts: await toasts(page), reqs: posts };
    });
    await step('create.escInvite', async () => { await page.keyboard.press('Escape'); await wait(400); const d = await dialogText(page); return d; });
    await step('create.closeInvite', async () => {
      const yes = page.getByRole('button', { name: /^Bağla$|Bağlansın|Bəli|Çıx/ });
      const n = await yes.count();
      if (n) await yes.last().click();
      await wait(500);
      return { buttonsSeen: n, dialogs: await dialogText(page), count: (await mainText(page)).match(/\d+ müştəri · süzgəcdən sonra \d+/)?.[0], navCust: (await navText(page)).filter((x) => /Müştərilər/.test(x.t)).map((x) => x.t) };
    });

    // Licences
    await nav(page, 'Lisenziya');
    await step('lic.main', () => mainText(page).then((t) => t.slice(0, 1200)));
    await step('lic.pager', () => pagerText(page));
    await step('lic.measure', () => measure(page, { kpis: 'main .grid', table: 'main table', wrap: 'main .overflow-x-auto' }));
    await step('lic.rowColors', () => page.evaluate(() => [...document.querySelectorAll('main tbody tr')].map((tr) => ({ t: tr.innerText.replace(/\s+/g, ' ').slice(0, 120), bars: [...tr.querySelectorAll('div')].filter((d) => /bg-(amber|brand|red|emerald|green)/.test(d.className) && d.getBoundingClientRect().height <= 10).map((d) => getComputedStyle(d).backgroundColor), spans: [...tr.querySelectorAll('td:nth-last-child(2) *')].map((s) => getComputedStyle(s).color) }))));

    // Sessions with no live session
    await nav(page, 'Sessiyalar');
    await step('sess.empty', () => mainText(page).then((t) => t.slice(0, 700)));

    // Start A session
    await step('sess.start', async () => { await startSession(page, 'Şəfa Bağları', 'A', 'Gate yoxlama 12345'); return { toasts: await toasts(page), banner: await banner(page) }; });
    await step('sess.nav', () => navText(page));
    await step('sess.page', async () => { await nav(page, 'Sessiyalar'); return { main: (await mainText(page)).slice(0, 900), card: await measure(page, { card: 'main .border-amber-300' }) }; });
    await step('sess.extend', async () => {
      const out = [];
      for (let i = 0; i < 7; i++) {
        const b = page.locator('[role="status"] button', { hasText: '+15 dəq' }).first();
        const disabled = await b.isDisabled();
        if (!disabled) await b.click();
        await wait(900);
        const bn = await banner(page);
        out.push({ disabled, toasts: await toasts(page), left: bn?.text.match(/qalan [\d:]+/)?.[0] });
      }
      return out;
    });
    await step('sess.dblExtendCount', async () => page.evaluate(() => window.__reqs.filter((u) => /extend/.test(u)).length));
    await step('sess.endEsc', async () => {
      await page.locator('[role="status"] button', { hasText: 'Sessiyanı bitir' }).first().click(); await wait(300);
      const d = await dialogText(page);
      await page.keyboard.press('Escape'); await wait(400);
      return { dialog: d, after: await dialogText(page), banner: (await banner(page))?.text };
    });
    await step('sess.endFailLive', async () => {
      await fail(page, '/end');
      await page.locator('[role="status"] button', { hasText: 'Sessiyanı bitir' }).first().click(); await wait(300);
      await dlg(page).getByRole('button', { name: 'Sessiyanı bitir' }).click(); await wait(1200);
      await fail(page, null);
      const out = { toasts: await toasts(page), dialogs: await dialogText(page), banner: (await banner(page))?.text };
      await page.keyboard.press('Escape'); await wait(300);
      return out;
    });
    await step('sess.endDouble', async () => {
      const before = await page.evaluate(() => window.__reqs.length);
      await page.locator('[role="status"] button', { hasText: 'Sessiyanı bitir' }).first().click(); await wait(300);
      await dlg(page).getByRole('button', { name: 'Sessiyanı bitir' }).dblclick(); await wait(1400);
      const ends = await page.evaluate((n) => window.__reqs.slice(n).filter((u) => /\/end/.test(u)).length, before);
      return { ends, toasts: await toasts(page), banner: await banner(page), dialogs: await dialogText(page) };
    });
    await step('sess.history', async () => { await nav(page, 'Sessiyalar'); return { main: (await mainText(page)).slice(0, 900), rows: (await rows(page)).slice(0, 5), wrap: await measure(page, { table: 'main table', wrap: 'main .overflow-x-auto' }) }; });

    // Audit
    await nav(page, 'Platforma auditi');
    await step('audit.main', () => mainText(page).then((t) => t.slice(0, 600)));
    await step('audit.rows', () => rows(page).then((x) => x.slice(0, 14)));
    await step('audit.pager', () => pagerText(page));
    await step('audit.selects', () => page.evaluate(() => [...document.querySelectorAll('main select')].map((s) => [...s.options].map((o) => o.text))));
    await step('audit.search1', async () => { const s = page.locator('main input').first(); const n0 = (await rows(page)).length; await s.fill('x'); await wait(900); return { n0, n1: (await rows(page)).length }; });
    await step('audit.searchNone', async () => { const s = page.locator('main input').first(); await s.fill('zzzzqq'); await wait(900); const m = await mainText(page); await s.fill(''); await wait(900); return { empty: m.includes('Qeyd tapılmadı.'), pager: m.match(/\d+–\d+ \/ \d+|0 \/ 0|\b0\b/)?.[0], tail: m.slice(-200) }; });
    await step('audit.filterLic', async () => { const sel = page.locator('main select').first(); const opts = await sel.locator('option').allInnerTexts(); const i = opts.findIndex((o) => /Lisenziya/.test(o)); if (i < 0) return { opts }; await sel.selectOption({ index: i }); await wait(900); const m = await mainText(page); await sel.selectOption({ index: 0 }); await wait(700); return { empty: m.includes('Qeyd tapılmadı.'), n: (await rows(page)).length, tail: m.slice(-200) }; });
    await step('audit.csv', async () => { await btn(page, 'CSV ixrac').click(); await wait(1500); await page.reload(); await wait(1500); return { downloads: [...downloads], rows: (await rows(page)).slice(0, 3), toasts: await toasts(page) }; });
    await step('audit.manyPages', async () => {
      // 25+ journal rows: export the customer list until the audit pages.
      await nav(page, 'Müştərilər');
      for (let i = 0; i < 20; i++) { await btn(page, 'CSV ixrac').click(); await wait(350); }
      await nav(page, 'Platforma auditi');
      const p1 = await pagerText(page);
      const nextBtn = page.locator('main button', { hasText: 'Növbəti' }).first();
      await nextBtn.click(); await wait(800);
      const p2 = await pagerText(page);
      const s = page.locator('main input').first();
      await s.fill('Şəfa'); await wait(900);
      const p3 = await pagerText(page);
      await s.fill(''); await wait(800);
      return { p1, p2, afterSearchFromPage2: p3 };
    });
    await step('audit.wrap', () => measure(page, { table: 'main table', wrap: 'main .overflow-x-auto' }));
    await step('navAfter', () => navText(page));

    // Tenant support bar
    await step('tenant.bar', async () => {
      await startSession(page, 'Şəfa Bağları', 'A', 'Gate tenant 12345');
      await page.locator('[role="status"] button', { hasText: 'Müştəri panelinə keç' }).click();
      await wait(3000);
      const info = await page.evaluate(() => {
        const el = [...document.querySelectorAll('[role="status"]')].find((d) => getComputedStyle(d).position === 'fixed');
        const main = document.querySelector('main');
        const shell = document.querySelector('.ring-amber-400') ?? document.querySelector('[class*="ring-amber"]');
        const q = el?.getBoundingClientRect();
        return {
          url: location.pathname,
          text: el?.innerText.replace(/\s+/g, ' ').trim(),
          box: q && { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height), bottomGap: Math.round(innerHeight - q.bottom) },
          btns: el && [...el.querySelectorAll('button')].map((b) => { const z = b.getBoundingClientRect(); return { t: b.innerText.trim(), h: Math.round(z.height), w: Math.round(z.width) }; }),
          padBottom: shell ? getComputedStyle(shell).paddingBottom : null,
          shellClass: shell?.className.slice(0, 200),
          mainBottom: main ? Math.round(main.getBoundingClientRect().bottom) : null,
          docScroll: document.documentElement.scrollHeight,
        };
      });
      return info;
    });
    await step('tenant.barCap', async () => {
      const out = [];
      for (let i = 0; i < 7; i++) {
        const b = page.locator('[role="status"] button', { hasText: '+15 dəq' }).first();
        const disabled = await b.isDisabled();
        if (!disabled) await b.click();
        await wait(900);
        out.push({ disabled, toasts: await toasts(page) });
      }
      return out;
    });
    await step('tenant.barEnd', async () => {
      const b = page.locator('[role="status"] button', { hasText: 'Sessiyanı bitir' }).first();
      await b.click(); await wait(300);
      const d = await dialogText(page);
      await dlg(page).getByRole('button', { name: 'Sessiyanı bitir' }).click();
      await wait(2500);
      return { dialog: d, url: page.url(), banner: await banner(page), toasts: await toasts(page) };
    });

    // Freeze + tenant login
    await step('tenant.suspend', async () => {
      await nav(page, 'Müştərilər');
      await page.locator('main tbody tr', { hasText: 'Şəfa Bağları' }).first().click();
      await wait(900);
      await btn(page, 'Status dəyiş').click();
      await wait(400);
      const d = await dialogText(page);
      await page.locator('[role="dialog"] select').first().selectOption('SUSPENDED').catch(() => {});
      await page.locator('[role="dialog"] textarea').fill('2 aydır ödəniş yoxdur');
      await page.locator('[role="dialog"]').getByRole('button', { name: /Yadda saxla|Dondur|Təsdiq/ }).last().click();
      await wait(1100);
      return { d, toasts: await toasts(page), after: await dialogText(page) };
    });
    await step('signOut', async () => { await btn(page, 'Çıxış').click(); await wait(1000); return page.url(); });
    await step('tenant.frozen', async () => {
      await page.evaluate(() => { history.pushState({}, '', '/login'); dispatchEvent(new PopStateEvent('popstate')); });
      await wait(1500);
      const before = await page.evaluate(() => document.body.innerText.includes('Hesabınız dondurulub'));
      await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
      await page.getByLabel('Parol').fill('wrong-pass');
      await btn(page, 'Daxil ol').click(); await wait(1000);
      const wrong = await page.locator('[role="alert"]').first().innerText().catch(() => null);
      await page.getByLabel('Parol').fill('demo1234');
      await btn(page, 'Daxil ol').dblclick(); await wait(1500);
      const card = await page.locator('[role="alert"]').first().innerText().catch(() => null);
      return { before, wrong, card: clean(card), url: page.url(), box: await measure(page, { card: '[role="alert"]' }) };
    });

    r.downloads = downloads;
    await context.close();
  } finally {
    await browser.close();
  }
  return r;
}

async function expiryRun() {
  const r = {};
  const step = stepper(r);
  const browser = await chromium.launch();
  try {
    const { page } = await newPage(browser, 1280, 900, true);
    await login(page);
    await startSession(page, 'Şəfa Bağları', 'B', null);
    await step('before', () => banner(page));
    await step('after30m', async () => {
      await page.clock.fastForward('30:10');
      await wait(2500);
      return { banner: await banner(page), toasts: await toasts(page) };
    });
    await step('sessions', async () => { await nav(page, 'Sessiyalar'); return { main: (await mainText(page)).slice(0, 600), rows: (await rows(page)).slice(0, 3) }; });
    await step('audit', async () => { await nav(page, 'Platforma auditi'); return (await rows(page)).slice(0, 4); });
  } finally {
    await browser.close();
  }
  return r;
}

const which = process.argv[2] ?? '1280';
if (which === 'expiry') console.log(save('r1-app-expiry.json', await expiryRun()));
else {
  const [w, h] = which === '390' ? [390, 844] : [1280, 900];
  console.log(save(`r1-app-${w}.json`, await run(w, h)));
}
