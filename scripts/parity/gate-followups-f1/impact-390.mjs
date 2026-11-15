// Gate followups-f1: the impact dialog of an edit (rows 30 -> 2, split off) at a width, with screenshots.
// Usage: node scripts/parity/gate-followups-f1/impact-390.mjs <width> <parcel id> > out/impact-<width>.txt
import { chromium, openApp, APP_URL, dump, log, pickFarm } from './sweep-lib.mjs';

const [width = '390', id = 'f2k3'] = process.argv.slice(2);
const browser = await chromium.launch();
const p = await openApp(browser, '/orchards', Number(width), 900);
await pickFarm(p, process.argv[4] ?? 'Şamaxı Bağı');
await p.goto(`${APP_URL}/orchards/${id}`);
await p.waitForTimeout(1800);
await p.getByRole('button', { name: 'Redaktə' }).first().click();
const d = p.getByRole('dialog');
await d.waitFor();
const next = async () => {
  await p.waitForTimeout(400);
  await d.getByRole('button', { name: 'Növbəti' }).click();
  await p.waitForTimeout(800);
};
await next();
await d.getByLabel(/^Cərgə sayı/).first().fill('2');
await next();
const box = d.getByRole('checkbox').first();
if (await box.isChecked()) await box.uncheck();
await next();
const save = d.getByRole('button', { name: 'Yadda saxla' });
log('save buttons', await save.count());
await save.last().scrollIntoViewIfNeeded();
await save.last().click();
await p.waitForTimeout(1800);
log('dialogs', await p.evaluate(() => [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].map((e) => `${e.getAttribute('role')} ${e.textContent.slice(0, 80)}`)));
await dump(p, 'impact', '[role=dialog],[role=alertdialog]');
await p.screenshot({ path: `out/impact-${width}.png` });
const back = p.getByRole('button', { name: /^Geri qayıt/ });
if (await back.count()) await back.click();
await browser.close();
