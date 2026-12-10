// LIC2c1 live run: payment alert kinds (C-2 .. C-4, C-9) on the profile boxes and the İcmal «Diqqət tələb edir» rows
// of the running mock app :5173, at 1280 x 900 and 390 x 844. Usage: node scripts/parity/lic/lic2c1-live.mjs.
// Out: scripts/parity/lic/out/lic2c1-live.json (gitignored).
import { mkdirSync, writeFileSync } from 'node:fs';
import { APP, chromium, wait } from '../agv/sa/lib.mjs';

const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const r = {};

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

// «<strong>title</strong> · sub» boxes with their tone class (P:219).
const boxes = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('strong')]
      .map((s) => s.closest('div'))
      .filter((d) => d && /bg-(red|amber|blue)-50/.test(d.className))
      .map((d) => `${d.textContent} [${d.className.match(/bg-(red|amber|blue)-50/)[1]}]`),
  );

for (const [w, h] of [[1280, 900], [390, 844]]) {
  const page = await signIn(w, h);
  const key = String(w);
  r[key] = {};
  r[key].overview = await page.evaluate(() => document.body.innerText.match(/(Ödəniş|Sınaq|Hesab|Aktivlik|Bağ limiti)[^\n]* — [^\n]*/g));
  for (const id of ['org-2', 'org-4', 'org-3', 'org-1']) {
    await page.goto(APP + `/platform/customers/${id}`);
    await page.getByRole('tablist').waitFor();
    await page.locator('strong').first().waitFor().catch(() => {});
    await wait(1000);
    r[key][id] = await boxes(page);
  }
  r[key].overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
}

await browser.close();
writeFileSync(new URL('lic2c1-live.json', outDir), JSON.stringify(r, null, 2));
console.log(JSON.stringify(r, null, 2));
