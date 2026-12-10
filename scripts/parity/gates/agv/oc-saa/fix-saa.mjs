// AGV R1 fixes, SA-A risks G-1 .. G-4: live re-run of the controls that read the changed data (MSW mock, :5173).
// Usage: node scripts/parity/gates/agv/oc-saa/fix-saa.mjs [1280|390]. Out: ./out/fix-saa-<w>.json
// Journal filter / search / export, customers search / export, sessions history, end + expiry minutes (fake clock),
// the tenant support pill and the content under it.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '../../../proto.mjs';

const APP = 'http://localhost:5173';
const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const r = {};
const wait = (ms) => new Promise((res) => setTimeout(res, ms));
const clean = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const rows = (page) => page.evaluate(() => [...document.querySelectorAll('main tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').trim().slice(0, 140)));
const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.replace(/\s+/g, ' ').trim()));
const boxOf = (loc) => loc.evaluate((el) => { const q = el.getBoundingClientRect(); return { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height) }; });
const nav = async (page, label) => { await page.locator('nav a:visible', { hasText: label }).first().click(); await wait(900); };
const btn = (page, name) => page.getByRole('button', { name, exact: true });

async function login(page) {
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await btn(page, 'Daxil ol').click();
  await page.waitForURL(/\/platform$/);
  await wait(1200);
}

async function startSession(page, orgName, reason) {
  await nav(page, 'Müştərilər');
  await page.locator('main tbody tr', { hasText: orgName }).first().click();
  await wait(900);
  await btn(page, 'Profilə daxil ol').click();
  await wait(400);
  await page.locator('[role="dialog"] textarea').fill(reason);
  await page.locator('[role="dialog"]').getByRole('button', { name: /Sessiyanı başlat|Daxil ol|Başlat/ }).last().click();
  await wait(1100);
}

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
  const page = await context.newPage();
  await page.clock.install();
  await login(page);

  // Journal (AU-5, AU-7, AU-19, CU-29 / SI-2 box, CU-5 export).
  await nav(page, 'Platforma auditi');
  r.auditHead = clean(await page.locator('main').innerText()).slice(0, 220);
  r.auditSearchBox = await boxOf(page.locator('main input[type="search"]'));
  await page.locator('main select').first().selectOption('SESSIONS');
  await wait(900);
  r.auditSessions = await rows(page);
  await page.locator('main select').first().selectOption('ALL');
  await page.locator('main input[type="search"]').fill('F');
  await wait(900);
  r.auditSearch1 = await rows(page);
  await page.locator('main input[type="search"]').fill('');
  await wait(600);
  await page.getByRole('button', { name: 'CSV ixrac' }).click();
  await wait(1000);
  r.auditExportToast = await toasts(page);

  // Customers (CU-12 one character, CU-29 box).
  await nav(page, 'Müştərilər');
  r.custSearchBox = await boxOf(page.locator('main input[type="search"]'));
  await page.locator('main input[type="search"]').fill('X');
  await wait(900);
  r.custSearch1 = await rows(page);
  await page.locator('main input[type="search"]').fill('');
  await wait(600);

  // Sessions history (SE-11 .. SE-15): the journal's imp_* rows.
  await nav(page, 'Sessiyalar');
  r.historySeed = await rows(page);
  r.historyWrap = await page.locator('main .overflow-x-auto').last().evaluate((el) => ({ client: el.clientWidth, scroll: el.scrollWidth }));
  r.docOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

  // End after 1:40 (G-3: one minutes rule, history = journal).
  await startSession(page, 'Şəfa Bağları', 'Fix R1 run 12345');
  await page.clock.fastForward('01:40');
  await wait(500);
  await page.locator('[role="status"] button', { hasText: 'Sessiyanı bitir' }).first().click();
  await wait(300);
  await page.locator('[role="dialog"],[role="alertdialog"]').last().getByRole('button', { name: 'Sessiyanı bitir' }).click();
  await wait(1200);
  await nav(page, 'Sessiyalar');
  r.historyAfterEnd = (await rows(page)).slice(0, 3);
  await nav(page, 'Platforma auditi');
  r.auditAfterEnd = (await rows(page)).slice(0, 3);

  // Expiry (G-2): start, then 30:10 later.
  await startSession(page, 'Şəfa Bağları', 'Fix R1 expiry 12345');
  await page.clock.fastForward('30:10');
  await wait(1500);
  r.expiryToast = await toasts(page);
  await nav(page, 'Sessiyalar');
  r.historyAfterExpiry = (await rows(page)).slice(0, 3);
  await nav(page, 'Platforma auditi');
  r.auditAfterExpiry = (await rows(page)).slice(0, 3);
  await page.locator('main select').first().selectOption('SESSIONS');
  await wait(900);
  r.auditSessionsAfter = (await rows(page)).slice(0, 4);

  // Tenant pill (TE-13, SI-14).
  await startSession(page, 'Şəfa Bağları', 'Fix R1 tenant 12345');
  await page.locator('[role="status"] button', { hasText: 'Müştəri panelinə keç' }).click();
  await wait(2500);
  const bar = page.locator('[role="status"]', { hasText: 'Shoomla dəstək' });
  r.pill = { ...(await boxOf(bar)), text: clean(await bar.innerText()), viewportH: height };
  r.pillStyle = await bar.evaluate((el) => { const s = getComputedStyle(el); return { bg: s.backgroundColor, color: s.color, radius: s.borderRadius, fontSize: s.fontSize, fontWeight: s.fontWeight }; });
  r.pillButtons = await bar.locator('button').evaluateAll((bs) => bs.map((b) => { const q = b.getBoundingClientRect(); const s = getComputedStyle(b); return { t: b.innerText.trim(), h: Math.round(q.height), bg: s.backgroundColor, color: s.color, border: s.borderColor }; }));
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await wait(500);
  r.contentUnderPill = await page.evaluate(() => {
    const barEl = [...document.querySelectorAll('[role="status"]')].find((d) => d.innerText.includes('Shoomla dəstək'));
    const main = document.querySelector('main');
    const last = main?.lastElementChild?.getBoundingClientRect();
    const top = barEl.getBoundingClientRect().top;
    return { barTop: Math.round(top), lastContentBottom: last ? Math.round(last.bottom) : null, hidden: last ? last.bottom > top : null, docOverflow: document.documentElement.scrollWidth - innerWidth };
  });
  await context.close();
} finally {
  await browser.close();
}
writeFileSync(new URL(`fix-saa-${width}.json`, outDir), JSON.stringify(r, null, 2));
console.log(JSON.stringify(r, null, 1));
