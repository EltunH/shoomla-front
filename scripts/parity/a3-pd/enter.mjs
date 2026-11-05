// A3-PD I-51 (D1) and D5 I-13: Enter in the «Digər sort…» name field does what the save button does: nothing while the
// save is grey, else the save (live only: jsdom does not submit a form from a field when its submit button sits
// outside the form with `form=`). Usage: node scripts/parity/a3-pd/enter.mjs
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick } from './h.mjs';
const b = await chromium.launch();
const p = await openPlantings(b, 'app');
await openHeaderCreate(p, 'app');
const d = drawerOf(p, 'app');
await pick(p, 'app', 'kvartal axtar…', 'Alma bağı · 3-cü kvartal');
await pick(p, 'app', 'sort axtar…', 'Digər sort…');
const name = d.getByPlaceholder(/Sortun adını yazın/);
await name.press('Enter');
await p.waitForTimeout(500);
console.log('grey save, Enter: drawer open', await p.getByRole('dialog').count(), '· required shown', await d.getByText('Bu sahə məcburidir', { exact: false }).count());
await d.getByPlaceholder('başlanğıc').first().fill('1');
await d.getByPlaceholder('son').first().fill('2');
await d.locator('[title^="Hər cərgədə ağac sayı"]').first().fill('5');
await name.fill('Enter Sort');
await p.waitForTimeout(1000);
await name.press('Enter');
await p.waitForTimeout(1200);
console.log('green save, Enter: drawer open', await p.getByRole('dialog').count());
await b.close();
