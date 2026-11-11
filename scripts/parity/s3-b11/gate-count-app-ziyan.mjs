// Gate S3 B11e1 (round 1) on the app: a shortfall count writes its Ziyan row (seen in Maliyyə › Ziyan through in-app
// navigation, so the MSW data survives), and «Sayıma keç» from Quba Bağı (console warnings while it lands).
// Usage: node scripts/parity/s3-b11/gate-count-app-ziyan.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const dlg = (p) => p.getByRole('dialog').last();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const inApp = (p, path) => p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);

try {
  const p = await openApp(browser, '/materials', width);
  const errs = [];
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 160)); });
  await wait(p, 800);
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 900);
  await p.getByRole('button', { name: 'Sayım', exact: true }).click();
  await dlg(p).getByTestId('tara-count-system').waitFor();
  const sys = (await dlg(p).getByTestId('tara-count-system').innerText()).split(' ')[0];
  await dlg(p).getByLabel(/İndi neçə var/).fill(String(Number(sys) - 2));
  await wait(p, 900);
  await dlg(p).getByLabel(/Fərqin səbəbi/).fill('sınıb gate');
  await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(p, 1000);
  await inApp(p, '/finance?tab=write-offs');
  await wait(p, 2000);
  show('Z1 Ziyan text with «Tara sayım»', await p.evaluate(() => document.body.innerText.split('\n').filter((t) => /Tara sayım|sınıb gate/.test(t)).slice(0, 4)));
  // «Sayıma keç» from Quba Bağı, materials last on «Anbar»
  await inApp(p, '/materials');
  await wait(p, 1000);
  const anbar = p.getByRole('button', { name: /^Anbar/ }).first();
  if (await anbar.count()) { await anbar.click(); await wait(p, 600); }
  await inApp(p, '/finance?tab=opex');
  await wait(p, 1500);
  errs.length = 0;
  await p.getByRole('button', { name: /MS-002.*ləğv|ləğv.*MS-002/i }).first().click();
  await wait(p);
  await dlg(p).getByRole('textbox').fill('test ləğv');
  await dlg(p).getByRole('button', { name: 'Ləğv et' }).click();
  await wait(p, 900);
  await dlg(p).getByRole('button', { name: 'Sayıma keç' }).click();
  await wait(p, 1500);
  show('Z2 after Sayıma keç', { url: new URL(p.url()).pathname, card: (await p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].at(-1)?.innerText.split('\n').slice(0, 1))) ?? null });
  show('Z2 console', errs);
  await p.goBack();
  await wait(p, 1000);
  show('Z3 after Back', { url: new URL(p.url()).pathname, dialog: await p.getByRole('dialog').count() });
} finally {
  await browser.close();
}
