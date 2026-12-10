// LIC2c2 live run: the status dialog's «Sınaq bitir» date (C-10), a trial extended TRIAL -> TRIAL (C-11) and the mock
// PATCH rules seen from the screen (C-16), on the running mock app :5173 at 1280 x 900 and 390 x 844.
// Usage: node scripts/parity/lic/lic2c2-live.mjs. Out: scripts/parity/lic/out/lic2c2-live.json (gitignored).
import { mkdirSync, writeFileSync } from 'node:fs';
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

async function signIn(width, height) {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  page.setDefaultTimeout(8000);
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await page.getByRole('button', { name: /Daxil ol/ }).click();
  await wait(2000);
  return page;
}

async function openStatus(page, id) {
  await page.goto(APP + `/platform/customers/${id}`);
  await page.getByRole('tablist').waitFor();
  await page.getByRole('button', { name: 'Dondur', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  return dialog;
}

const alertText = async (dialog) => (await dialog.getByRole('alert').textContent().catch(() => null))?.trim();
const box = (loc) => loc.evaluate((e) => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), w: Math.round(b.width), h: Math.round(b.height) }; });

for (const [w, h] of [[1280, 900], [390, 844]]) {
  const page = await signIn(w, h);
  const k = {};
  r[String(w)] = k;

  // c9 .. c13 on org-1 (ACTIVE)
  let dialog = await openStatus(page, 'org-1');
  const date = dialog.getByLabel(/Sınaq bitir/);
  k.c9_beforeTrial = await date.count();
  await dialog.getByLabel(/Yeni status/).selectOption('TRIAL');
  k.c9 = {
    title: await dialog.getByRole('heading').first().textContent(),
    label: (await dialog.locator('label', { hasText: 'Sınaq bitir' }).textContent())?.trim(),
    value: await date.inputValue(),
    min: await date.getAttribute('min'),
    today: day(),
    ok: await dialog.getByRole('button', { name: 'Sınağa keçir' }).count(),
    dateBox: await box(date),
    dialogBox: await box(dialog),
  };
  await dialog.getByLabel(/Səbəb/).fill('Pilot başlayır');
  await dialog.getByRole('button', { name: 'Sınağa keçir' }).click();
  k.c10 = await alertText(dialog);
  await date.fill(day(-1));
  await dialog.getByRole('button', { name: 'Sınağa keçir' }).click();
  k.c11 = await alertText(dialog);
  await date.fill(day(14));
  await dialog.getByLabel(/Yeni status/).selectOption('SUSPENDED');
  k.c12_hidden = (await dialog.getByLabel(/Sınaq bitir/).count()) === 0;
  await dialog.getByLabel(/Yeni status/).selectOption('TRIAL');
  k.c12_keptValue = await date.inputValue();
  const bodies = [];
  page.on('request', (req) => {
    if (req.method() === 'PATCH' && req.url().endsWith('/status')) bodies.push(req.postDataJSON());
  });
  await dialog.getByRole('button', { name: 'Sınağa keçir' }).dblclick();
  k.c13_toast = await page.getByText('Hesab sınağa keçirildi').first().textContent().catch(() => null);
  await wait(800);
  k.c13_bodies = [...bodies];
  k.c13_dialogClosed = (await page.getByRole('dialog').count()) === 0;
  await page.getByRole('tab', { name: 'Lisenziya' }).click().catch(() => {});
  await wait(500);
  k.c13_tab = await page.evaluate(() => document.body.innerText.match(/Sınaq bitir[^\n]*\n?[^\n]*/)?.[0] ?? null);

  // c16 + c17 on org-3 (TRIAL)
  dialog = await openStatus(page, 'org-3');
  k.c17_options = await dialog.getByLabel(/Yeni status/).evaluate((s) => [...s.options].map((o) => o.value));
  await dialog.getByLabel(/Yeni status/).selectOption('TRIAL');
  const d3 = dialog.getByLabel(/Sınaq bitir/);
  k.c17_title = await dialog.getByRole('heading').first().textContent();
  k.c17_prefill = await d3.inputValue();
  await dialog.getByLabel(/Səbəb/).fill('Pilot uzadılır');
  await dialog.getByRole('button', { name: 'Uzat' }).click();
  k.c17_same = await alertText(dialog);
  await d3.fill(day(30));
  bodies.length = 0;
  await dialog.getByRole('button', { name: 'Uzat' }).click();
  k.c17_toast = await page.getByText('Sınaq müddəti uzadıldı').first().textContent().catch(() => null);
  await wait(800);
  k.c17_bodies = [...bodies];

  dialog = await openStatus(page, 'org-3');
  await dialog.getByLabel(/Yeni status/).selectOption('TRIAL');
  await dialog.getByLabel(/Sınaq bitir/).fill(day(40));
  await dialog.getByLabel(/Yeni status/).selectOption('SUSPENDED');
  await page.keyboard.press('Escape');
  k.c16_ask = await page.getByText('Yazdıqlarınız yadda saxlanmayıb. Bağlansın?').count();
  k.overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
}

await browser.close();
writeFileSync(new URL('lic2c2-live.json', outDir), JSON.stringify(r, null, 2));
console.log(JSON.stringify(r, null, 2));
