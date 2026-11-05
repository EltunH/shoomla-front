// A3-PD I-51: Enter in the «Digər sort…» name field runs the save checks (live only: jsdom does not submit a form
// from a field when its submit button sits outside the form with `form=`). Usage: node scripts/parity/a3-pd/enter.mjs
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick } from './h.mjs';
const b = await chromium.launch();
const p = await openPlantings(b, 'app');
await openHeaderCreate(p, 'app');
await pick(p, 'app', 'sort axtar…', 'Digər sort…');
const name = drawerOf(p, 'app').getByPlaceholder(/Sortun adını yazın/);
await name.press('Enter');
await p.waitForTimeout(500);
console.log('required shown after Enter:', await drawerOf(p, 'app').getByText('Bu sahə məcburidir', { exact: false }).count());
await b.close();
