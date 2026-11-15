// Gate followups-f1 (F1a1 + F1a2): sweep the land screens for land words on one orchard, as sahib@.
// List, sort finder, detail + «Tarixçə», row card, create wizard steps 1-4 (both «bölgü» states), edit wizard title
// and the impact dialog (closed with «Geri qayıt» / «Ləğv et», nothing saved).
// Usage: node scripts/parity/gate-followups-f1/land-app.mjs <width> <farm name> <detail id> <row-card id> <impact id>
//   e.g. 1280 "Şamaxı Bağı" f2k1 f2k2 f2k3 > out/land-samaxi-1280.txt
import { chromium, openApp, APP_URL, dump, log, pickFarm, overflow } from './sweep-lib.mjs';

const [width = '1280', farm = 'Şamaxı Bağı', detailId = 'f2k1', rowId = 'f2k2', impactId = 'f2k3'] =
  process.argv.slice(2);
const browser = await chromium.launch();
const p = await openApp(browser, '/orchards', Number(width), 900);
await pickFarm(p, farm);
await dump(p, 'list', 'main');
await p.getByRole('button', { name: /^Filtr/ }).first().click();
await p.waitForTimeout(800);
await dump(p, 'sort finder', 'body');
await p.keyboard.press('Escape');

await p.goto(`${APP_URL}/orchards/${detailId}`);
await p.waitForTimeout(1800);
await dump(p, `detail ${detailId}`, 'main');
const history = p.getByRole('tab', { name: /Tarixçə/ }).or(p.getByRole('button', { name: /Tarixçə/ }));
if (await history.count()) {
  await history.first().click();
  await p.waitForTimeout(1200);
  await dump(p, `detail ${detailId} Tarixçə`, 'main');
  log('timeline rows', await p.evaluate(() => [...document.querySelectorAll('main li')].filter((li) => li.offsetParent && /yaradıldı|redaktə edildi|Sİ-/.test(li.textContent)).slice(0, 8).map((li) => {
    const r = li.getBoundingClientRect();
    return `${li.textContent.replace(/\s+/g, ' ').trim().slice(0, 160)} | ${Math.round(r.width)}x${Math.round(r.height)}`;
  })));
} else log('Tarixçə', 'no tab found');

await p.goto(`${APP_URL}/orchards/${rowId}?row=1`);
await p.waitForTimeout(1800);
await dump(p, `row card ${rowId} row 1`, '[data-testid=row-card]');

// Create wizard.
await p.goto(`${APP_URL}/orchards`);
await p.waitForTimeout(1500);
await p.getByRole('button', { name: /əlavə et$/ }).first().click();
const d = p.getByRole('dialog');
await d.waitFor();
await p.waitForTimeout(600);
await dump(p, 'wizard step 1 (empty)', '[role=dialog]');
await d.getByLabel(/^Meyvə/).click();
await d.getByRole('option').filter({ visible: true }).first().click();
await p.waitForTimeout(800);
await dump(p, 'wizard step 1 (fruit picked)', '[role=dialog]');
const next = async () => {
  await p.waitForTimeout(400);
  await d.getByRole('button', { name: 'Növbəti' }).click();
  await p.waitForTimeout(800);
};
await next();
await d.getByLabel(/^Cərgə sayı/).fill('20');
await d.getByLabel(/^Uzunluq/).fill('150');
await dump(p, 'wizard step 2', '[role=dialog]');
await next();
await dump(p, 'wizard step 3 (no split)', '[role=dialog]');
await d.getByRole('checkbox').first().check();
await p.waitForTimeout(700);
const auto = d.getByRole('button', { name: /Avtomatik böl/ });
if (await auto.count()) await auto.click();
await p.waitForTimeout(800);
await dump(p, 'wizard step 3 (split on, auto)', '[role=dialog]');
await next();
await dump(p, 'wizard step 4', '[role=dialog]');
log('wizard overflow', await overflow(p));
await d.getByRole('button', { name: 'Ləğv et' }).click();
await p.waitForTimeout(500);

// Edit wizard + impact dialog: turn the split off on a parcel with section-target plantings.
await p.goto(`${APP_URL}/orchards/${impactId}`);
await p.waitForTimeout(1600);
await p.getByRole('button', { name: 'Redaktə' }).first().click();
await d.waitFor();
await p.waitForTimeout(600);
await dump(p, `edit ${impactId} step 1`, '[role=dialog]');
await next();
const rows = d.getByLabel(/^Cərgə sayı/).first();
const before = await rows.inputValue();
await rows.fill('2');
await next();
const box = d.getByRole('checkbox').first();
if (await box.isChecked()) await box.uncheck();
await next();
await p.waitForTimeout(400);
await d.getByRole('button', { name: 'Yadda saxla' }).click();
await p.waitForTimeout(1500);
log('rows before', before);
await dump(p, `impact dialog ${impactId} (rows 2, split off)`, '[role=dialog]');
log('impact overflow', await overflow(p));
await browser.close();
