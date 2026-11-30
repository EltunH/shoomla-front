// Fix slice OA2b (owner Q436 a, 2026-11-30): the Alış drawer's quick supplier «+ «X» — yeni təchizatçı kimi əlavə et»
// answers a used name like the full party form (`useQuickParty`, AN-278). Measured on http://localhost:5173 (dev server:
// npx vite) as the Sahib on Quba Bağı: the list state, the toasts, the picked value, the POST bodies, /v1 answers >= 400,
// console errors and overflow. The switched-off and «another writer» cases need a second writer or a mock db edit: they
// are covered by src/test/oa2PickerQuickAdd.test.tsx P-2 / P-3, not here.
// Usage: node scripts/parity/s3-bw/oa2b-app.mjs [width] > scripts/parity/s3-bw/out/oa2b-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const errors = [];
const posts = [];
const bad = [];

const page = await openApp(browser, '/materials', width);
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('request', (r) => {
  const path = new URL(r.url()).pathname;
  if (r.method() === 'POST' && path === '/v1/parties') posts.push(`${path} ${r.postData()}`);
});
page.on('response', (r) => {
  const url = new URL(r.url());
  if (url.pathname.startsWith('/v1/') && r.status() >= 400) {
    bad.push(`${r.status()} ${r.request().method()} ${url.pathname}`);
  }
});
await page.waitForTimeout(1000);
await page.getByRole('button', { name: 'Alış', exact: true }).first().click();
const dialog = page.getByRole('dialog', { name: 'Yeni anbar elementi' });
await dialog.waitFor();
const picker = dialog.getByRole('combobox', { name: /^Təchizatçı/ });

const listState = () =>
  page.evaluate(() => {
    const box = document.querySelector('[role=listbox]')?.parentElement;
    if (!box) return null;
    const r = box.getBoundingClientRect();
    return {
      rows: [...box.querySelectorAll('[role=option]')].map((o) => o.innerText.trim()),
      note: box.querySelector('p[role=status]')?.innerText.trim() ?? null,
      add: box.querySelector('button')?.innerText.trim() ?? null,
      box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
    };
  });
const toasts = () =>
  page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.trim()));
async function quick(tag, name) {
  await picker.click();
  await picker.fill(name);
  await page.waitForTimeout(300);
  show(`${tag} list`, await listState());
  const add = page.getByRole('button', { name: `+ «${name}» — yeni təchizatçı kimi əlavə et` });
  if ((await add.count()) === 0) return;
  await add.click();
  await page.waitForTimeout(800);
  show(`${tag} picker`, await picker.inputValue());
  show(`${tag} toasts`, await toasts());
}

await quick('C1 «box pak mmc» (same type, listed)', 'box pak mmc');
await quick('C2 «Aaf Meyvə MMC» (a customer)', 'Aaf Meyvə MMC');
await quick('C3 «OA2b Yeni Satıcı» (new)', 'OA2b Yeni Satıcı');
show('overflow', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
show('POST bodies', posts);
show('/v1 answers >= 400', bad);
show('console errors', errors);
await browser.close();
