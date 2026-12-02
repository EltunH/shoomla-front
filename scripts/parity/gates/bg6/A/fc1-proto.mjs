// Gate BG6 checker A: prototype «TARİXİ DÜZƏLT» (P:3454-3467, P:16085-16104) with the owner's data, Sahib, Quba Bağı.
// Usage: SHOOMLA_OWNER_DATA=… node scripts/parity/gates/bg6/A/fc1-proto.mjs <width> > <scratch>/A-fc1-proto-<width>.txt
import { openFin, modal, toasts } from '../../../fin-a/lib.mjs';
import { launch } from '../lock.mjs';
import { dateBoxStyles } from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 350) => p.waitForTimeout(ms);
async function openRecord(p, doc) {
  const q = p.locator('main input[placeholder^="axtar"]').first();
  if (await q.count()) {
    await q.fill(doc);
    await wait(p, 500);
  }
  const row = p.locator('main tr.agri-row', { hasText: doc }).first();
  if (!(await row.count())) return false;
  const eye = row.locator('button[title="Ətraflı bax"]');
  if (await eye.count()) await eye.first().click();
  else await row.click();
  await wait(p, 500);
  return true;
}
const setDate = async (p, v) => {
  await p.locator('input[type="date"]').last().fill(v);
  await wait(p, 300);
  return dateBoxStyles(p);
};

const browser = await launch();
try {
  const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
  show('P1 MS-038 opened', await openRecord(p, 'MS-038'));
  show('P1 modal', (await modal(p))?.box);
  show('P1 box at open', await dateBoxStyles(p));
  await p.locator('input[type="date"]').last().focus();
  await p.keyboard.press('Tab');
  await wait(p, 200);
  show('P2 focus + Tab', (await dateBoxStyles(p)).button);
  show('P3 2026-07-10 (valid)', await setDate(p, '2026-07-10'));
  show('P4 2026-07-20 (after ÖD-043 16.07)', await setDate(p, '2026-07-20'));
  show('P5 2026-07-16 (payment day)', (await setDate(p, '2026-07-16')).button);
  await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
  await wait(p);
  await openRecord(p, 'MS-116');
  show('P6 MS-116 lines', (await modal(p))?.text?.slice(0, 6));
  await setDate(p, '2026-10-20');
  await p.getByRole('button', { name: 'Tarixi saxla' }).dblclick();
  await p.waitForTimeout(150);
  show('P7 toasts after double click', await toasts(p));
  show('P7 box after save', await dateBoxStyles(p));
  show('P7 lines after save', (await modal(p))?.text?.slice(0, 6));
  await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
  await wait(p);
  show(
    'P8 MS-116 row after save',
    await p.locator('main tr.agri-row', { hasText: 'MS-116' }).first().innerText().then((t) => t.replace(/\s+/g, ' ')),
  );
  await p.context().close();
} finally {
  await browser.close();
}
