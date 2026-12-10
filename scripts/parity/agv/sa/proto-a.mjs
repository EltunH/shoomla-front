// AGV4-SA part A: live run of the prototype Super Admin (owner data seeded), 1280 and 390.
// Usage: node scripts/parity/agv/sa/proto-a.mjs   (prototype served on :8090). Out: out/proto-a-<w>.json
import { FMS_URL, SA_URL, buttonBoxes, chromium, measure, ownerStorage, save, stepper, wait } from './lib.mjs';

const seed = ownerStorage();

async function newPage(browser, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
  await context.addInitScript((s) => {
    if (location.port !== '8090' || localStorage.getItem('__seeded')) return;
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    localStorage.setItem('__seeded', '1');
  }, seed);
  const page = await context.newPage();
  await page.goto(SA_URL);
  await wait(1800);
  return { context, page };
}

const toastText = (page) =>
  page.evaluate(() => {
    const el = [...document.querySelectorAll('div')].find((d) => {
      const cs = getComputedStyle(d);
      return cs.position === 'fixed' && cs.zIndex === '60';
    });
    return el ? el.innerText : null;
  });
const mainText = (page) => page.evaluate(() => document.querySelector('main').innerText);
const navBtns = (page, mobile) =>
  page.evaluate((m) => [...document.querySelectorAll(m ? 'main > nav button' : 'aside button')].map((b) => b.innerText.replace(/\s+/g, ' ').trim()), mobile);
const subtitle = (page) => page.evaluate(() => document.querySelector('main h1')?.nextElementSibling?.innerText ?? null);
const clickNav = async (page, mobile, i) => {
  await page.locator(mobile ? 'main > nav button' : 'aside button').nth(i).click();
  await wait(400);
};
const btn = (page, name) => page.getByRole('button', { name, exact: true });
const bannerText = (page) =>
  page.evaluate(() => {
    const el = [...document.querySelectorAll('div')].find((d) => getComputedStyle(d).borderBottomColor === 'rgb(245, 158, 11)' && getComputedStyle(d).position === 'sticky');
    return el ? el.innerText.replace(/\s+/g, ' ').trim() : null;
  });

async function run(width, height) {
  const mobile = width <= 480;
  const r = {};
  const step = stepper(r);
  const browser = await chromium.launch();
  try {
    const { context, page } = await newPage(browser, width, height);
    const downloads = [];
    page.on('download', async (d) => {
      downloads.push({ name: d.suggestedFilename(), head: (await d.createReadStream().then((s) => new Promise((res) => { let b = ''; s.on('data', (c) => { b += c; }); s.on('end', () => res(b.slice(0, 600))); }))) });
    });

    // Shell + İcmal
    await step('shell.header', () => page.evaluate(() => document.querySelector('header').innerText));
    await step('shell.nav', () => navBtns(page, mobile));
    await step('icmal.main', () => mainText(page));
    await step('icmal.measure', () =>
      measure(page, { header: 'header', aside: 'aside', mobileNav: 'main > nav', h1: 'main h1', kpiGrid: 'main div[style*="minmax(150px"]', table: 'main table', footnote: 'main p[style*="11.5px"]' }),
    );
    await step('icmal.alertClick', async () => {
      const alertBtn = page.locator('section button').first();
      const t = await alertBtn.innerText();
      await alertBtn.click();
      await wait(400);
      const head = await page.evaluate(() => document.querySelector('main h1')?.innerText);
      await clickNav(page, mobile, 0);
      return { clicked: t, openedProfile: head };
    });

    // Müştərilər
    await clickNav(page, mobile, 1);
    await step('cust.main', () => mainText(page));
    await step('cust.selects', () => page.evaluate(() => [...document.querySelectorAll('main select')].map((s) => [...s.options].map((o) => o.text))));
    await step('cust.measure', () => measure(page, { search: 'main input', chipsRow: 'main input + div', firstRow: 'main section > button', pager: 'main section > div:last-child', csv: 'main h1 ~ button, main button[style*="min-height:44px"]' }));
    await step('cust.rowBoxes', () => buttonBoxes(page, 'main section'));
    const search = page.locator('main input').first();
    await step('cust.search1char', async () => { await search.fill('q'); await wait(300); return subtitle(page); });
    await step('cust.searchRegion', async () => { await search.fill('Quba'); await wait(300); return subtitle(page); });
    await step('cust.searchEmail', async () => { await search.fill('goycaynar'); await wait(300); return subtitle(page); });
    await step('cust.searchNone', async () => { await search.fill('zzzz'); await wait(300); return { sub: await subtitle(page), main: (await mainText(page)).slice(-200) }; });
    await step('cust.searchSpaces', async () => { await search.fill('   '); await wait(300); return subtitle(page); });
    await search.fill('');
    await wait(300);
    await step('cust.chips', async () => {
      const out = {};
      const chips = page.locator('main button[style*="999px"]');
      const n = await chips.count();
      for (let i = 0; i < n; i++) {
        const label = (await chips.nth(i).innerText()).replace(/\s+/g, ' ');
        await chips.nth(i).click();
        await wait(250);
        out[label] = { sub: await subtitle(page), first: await page.locator('main section > button').first().innerText().catch(() => null) };
      }
      await chips.first().click();
      await wait(250);
      return out;
    });
    await step('cust.crop', async () => {
      const out = {};
      for (const c of ['Alma', 'Üzüm', 'Gilas', 'all']) {
        await page.locator('main select').nth(0).selectOption(c);
        await wait(250);
        out[c] = await subtitle(page);
      }
      return out;
    });
    await step('cust.sort', async () => {
      const out = {};
      for (const s of ['ha', 'sa', 'mrr', 'last', 'exp', 'name']) {
        await page.locator('main select').nth(1).selectOption(s);
        await wait(250);
        out[s] = await page.evaluate(() => [...document.querySelectorAll('main section > button')].map((b) => b.innerText.split('\n')[0]));
      }
      await page.locator('main select').nth(1).selectOption('ha');
      return out;
    });
    await step('cust.pager', async () => {
      const txt = await page.evaluate(() => document.querySelector('main section > div:last-child')?.innerText);
      const colors = await page.evaluate(() => [...document.querySelectorAll('main section > div:last-child button')].map((b) => getComputedStyle(b).color + ' ' + getComputedStyle(b).cursor));
      await btn(page, 'Növbəti ›').click();
      await wait(200);
      const after = await page.evaluate(() => document.querySelector('main section > div:last-child')?.innerText);
      return { txt, colors, afterNextClick: after };
    });
    await step('cust.csv', async () => {
      const before = await navBtns(page, mobile);
      await page.getByRole('button', { name: 'CSV ixrac' }).click();
      await wait(800);
      return { toast: await toastText(page), download: downloads.at(-1) ?? null, navBefore: before, navAfter: await navBtns(page, mobile) };
    });
    await step('cust.csvDouble', async () => {
      const n0 = downloads.length;
      await page.getByRole('button', { name: 'CSV ixrac' }).dblclick();
      await wait(800);
      return { downloadsAdded: downloads.length - n0, nav: await navBtns(page, mobile) };
    });

    // Profile -> session (banner behaviour)
    await step('sess.openProfile', async () => {
      await page.locator('main section > button', { hasText: 'AgroŞəfa' }).first().click();
      await wait(400);
      return page.evaluate(() => document.querySelector('main section')?.innerText);
    });
    await step('sess.modalEmpty', async () => {
      await btn(page, 'Profilə daxil ol').click();
      await wait(300);
      const modal = await page.evaluate(() => document.querySelector('div[style*="z-index: 50"], div[style*="z-index:50"]')?.innerText ?? null);
      await btn(page, 'Sessiyanı başlat').click();
      await wait(200);
      return { modal, err: await page.evaluate(() => document.querySelector('div[style*="fef2f2"]')?.innerText ?? null) };
    });
    await step('sess.modal9', async () => {
      await page.locator('textarea').first().fill('123456789');
      await btn(page, 'Sessiyanı başlat').click();
      await wait(200);
      return page.evaluate(() => document.querySelector('div[style*="fef2f2"]')?.innerText ?? null);
    });
    await step('sess.start', async () => {
      await page.locator('textarea').first().fill('  1234567890  ');
      await btn(page, 'Sessiyanı başlat').click();
      await wait(400);
      const t0 = await bannerText(page);
      await wait(2100);
      return { toast: await toastText(page), banner: t0, banner2s: await bannerText(page), profileButtons: await page.evaluate(() => document.querySelector('main section')?.innerText) };
    });
    await step('sess.measureBanner', () => measure(page, { banner: 'div[style*="position: sticky"][style*="top: 58px"]' }));
    await step('sess.bannerButtons', () => buttonBoxes(page, 'div[style*="position: sticky"][style*="top: 58px"]'));
    await step('sess.nav', () => navBtns(page, mobile));
    await step('sess.otherProfileEnter', async () => {
      await clickNav(page, mobile, 1);
      await page.locator('main section > button').filter({ hasNotText: 'AgroŞəfa' }).first().click();
      await wait(300);
      const head = await page.evaluate(() => document.querySelector('main section')?.innerText);
      await btn(page, 'Profilə daxil ol').click();
      await wait(300);
      return { head, toast: await toastText(page) };
    });
    await step('sess.extend', async () => {
      const toasts = [];
      for (let i = 0; i < 7; i++) {
        await btn(page, '+15 dəq').click();
        await wait(250);
        toasts.push({ toast: await toastText(page), banner: await bannerText(page) });
      }
      return toasts;
    });
    await step('sess.page', async () => {
      await clickNav(page, mobile, 3);
      return mainText(page);
    });
    await step('sess.pageMeasure', () => measure(page, { liveCard: 'main section', grid: 'main section div[style*="minmax(150px"]' }));

    // Support bar in the tenant prototype (REAL customer only), then end from there
    await step('tenant.supportBar', async () => {
      const has = await btn(page, 'Müştəri panelinə keç').count();
      if (!has) return { openButton: false };
      await btn(page, 'Müştəri panelinə keç').click();
      await page.waitForURL(/agri%20FMS|agri FMS/);
      await wait(4000);
      const bar = await page.evaluate(() => {
        const el = [...document.querySelectorAll('div')].find((d) => getComputedStyle(d).zIndex === '9999');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { text: el.innerText.replace(/\s+/g, ' '), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), btns: [...el.querySelectorAll('button')].map((b) => { const q = b.getBoundingClientRect(); return { t: b.innerText, w: Math.round(q.width), h: Math.round(q.height) }; }) };
      });
      const frame = await page.evaluate(() => !![...document.querySelectorAll('div')].find((d) => getComputedStyle(d).zIndex === '9998'));
      await page.getByRole('button', { name: '+15 dəq' }).click();
      await wait(500);
      const afterExt = await page.evaluate(() => document.body.innerText.match(/(Uzatma limiti[^\n]*|Sessiya \+\d+ dəq uzadıldı)/)?.[0] ?? null);
      await page.getByRole('button', { name: 'Sessiyanı bitir' }).click();
      await page.waitForURL(/Super/);
      await wait(1800);
      return { openButton: true, bar, frame, afterExt, backUrl: page.url(), bannerAfter: await bannerText(page), audit: (await navBtns(page, mobile)).at(-1) };
    });

    // A second session (B) to see expiry: the storage event from a second tab shortens it.
    await step('sess.expire', async () => {
      await clickNav(page, mobile, 1);
      await page.locator('main section > button', { hasText: 'AgroŞəfa' }).first().click();
      await wait(300);
      await btn(page, 'Profilə daxil ol').click();
      await wait(200);
      await page.locator('button', { hasText: 'B · Səssiz giriş' }).click();
      await wait(200);
      const noReasonField = (await page.locator('textarea').count()) === 0;
      await btn(page, 'Sessiyanı başlat').click();
      await wait(400);
      const started = await toastText(page);
      const other = await context.newPage();
      await other.goto(SA_URL);
      await wait(1200);
      await other.evaluate(() => {
        const p = JSON.parse(localStorage.getItem('saPlatform.v1'));
        p.session.exp = Date.now() + 1500;
        localStorage.setItem('saPlatform.v1', JSON.stringify(p));
      });
      await other.close();
      await wait(3500);
      return { noReasonField, started, toastAfter: await toastText(page), banner: await bannerText(page) };
    });
    await step('sess.pageAfter', async () => {
      await clickNav(page, mobile, 3);
      return mainText(page);
    });
    await step('sess.endViaBanner', async () => {
      await clickNav(page, mobile, 1);
      await page.locator('main section > button').filter({ hasNotText: 'AgroŞəfa' }).first().click();
      await wait(300);
      await btn(page, 'Profilə daxil ol').click();
      await page.locator('button', { hasText: 'B · Səssiz giriş' }).click();
      await btn(page, 'Sessiyanı başlat').click();
      await wait(400);
      const banner = await bannerText(page);
      await btn(page, 'Sessiyanı bitir').click();
      await wait(300);
      return { banner, toast: await toastText(page), bannerAfter: await bannerText(page) };
    });

    // Lisenziya & tarif
    await step('lic.main', async () => {
      await clickNav(page, mobile, 2);
      return mainText(page);
    });
    await step('lic.measure', () => measure(page, { kpis: 'main div[style*="minmax(160px"]', firstRow: 'main section > div', bar: 'main section > div div[style*="height:6px"], main section > div div[style*="height: 6px"]' }));
    await step('lic.editOpens', async () => {
      await btn(page, 'Dəyiş').first().click();
      await wait(300);
      const t = await page.evaluate(() => document.querySelector('div[style*="z-index: 50"]')?.innerText.slice(0, 120) ?? null);
      await btn(page, 'Ləğv et').click();
      return t;
    });

    // Platforma auditi
    await step('audit.main', async () => {
      await clickNav(page, mobile, mobile ? 5 : 5);
      return mainText(page);
    });
    await step('audit.selects', () => page.evaluate(() => [...document.querySelectorAll('main select')].map((s) => [...s.options].map((o) => o.text))));
    await step('audit.measure', () => measure(page, { filters: 'main div[style*="flex-wrap:wrap"][style*="padding:12px"], main input', firstRow: 'main section > div', pager: 'main section > div:last-child' }));
    await step('audit.filters', async () => {
      const out = {};
      const opts = await page.evaluate(() => [...document.querySelectorAll('main select')[1].options].map((o) => o.value));
      for (const v of opts) {
        await page.locator('main select').nth(1).selectOption(v);
        await wait(200);
        out[v] = await page.evaluate(() => document.querySelector('main section > div:last-child')?.innerText.split('\n')[0]);
      }
      await page.locator('main select').nth(1).selectOption('all');
      return out;
    });
    const aSearch = page.locator('main input').first();
    await step('audit.search', async () => {
      const out = {};
      for (const q of ['x', 'səbəb', 'Elçin', 'AgroŞəfa', 'zzzz']) {
        await aSearch.fill(q);
        await wait(250);
        out[q] = await page.evaluate(() => document.querySelector('main section')?.innerText.slice(0, 160));
      }
      await aSearch.fill('');
      return out;
    });
    await step('audit.manyPages', async () => {
      for (let i = 0; i < 26; i++) {
        await page.getByRole('button', { name: 'CSV ixrac' }).click();
        await wait(60);
      }
      await wait(600);
      const p1 = await page.evaluate(() => document.querySelector('main section > div:last-child')?.innerText);
      await btn(page, 'Növbəti ›').click();
      await wait(250);
      const p2 = await page.evaluate(() => document.querySelector('main section > div:last-child')?.innerText);
      return { p1, p2, sub: await subtitle(page), lastDownload: downloads.at(-1) ?? null, rowSample: await page.evaluate(() => document.querySelector('main section > div')?.innerText) };
    });

    // Tenant frozen card: freeze the REAL customer, open the tenant prototype sign-in.
    await step('tenant.frozen', async () => {
      await clickNav(page, mobile, 1);
      await page.locator('main section > button', { hasText: 'AgroŞəfa' }).first().click();
      await wait(300);
      await btn(page, 'Dondur').click();
      await wait(300);
      const modal = await page.evaluate(() => document.querySelector('div[style*="z-index: 50"]')?.innerText ?? null);
      await page.locator('div[style*="z-index: 50"] input').fill('2 aydır ödəniş yoxdur');
      await page.locator('div[style*="z-index: 50"]').getByRole('button', { name: 'Dondur', exact: true }).click();
      await wait(400);
      const toast = await toastText(page);
      const fms = await context.newPage();
      await fms.goto(FMS_URL);
      await wait(4000);
      const card = await fms.evaluate(() => {
        const s = [...document.querySelectorAll('span')].find((x) => x.innerText === 'Hesabınız dondurulub');
        return s ? s.parentElement.innerText : null;
      });
      await fms.getByRole('button', { name: 'Daxil ol' }).click();
      await wait(700);
      const afterLogin = await fms.evaluate(() => document.body.innerText.match(/Hesabınız dondurulub — [^\n]*/)?.[0] ?? null);
      await fms.close();
      return { modal, toast, card, afterLogin };
    });

    r.downloads = downloads.map((d) => d.name);
    await context.close();
  } finally {
    await browser.close();
  }
  return r;
}

const which = process.argv[2];
for (const [w, h] of which === '390' ? [[390, 844]] : which === '1280' ? [[1280, 900]] : [[1280, 900], [390, 844]]) {
  const res = await run(w, h);
  console.log(save(`proto-a-${w}.json`, res));
}
