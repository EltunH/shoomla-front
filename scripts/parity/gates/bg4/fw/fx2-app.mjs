// Fix slice FX2 (docs/inventory/drafts/fx2-contract-main.md): the app against the backend contract of `main` `cdf4568`.
// Measured on http://localhost:5173 (dev server: npx vite, MSW mock): the Sahib completes the WATER line Sİ-016 with its
// serving lake and, in a fresh session, with «Göl yoxdur» (the POST body keys), corrects Sİ-017 in the detail (the PUT
// body), the journal water text; the Aqronom opens the leased f1k2 (no lease-schedule request, no 403, the lease cell);
// the Sahib's f1k2 «Bu sezon su» (the season-water read); /v1 answers >= 400, console errors, page overflow.
// Usage: node scripts/parity/s3-bw/fx2-app.mjs [width] > scripts/parity/s3-bw/out/fx2-app-<width>.txt
import { chromium, openApp } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const errors = [];
const bad = [];

/** Records console errors, /v1 >= 400 and the given requests of a page. */
function watch(page, label, pick = () => false) {
  const seen = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(`${label}: ${m.text()}`));
  page.on('response', (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400)
      bad.push(`${label}: ${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  page.on('request', (r) => {
    if (pick(r)) seen.push({ method: r.method(), url: new URL(r.url()).pathname + new URL(r.url()).search, body: r.postData() });
  });
  return seen;
}
const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
/** The visible journal row / card that names the document. */
async function rowOf(page, docNo) {
  const rows = page.locator('tr, li').filter({ hasText: docNo });
  for (let index = 0; index < (await rows.count()); index += 1) {
    if (await rows.nth(index).isVisible()) return rows.nth(index);
  }
  throw new Error(`no visible row ${docNo}`);
}
async function openJournal(email = 'sahib@shoomla.az') {
  const page = await openApp(browser, '/field-work', width, 900, email);
  await page.getByRole('heading', { name: 'Sahə işləri jurnalı' }).waitFor();
  const clear = page.getByRole('button', { name: 'Təmizlə' });
  if (await clear.count()) await clear.first().click();
  await page.getByText('Sİ-001').first().waitFor();
  return page;
}
const waterText = async (page, docNo) =>
  (await (await rowOf(page, docNo)).innerText()).split('\n').find((line) => line.startsWith('Su:')) ?? null;

/** Completes Sİ-016 (fact 10, 4 h, PAYABLE by Elşən) with the given lake value ('' = the default). */
async function completeIrrigation(lake) {
  const page = await openJournal();
  const posts = watch(page, `complete ${lake || 'default'}`, (r) => r.method() === 'POST' && r.url().endsWith('/complete'));
  const puts = watch(page, `complete ${lake || 'default'}`, (r) => r.method() === 'PUT' && r.url().endsWith('/water'));
  await (await rowOf(page, 'Sİ-016')).getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: 'İşi tamamla — axşam faktı' });
  await dialog.waitFor();
  const select = dialog.getByRole('combobox', { name: 'Göl' });
  await page.waitForFunction(() => {
    const el = document.querySelector('#work-complete-lake');
    return el instanceof HTMLSelectElement && !el.disabled;
  });
  show(`[${lake || 'default'}] lake options`, await select.locator('option').allTextContents());
  if (lake) await select.selectOption(lake);
  show(`[${lake || 'default'}] lake picked`, await select.inputValue());
  await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('10');
  await dialog.getByLabel(/^Neçə saat/).fill('4');
  await dialog.getByRole('button', { name: 'Veriləcək — işçi borcu' }).click();
  await dialog.getByRole('combobox', { name: /Tapşırıq verən/ }).click();
  await dialog.getByRole('option', { name: 'Elşən Quliyev' }).click();
  show(`[${lake || 'default'}] overflow (dialog open)`, await overflow(page));
  await dialog.getByRole('button', { name: 'İşi tamamla' }).click();
  await dialog.waitFor({ state: 'detached' });
  await page.waitForTimeout(800);
  const body = JSON.parse(posts[0]?.body ?? '{}');
  show(`[${lake || 'default'}] POST complete body keys`, Object.keys(body).sort());
  show(`[${lake || 'default'}] POST water keys`, { waterHoursMilli: body.waterHoursMilli, waterLakeId: body.waterLakeId });
  show(`[${lake || 'default'}] PUT /water requests`, puts.length);
  show(`[${lake || 'default'}] journal water text`, await waterText(page, 'Sİ-016'));
  show(`[${lake || 'default'}] overflow`, await overflow(page));
  await page.context().close();
}

await completeIrrigation('');
await completeIrrigation('none');

// The detail correction of Sİ-017 (4 h on Göl №1): 5 h with a reason.
{
  const page = await openJournal();
  const puts = watch(page, 'correction', (r) => r.method() === 'PUT' && r.url().endsWith('/water'));
  await (await rowOf(page, 'Sİ-017')).getByRole('button', { name: 'Sİ-017 — ətraflı bax' }).click();
  const detail = page.getByRole('dialog', { name: /Sİ-017/ });
  await detail.waitFor();
  show('[correction] water text before', (await detail.innerText()).split('\n').find((line) => line.startsWith('Su:')) ?? null);
  await detail.getByRole('button', { name: 'Su faktını düzəlt' }).click();
  const hours = detail.getByLabel('Neçə saat');
  await hours.fill('5');
  await detail.getByLabel('Düzəliş səbəbi').fill('Saat səhv yazılıb');
  await detail.getByRole('button', { name: 'Yadda saxla' }).click();
  await page.waitForTimeout(800);
  show('[correction] PUT body', puts.map((item) => JSON.parse(item.body ?? '{}')));
  show('[correction] water text after', (await detail.innerText()).split('\n').find((line) => line.startsWith('Su:')) ?? null);
  show('[correction] overflow', await overflow(page));
  await page.context().close();
}

// The Aqronom on the leased f1k2: no lease-schedule request, the lease cell without money.
{
  const page = await openApp(browser, '/orchards/f1k2', width, 900, 'aqronom@shoomla.az');
  const reads = watch(page, 'aqronom f1k2', (r) => /\/v1\/.*(lease-schedule|season-water|\/tenure)/.test(r.url()));
  await page.reload();
  await page.waitForLoadState('networkidle');
  await page.getByText('İcarə şərtləri').first().waitFor();
  const cell = async (label) =>
    page.evaluate((text) => {
      const term = [...document.querySelectorAll('dt')].find((dt) => dt.textContent === text);
      return term?.nextElementSibling?.textContent ?? null;
    }, label);
  show('[aqronom f1k2] lease cell', await cell('İcarə şərtləri'));
  show('[aqronom f1k2] season water cell', await cell('Bu sezon su'));
  show('[aqronom f1k2] tenure / schedule / season reads', reads.map((item) => `${item.method} ${item.url}`));
  show('[aqronom f1k2] overflow', await overflow(page));
  await page.context().close();
}

// The Sahib's f1k2: «Bu sezon su» from the irrigation read, the lease cell with money.
{
  const page = await openApp(browser, '/orchards/f1k2', width);
  const reads = watch(page, 'sahib f1k2', (r) => /\/v1\/.*(lease-schedule|season-water)/.test(r.url()));
  await page.reload();
  await page.waitForLoadState('networkidle');
  await page.getByText('Bu sezon su').first().waitFor();
  const cell = async (label) =>
    page.evaluate((text) => {
      const term = [...document.querySelectorAll('dt')].find((dt) => dt.textContent === text);
      return term?.nextElementSibling?.textContent ?? null;
    }, label);
  show('[sahib f1k2] lease cell', await cell('İcarə şərtləri'));
  show('[sahib f1k2] season water cell', await cell('Bu sezon su'));
  show('[sahib f1k2] schedule / season reads', reads.map((item) => `${item.method} ${item.url}`));
  show('[sahib f1k2] overflow', await overflow(page));
  await page.context().close();
}

show('/v1 >= 400', [...new Set(bad)]);
show('console errors', errors);
await browser.close();
