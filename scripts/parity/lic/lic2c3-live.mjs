// LIC2c3 live run: journal words of a payment, a void and a trial date (C-12, C-13) on the platform screens, and the
// customer's own journal (C-14, C-15) as sahib@, on the running mock app :5173 at 1280 x 900 and 390 x 844.
// The in-browser mock lives in memory: every step after the sign-in moves by client-side navigation (no reload).
// Usage: node scripts/parity/lic/lic2c3-live.mjs. Out: scripts/parity/lic/out/lic2c3-live.json (gitignored).
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { APP, chromium, wait } from '../agv/sa/lib.mjs';

const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const r = {};

function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Client-side navigation: the in-memory mock keeps its writes. */
async function go(page, path) {
  await page.evaluate((p) => {
    history.pushState({}, '', p);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(1200);
}

const lines = (page, re) =>
  page.evaluate((src) => document.body.innerText.split('\n').filter((l) => new RegExp(src).test(l)), re);

async function tab(page, name) {
  await page.getByRole('tab', { name }).click();
  await wait(800);
}

for (const [w, h] of [[1280, 900], [390, 844]]) {
  const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
  page.setDefaultTimeout(8000);
  const k = {};
  r[String(w)] = k;
  try {
    // Tenant sign-in first (it may reload the page), then the platform by client-side navigation.
    await page.goto(APP + '/login');
    await page.locator('input[type=email], input[name=email]').first().fill('sahib@shoomla.az');
    await page.locator('input[type=password]').first().fill('demo1234');
    await page.locator('button[type=submit]').first().click();
    await wait(2500);
    await page.evaluate(() => { window.__lic2c3 = 1; });
    await go(page, '/platform/login');
    await page.getByLabel('E-poçt').fill('admin@shoomla.az');
    await page.getByLabel('Şifrə').fill('demo1234');
    await page.getByRole('button', { name: /Daxil ol/ }).click();
    await wait(2000);
    await go(page, '/platform/customers/org-1');
    await page.getByRole('tablist').waitFor();

    // c18: record a payment
    await tab(page, 'Lisenziya');
    await page.getByRole('button', { name: 'Ödəniş qeyd et' }).first().click();
    const dlg = page.getByRole('dialog');
    await dlg.waitFor();
    await dlg.getByLabel(/Köçürmə tarixi/).fill(day(0));
    await dlg.getByLabel(/Məbləğ, ₼/).fill('250,50');
    await dlg.getByLabel(/Ödənilib \(tarixə qədər\)/).fill(day(400));
    await dlg.getByLabel(/Qəbz/).fill('PT-123');
    await dlg.getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(1500);
    k.recordDialogClosed = (await page.getByRole('dialog').count()) === 0;

    // c19: void it (the newest row's «Ləğv et»)
    await page.getByRole('button', { name: 'Ləğv et' }).first().click();
    const vd = page.getByRole('dialog');
    await vd.waitFor();
    await vd.getByLabel(/Səbəb/).fill('Səhv məbləğ yazılıb');
    await vd.getByRole('button', { name: /Ləğv et/ }).last().click();
    await wait(1500);
    k.voidDialogClosed = (await page.getByRole('dialog').count()) === 0;

    await tab(page, 'Platforma tarixçəsi');
    k.c18_c19_history = await lines(page, 'Ödəniş');
    await tab(page, 'Aktivlik');
    k.c21_profileActivity = await lines(page, 'Shoomla dəstək|Ödənilib');

    // c13: org-1 to TRIAL with a date, then read the history row
    await page.getByRole('button', { name: 'Dondur', exact: true }).click();
    const sd = page.getByRole('dialog');
    await sd.getByLabel(/Yeni status/).selectOption('TRIAL');
    await sd.getByLabel(/Sınaq bitir/).fill(day(10));
    await sd.getByLabel(/Səbəb/).fill('Pilot başlayır');
    await sd.getByRole('button', { name: 'Sınağa keçir' }).click();
    await wait(1500);
    await tab(page, 'Platforma tarixçəsi');
    k.c13_history = await lines(page, 'Aktiv → Sınaq');
    k.c13_expected = `Aktiv → Sınaq · sınaq: — → ${day(10).split('-').reverse().join('.')}`;

    // c20: «Platforma auditi», filter «Lisenziya»
    await go(page, '/platform/audit');
    k.c20_audit = await lines(page, 'Ödəniş');
    k.overflowPlatform = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );

    // c21: the customer's own journal as sahib@ (signed in first; same tab, same mock memory)
    await go(page, '/audit');
    k.noReload = await page.evaluate(() => window.__lic2c3 === 1);
    await wait(1500);
    k.c21_audit = await page.evaluate(() =>
      [...document.querySelectorAll('tr, [role=row], li, article')]
        .filter((e) => /PT-123/.test(e.innerText) && e.innerText.length < 600)
        .map((e) => ({
          text: e.innerText.replace(/\s+/g, ' ').trim(),
          red: [...e.querySelectorAll('*')].some(
            (c) => c.children.length === 0 && /ləğv edildi/.test(c.textContent) && /rgb\((1[5-9]\d|2\d\d), \d{1,2}, \d{1,2}\)/.test(getComputedStyle(c).color),
          ),
        })),
    );
    k.overflowAudit = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    await page.screenshot({ path: fileURLToPath(new URL(`lic2c3-audit-${w}.png`, outDir)) });
  } catch (e) {
    k.error = String(e).slice(0, 400);
    k.url = page.url();
  }
}

await browser.close();
writeFileSync(new URL('lic2c3-live.json', outDir), JSON.stringify(r, null, 2));
console.log(JSON.stringify(r, null, 2));
