// AGV R1 fixes, SA-A nits G-5 .. G-17: live re-run of every control that reads the changed texts, helpers or mock
// answers, app (MSW mock :5173) and prototype (:8090, owner data) side by side.
// Usage: node scripts/parity/gates/agv/sa-a-nits/fix-nits.mjs [1280|390]. Out: ./out/fix-nits-<w>.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { APP, SA_URL, chromium, measure, ownerStorage, stepper, wait } from '../../../agv/sa/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const mobile = width <= 480;
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const r = { width };
const step = stepper(r);
const clean = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const btn = (page, name) => page.getByRole('button', { name, exact: true });
const rows = (page) =>
  page.evaluate(() => [...document.querySelectorAll('main tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').trim().slice(0, 140)));
const heads = (page) => page.evaluate(() => [...document.querySelectorAll('main th')].map((th) => th.innerText.trim()));
const nav = async (page, label) => {
  await page.locator('nav a:visible', { hasText: label }).first().click();
  await wait(900);
};
const lastLine = (page) => page.evaluate(() => [...document.querySelectorAll('main .border-t')].map((d) => d.innerText.replace(/\s+/g, ' ').trim()).slice(-1)[0] ?? null);
const docOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

async function app(browser) {
  const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
  const page = await context.newPage();
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await btn(page, 'Daxil ol').click();
  await page.waitForURL(/\/platform$/);
  await wait(1200);

  // G-9 overview crop table.
  await step('app.overview', async () => ({ heads: await heads(page), rows: await rows(page), overflow: await docOverflow(page) }));

  // G-12 / G-13 / G-16 customers.
  await nav(page, 'Müştərilər');
  await step('app.cust.searchBox', () => measure(page, { search: 'main input[type="search"]' }));
  await step('app.cust.chipZero', async () => {
    await page.locator('main input[type="search"]').fill('Şəfa');
    await wait(900);
    const chips = await page.evaluate(() => [...document.querySelectorAll('main button[aria-pressed]')].map((b) => b.innerText.replace(/\s+/g, ' ').trim()));
    await page.locator('main button[aria-pressed]', { hasText: 'Dondurulub' }).click();
    await wait(900);
    return { chips, main: clean(await page.locator('main').innerText()).slice(-160), pager: await lastLine(page), overflow: await docOverflow(page) };
  });
  await page.locator('main button[aria-pressed]').first().click();
  await page.locator('main input[type="search"]').fill('');
  await wait(600);
  await step('app.cust.csv', async () => {
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'CSV ixrac' }).click()]);
    return download.suggestedFilename();
  });

  // G-6 / G-7 / G-8 / G-12 / G-17 journal.
  await nav(page, 'Platforma auditi');
  await step('app.audit.rows', async () => ({
    rows: (await rows(page)).slice(0, 6),
    pills: await page.evaluate(() =>
      [...document.querySelectorAll('main tbody tr')].slice(0, 6).map((tr) =>
        [...tr.querySelectorAll('span.rounded-full')].map((s) => {
          const q = s.getBoundingClientRect();
          const cs = getComputedStyle(s);
          return { text: s.innerText, h: Math.round(q.height), bg: cs.backgroundColor, color: cs.color, fs: cs.fontSize };
        }),
      ),
    ),
    filterOptions: await page.evaluate(() => [...document.querySelector('main select').options].map((o) => o.text)),
  }));
  await step('app.audit.filterLic', async () => {
    await page.locator('main select').first().selectOption('export');
    await wait(900);
    const res = await rows(page);
    await page.locator('main select').first().selectOption('ALL');
    await wait(600);
    return res;
  });
  await step('app.audit.searchDetail', async () => {
    await page.locator('main input[type="search"]').fill('sətir');
    await wait(900);
    const detail = await rows(page);
    await page.locator('main input[type="search"]').fill('Rəhimov');
    await wait(900);
    const admin = { count: (await rows(page)).length, pager: await lastLine(page) };
    await page.locator('main input[type="search"]').fill('zzzzqq');
    await wait(900);
    const none = { main: clean(await page.locator('main').innerText()).slice(-160), pager: await lastLine(page) };
    await page.locator('main input[type="search"]').fill('');
    await wait(600);
    return { detail, admin, none };
  });
  await step('app.audit.export', async () => {
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'CSV ixrac' }).click()]);
    const stream = await download.createReadStream();
    const text = await new Promise((res) => { let b = ''; stream.on('data', (c) => { b += c; }); stream.on('end', () => res(b)); });
    return { name: download.suggestedFilename(), lines: text.split('\r\n').slice(0, 4) };
  });
  await step('app.audit.overflow', () => docOverflow(page));

  // G-11 / G-14 sessions with a live session, G-10 tenant bar.
  await nav(page, 'Müştərilər');
  await page.locator('main tbody tr', { hasText: 'Şəfa Bağları' }).first().click();
  await wait(900);
  await btn(page, 'Profilə daxil ol').click();
  await wait(400);
  await page.locator('[role="dialog"] textarea').fill('Müştəri ilə birlikdə yoxlama');
  await page.locator('[role="dialog"]').getByRole('button', { name: /Sessiyanı başlat/ }).last().click();
  await wait(1200);
  await nav(page, 'Sessiyalar');
  await step('app.sess', async () => ({
    headings: await page.evaluate(() => [...document.querySelectorAll('main h2')].map((h) => h.innerText)),
    geometry: await measure(page, { section: 'main .rounded-xl.border-amber-300', grid: 'main dl', card: 'main .border-amber-300' }),
    fields: await page.evaluate(() => [...document.querySelectorAll('main dl > div')].map((d) => { const q = d.getBoundingClientRect(); return { t: d.innerText.replace(/\s+/g, ' ').slice(0, 40), x: Math.round(q.x), y: Math.round(q.y) }; })),
    history: (await rows(page)).slice(0, 3),
    overflow: await docOverflow(page),
  }));
  await step('app.tenantBar', async () => {
    await page.getByRole('button', { name: /Müştəri panelinə keç/ }).first().click();
    await wait(2500);
    const bar = page.locator('[role="status"]', { hasText: 'Shoomla dəstək' }).first();
    return { text: clean(await bar.innerText()), box: await bar.evaluate((el) => { const q = el.getBoundingClientRect(); return { w: Math.round(q.width), h: Math.round(q.height) }; }) };
  });
  // Leave no live session behind for the next run.
  await step('app.end', async () => {
    await page.getByRole('button', { name: /Sessiyanı bitir/ }).first().click();
    await wait(400);
    await page.locator('[role="dialog"]').getByRole('button', { name: /bitir/i }).last().click();
    await wait(1500);
    return page.url();
  });
  await context.close();
}

async function proto(browser) {
  const seed = ownerStorage();
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript((s) => {
    if (location.port !== '8090' || localStorage.getItem('__seeded')) return;
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    localStorage.setItem('__seeded', '1');
  }, seed);
  const page = await context.newPage();
  await page.goto(SA_URL);
  await wait(1800);
  const clickNav = async (i) => { await page.locator(mobile ? 'main > nav button' : 'aside button').nth(i).click(); await wait(500); };
  await step('proto.overviewHeads', () => page.evaluate(() => [...document.querySelectorAll('main th')].map((th) => th.innerText.trim())));
  await clickNav(1);
  await page.locator('main section > button', { hasText: 'AgroŞəfa' }).first().click();
  await wait(400);
  await btn(page, 'Profilə daxil ol').click();
  await wait(300);
  await page.locator('textarea').first().fill('Müştəri ilə birlikdə yoxlama');
  await btn(page, 'Sessiyanı başlat').click();
  await wait(800);
  await clickNav(3);
  await step('proto.sess', async () => ({
    headings: await page.evaluate(() => [...document.querySelectorAll('main h2')].map((h) => h.innerText)),
    geometry: await measure(page, { section: 'main section', grid: 'main section div[style*="minmax(150px"]' }),
    fields: await page.evaluate(() => [...document.querySelectorAll('main section div[style*="minmax(150px"] > div')].map((d) => { const q = d.getBoundingClientRect(); return { t: d.innerText.replace(/\s+/g, ' ').slice(0, 40), x: Math.round(q.x), y: Math.round(q.y) }; })),
  }));
  await clickNav(4);
  await step('proto.auditPills', () =>
    page.evaluate(() =>
      [...document.querySelectorAll('main section > div')].slice(1, 7).map((row) =>
        [...row.querySelectorAll('span[style*="border-radius: 5px"]')].map((s) => {
          const q = s.getBoundingClientRect();
          const cs = getComputedStyle(s);
          return { text: s.innerText, h: Math.round(q.height), bg: cs.backgroundColor, color: cs.color, fs: cs.fontSize };
        }),
      ),
    ),
  );
  await context.close();
}

const browser = await chromium.launch();
try {
  await app(browser);
  await proto(browser);
} finally {
  await browser.close();
}
writeFileSync(new URL(`fix-nits-${width}.json`, outDir), JSON.stringify(r, null, 2));
console.log(JSON.stringify(r, null, 1).slice(0, 200));
