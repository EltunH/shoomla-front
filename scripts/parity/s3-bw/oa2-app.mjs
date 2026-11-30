// Fix slice OA2 (owner Q462 b, Q436 a, 2026-11-30): a picker's quick add shows for every name that is not equal to an
// option under the backend name key (case + İ/I/ı), a name that only looks like an option gets the amber «Oxşar ad var»
// note, and the quick party add answers a used name like the full form. Measured on http://localhost:5173 (dev server:
// npx vite) as the Sahib on Quba Bağı: Gəlir «Müştəri» (quick party add) and Məsrəf «Kateqoriya» (registry-backed quick
// add): the list rows, the note, the add row, the toasts, the POST bodies, /v1 answers >= 400, console errors, overflow.
// Usage: node scripts/parity/s3-bw/oa2-app.mjs [width] > scripts/parity/s3-bw/out/oa2-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const errors = [];
const posts = [];
const bad = [];

async function drawer(tab, action, label) {
  const page = await openApp(browser, `/finance?tab=${tab}`, width);
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('request', (r) => {
    const path = new URL(r.url()).pathname;
    if (r.method() === 'POST' && /^\/v1\/(parties|fin-categories)$/.test(path)) {
      posts.push(`${path} ${r.postData()}`);
    }
  });
  page.on('response', (r) => {
    const url = new URL(r.url());
    if (url.pathname.startsWith('/v1/') && r.status() >= 400) {
      bad.push(`${r.status()} ${r.request().method()} ${url.pathname}`);
    }
  });
  await page.waitForTimeout(1000);
  await page.getByRole('button', { name: action }).first().click();
  const dialog = page.getByRole('dialog', { name: action });
  await dialog.waitFor();
  const picker = dialog.getByRole('combobox', { name: label });
  return { page, picker };
}

/** What the open list shows: the rows, the amber note, the add row, the box of the list. */
const listState = (page) =>
  page.evaluate(() => {
    const box = document.querySelector('[role=listbox]')?.parentElement;
    if (!box) return null;
    const r = box.getBoundingClientRect();
    return {
      rows: [...box.querySelectorAll('[role=option]')].map((o) => o.innerText.trim()),
      note: box.querySelector('p[role=status]')?.innerText.trim() ?? null,
      add: box.querySelector('button')?.innerText.trim() ?? null,
      box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
      overflowX: box.scrollWidth > box.clientWidth,
    };
  });
const toasts = (page) =>
  page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.trim()));

async function typeIn(page, picker, text) {
  await picker.click();
  await picker.fill(text);
  await page.waitForTimeout(300);
  return listState(page);
}

// A. Gəlir «Müştəri»: the quick party add.
{
  const { page, picker } = await drawer('income', 'Yeni gəlir', /^Müştəri/);
  show('A1 «aaf meyvə mmc» (case only)', await typeIn(page, picker, 'aaf meyvə mmc'));
  show('A2 «BAKI MARKETLƏRI ASC» (İ/I/ı)', await typeIn(page, picker, 'BAKI MARKETLƏRI ASC'));
  show('A3 «Aaf Meyve MMC» (ə/e, similar)', await typeIn(page, picker, 'Aaf Meyve MMC'));
  await page.getByRole('button', { name: /«Aaf Meyve MMC» — yeni müştəri kimi əlavə et/ }).click();
  await page.waitForTimeout(800);
  show('A3 after click: picker', await picker.inputValue());
  show('A3 after click: toasts', await toasts(page));
  show('A4 «agrokimya mmc» (a supplier)', await typeIn(page, picker, 'agrokimya mmc'));
  await page.getByRole('button', { name: /«agrokimya mmc» — yeni müştəri kimi əlavə et/ }).click();
  await page.waitForTimeout(800);
  show('A4 after click: picker', await picker.inputValue());
  show('A4 after click: toasts', await toasts(page));
  show('A5 «fermer kooperativi» (same type, switched off)', await typeIn(page, picker, 'fermer kooperativi'));
  await page.getByRole('button', { name: /«fermer kooperativi» — yeni müştəri kimi əlavə et/ }).click();
  await page.waitForTimeout(800);
  show('A5 after click: picker', await picker.inputValue());
  show('A5 after click: toasts', await toasts(page));
  show('A overflow', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
  await page.context().close();
}

// B. Məsrəf «Kateqoriya»: the registry-backed quick category add.
{
  const { page, picker } = await drawer('opex', 'Yeni məsrəf', /^Kateqoriya/);
  show('B1 «TƏMIR» (case + I)', await typeIn(page, picker, 'TƏMIR'));
  show('B2 «Temir» (ə/e, similar)', await typeIn(page, picker, 'Temir'));
  await page.getByRole('button', { name: /«Temir» — yeni kateqoriya kimi əlavə et/ }).click();
  await page.waitForTimeout(800);
  show('B2 after click: picker', await picker.inputValue());
  show('B2 after click: toasts', await toasts(page));
  show('B overflow', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
  await page.context().close();
}

show('POST bodies', posts);
show('/v1 answers >= 400', bad);
show('console errors', errors);
await browser.close();
