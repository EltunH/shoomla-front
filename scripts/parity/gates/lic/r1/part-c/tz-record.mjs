// Gate LIC2 r1 part C: the record dialog with «Köçürmə tarixi» = the local today while the UTC date is still
// yesterday (00:00 .. 04:00 Asia/Baku). Usage: node scripts/parity/gates/lic/r1/part-c/tz-record.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { APP, chromium, wait } from '../../../../agv/sa/lib.mjs';

const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const r = { localNow: new Date().toString(), utcNow: new Date().toISOString() };
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  page.setDefaultTimeout(8000);
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await page.getByRole('button', { name: /Daxil ol/ }).click();
  await wait(2000);
  await page.evaluate(() => {
    history.pushState({}, '', '/platform/customers/org-2');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await wait(1500);
  r.alertsOrg2 = await page.evaluate(() =>
    document.body.innerText.split('\n').filter((l) => /gün qalıb|gün keçib/.test(l)),
  );
  await page.getByRole('tab', { name: 'Lisenziya' }).click();
  await wait(800);
  await page.getByRole('button', { name: 'Ödəniş qeyd et' }).first().click();
  const dlg = page.getByRole('dialog');
  await dlg.waitFor();
  const paidOn = dlg.getByLabel(/Köçürmə tarixi/);
  r.paidOnDefault = await paidOn.inputValue();
  r.paidOnMax = await paidOn.getAttribute('max');
  await dlg.getByLabel(/Məbləğ, ₼/).fill('100');
  await dlg.getByLabel(/Ödənilib \(tarixə qədər\)/).fill('2027-06-30');
  await dlg.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(1500);
  r.dialogAfterSave = await page.evaluate(() =>
    [...document.querySelectorAll('[role=dialog]')].map((d) => d.innerText.replace(/\s+/g, ' ')),
  );
} catch (e) {
  r.error = String(e).slice(0, 300);
}
await browser.close();
writeFileSync(new URL('tz-record.json', outDir), JSON.stringify(r, null, 2));
console.log(JSON.stringify(r, null, 2));
