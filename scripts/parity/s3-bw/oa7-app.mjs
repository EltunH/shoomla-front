// Phase OA slice OA7 (owner Q464 b, 2026-11-30): the sale's «Qayıtmır» tara line shows the backend's residual value
// from the sale preview (`residualValueQepik`, BR-08), «—» while there is none, then the BW3a text. Measured on
// http://localhost:5173 (dev server: npx vite) in Maliyyə › Yeni gəlir as the Sahib (az, en) and the Mühasib (az): the
// line after count 3 and 5 of Plastik yeşik and with a second line (Taxta palet 1), the preview answers' lines, the
// sale POST keys, /v1 answers >= 400, console errors, page overflow (drawer open).
// Usage: node scripts/parity/s3-bw/oa7-app.mjs [width] > scripts/parity/s3-bw/out/oa7-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const LABELS = {
  az: { open: 'Yeni gəlir', tara: /^Yüklə qayıdan tara getdi/, noReturn: 'Qayıtmır', qty: 'Say', add: 'Tara sətri', type: 'Tara növü' },
  en: { open: 'New income', tara: /^Returnable packaging went/, noReturn: 'Does not return', qty: 'Count', add: null, type: null },
};

for (const [email, lang] of [
  ['sahib@shoomla.az', 'az'],
  ['sahib@shoomla.az', 'en'],
  ['muhasib@shoomla.az', 'az'],
]) {
  const page = await openApp(browser, '/finance', width, 900, email);
  const L = LABELS[lang];
  const errors = [];
  const bad = [];
  const previews = [];
  const sentLineKeys = new Set();
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('request', (r) => {
    if (r.method() !== 'POST' || !/\/v1\/finance\/sales\/preview$/.test(new URL(r.url()).pathname)) return;
    for (const line of JSON.parse(r.postData() ?? '{}').taraLines ?? []) sentLineKeys.add(Object.keys(line).join(','));
  });
  page.on('response', async (r) => {
    if (!r.url().includes('/v1/')) return;
    if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
    if (/\/v1\/finance\/sales\/preview$/.test(new URL(r.url()).pathname) && r.ok()) {
      const json = await r.json().catch(() => null);
      previews.push(json?.data?.tara?.lines ?? null);
    }
  });
  if (lang !== 'az') {
    await page.evaluate((language) => {
      localStorage.setItem('shoomla.language', JSON.stringify({ state: { language }, version: 1 }));
    }, lang);
    await page.reload();
    await page.waitForLoadState('networkidle');
  }
  console.log(`== ${email} ${lang} @${width}`);
  await page.getByRole('button', { name: L.open }).first().click();
  const drawer = page.getByRole('dialog', { name: L.open });
  await drawer.waitFor();
  await drawer.getByRole('switch', { name: L.tara }).click();
  await page.waitForTimeout(800);
  await drawer.getByRole('button', { name: L.noReturn }).first().click();
  const lines = () =>
    drawer.evaluate((root) =>
      [...root.querySelectorAll('p')]
        .map((p) => p.textContent.replaceAll(' ', ' '))
        .filter((text) => /^(Qalıq dəyəri:|Residual value:|Kataloqda|No price)/.test(text)),
    );
  show('no count yet', await lines());
  const counts = drawer.getByRole('spinbutton', { name: L.qty });
  await counts.first().fill('3');
  await page.waitForTimeout(1200);
  show('count 3', await lines());
  await counts.first().fill('5');
  await page.waitForTimeout(1200);
  show('count 5', await lines());
  if (L.add) {
    await drawer.getByRole('button', { name: L.add }).click();
    await drawer.getByRole('combobox', { name: L.type }).nth(1).selectOption({ label: 'Taxta palet' });
    await counts.nth(1).fill('1');
    await drawer.getByRole('button', { name: L.noReturn }).nth(1).click();
    await page.waitForTimeout(1200);
    show('two lines (box 5, pallet 1)', await lines());
  }
  show('last preview tara lines', previews.at(-1));
  show('sent taraLines keys', [...sentLineKeys]);
  show('overflow (drawer open)', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
  show('/v1 >= 400', [...new Set(bad)]);
  show('console errors', errors);
  await page.context().close();
}
await browser.close();
