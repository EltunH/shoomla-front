// LIC2b live run: «Lisenziya» page (KPIs, rows by paid-until, «Ödəniş» / «Limit»), İcmal KPI, customers sort / column
// on the running mock app :5173, at 1280 x 900 and 390 x 844. Usage: node scripts/parity/lic/lic2b-live.mjs.
// Out: scripts/parity/lic/out/lic2b-live.json + png (gitignored).
import { mkdirSync, writeFileSync } from 'node:fs';
import { APP, chromium, wait } from '../agv/sa/lib.mjs';

const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const r = {};

async function signIn(width, height) {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  page.setDefaultTimeout(8000);
  page.urls = [];
  page.on('request', (req) => {
    if (/\/platform\/organizations$/.test(new URL(req.url()).pathname)) page.urls.push(req.url());
  });
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await page.getByRole('button', { name: /Daxil ol/ }).click();
  await wait(2000);
  return page;
}

const licencesPage = (page) =>
  page.evaluate(() => {
    const label = [...document.querySelectorAll('div')].find((d) => d.textContent === 'Bu ay daxil olan');
    const grid = label?.parentElement?.parentElement;
    const kpis = grid ? [...grid.children].map((c) => ({ text: c.textContent, w: Math.round(c.getBoundingClientRect().width), y: Math.round(c.getBoundingClientRect().top) })) : null;
    const rows = [...document.querySelectorAll('tbody tr')].map((tr) => ({
      cells: [...tr.children].map((td) => td.textContent),
      tones: [...tr.querySelectorAll('td div')].filter((d) => /text-(red|amber)/.test(d.className)).map((d) => `${d.textContent}:${/red/.test(d.className) ? 'red' : 'amber'}`),
      buttons: [...tr.querySelectorAll('button')].map((b) => `${b.textContent}:${Math.round(b.getBoundingClientRect().height)}`),
    }));
    return {
      title: document.querySelector('h1')?.textContent,
      kpis,
      head: [...document.querySelectorAll('thead th')].map((t) => t.textContent),
      rows,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });

for (const [w, h] of [[1280, 900], [390, 844]]) {
  const page = await signIn(w, h);
  const key = String(w);
  r[key] = {};
  r[key].nav = await page.evaluate(() => [...document.querySelectorAll('nav a')].map((a) => a.textContent));
  // b16: İcmal cards
  r[key].overview = await page.evaluate(() => {
    const label = [...document.querySelectorAll('*')].find((d) => d.childElementCount === 0 && d.textContent === 'Bu ay daxil olan');
    let card = label;
    while (card && card.parentElement && card.parentElement.children.length < 7) card = card.parentElement;
    const grid = card?.parentElement;
    return grid ? [...grid.children].map((c) => c.textContent) : null;
  });
  await page.goto(APP + '/platform/licences');
  await wait(1500);
  r[key].licences = await licencesPage(page); // b1 .. b7, b15
  r[key].sortSent = page.urls.map((u) => new URL(u).searchParams.get('sort')).filter(Boolean); // b2
  await page.screenshot({ path: new URL(`lic2b-${key}.png`, outDir).pathname.slice(1), fullPage: true });
  if (w === 1280) {
    // b11 / b12: record a payment from the org-2 row, then the row and the KPI
    const row = page.locator('tbody tr').filter({ hasText: 'Lənkəran' }).first();
    const target = (await page.locator('tbody tr').count()) ? page.locator('tbody tr').nth(2) : row;
    r[key].paymentRow = await target.textContent();
    await target.getByRole('button', { name: 'Ödəniş' }).click();
    const dlg = page.getByRole('dialog', { name: 'Ödəniş qeyd et' });
    await dlg.waitFor();
    r[key].paymentDialog = (await dlg.textContent())?.slice(0, 120);
    await dlg.getByLabel(/Məbləğ/).fill('100');
    await dlg.getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(1500);
    r[key].afterPayment = await licencesPage(page);
    // B-16 «Limit»
    await page.locator('tbody tr').nth(0).getByRole('button', { name: 'Limit' }).click();
    r[key].limitDialog = await page.getByRole('dialog', { name: 'Bağ limiti' }).isVisible();
    await page.keyboard.press('Escape');
    await wait(400);
    // b17 .. b19 customers
    page.urls.length = 0;
    await page.goto(APP + '/platform/customers');
    await wait(1500);
    const select = page.getByLabel('Sıralama');
    r[key].sortOptions = await select.evaluate((s) => [...s.options].map((o) => o.textContent));
    await select.selectOption({ label: 'Ödəniş tarixi' });
    await wait(1200);
    r[key].customersSortSent = page.urls.map((u) => new URL(u).searchParams.get('sort'));
    r[key].customers = await page.evaluate(() => ({
      head: [...document.querySelectorAll('thead th')].map((t) => t.textContent),
      rows: [...document.querySelectorAll('tbody tr')].map((tr) => ({
        name: tr.children[0]?.textContent,
        licence: [...tr.querySelectorAll('td span.block')].map((s) => `${s.textContent} / ${s.nextElementSibling?.textContent}:${/amber/.test(s.nextElementSibling?.className ?? '') ? 'amber' : 'muted'}`).join(''),
      })),
    }));
  }
  await page.context().close();
}

await browser.close();
writeFileSync(new URL('lic2b-live.json', outDir), JSON.stringify(r, null, 2));
console.log(JSON.stringify(r, null, 1).slice(0, 6000));
