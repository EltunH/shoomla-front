// A3-PD D1 gate round 1, app only: «Digər sort…» save with a new trimmed name, the draft after a create (I-46), a typed
// name of a listed sort in another case (I-41), and the varieties the sort picker lists afterwards.
// Usage: node scripts/parity/a3-pd/gate/app-save.mjs
import { chromium, drawerState, openPlantings, pick, pickerOpen, show } from '../h.mjs';

const browser = await chromium.launch();
const d = (p) => p.getByRole('dialog');
const fillRows = async (p, from, to) => {
  await d(p).getByLabel('Başlanğıc cərgə').first().fill(String(from)).catch(() => {});
  const inputs = d(p).locator('fieldset input');
  await inputs.nth(0).fill(String(from));
  await inputs.nth(1).fill(String(to));
};
try {
  const p = await openPlantings(browser, 'app');
  await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
  await p.getByText('Şamaxı Bağı', { exact: true }).last().click();
  await p.waitForTimeout(900);
  await p.getByRole('button', { name: /^\+ Əkmə$/ }).first().click();
  await p.waitForTimeout(700);
  await pick(p, 'app', 'sort axtar…', 'Digər sort…');
  await d(p).getByPlaceholder(/Sortun adını yazın/).fill('  Qırmızı Gala  ');
  await fillRows(p, 1, 2);
  await d(p).getByPlaceholder('məs. 1 (0 = qələmə/toxmacar)').fill('5');
  const reqs = [];
  p.on('request', (r) => { if (r.method() !== 'GET' && r.url().includes('/v1/')) reqs.push(`${r.method()} ${new URL(r.url()).pathname} ${r.postData() ?? ''}`); });
  await d(p).getByRole('button', { name: 'Əkməni yarat' }).click();
  await p.waitForTimeout(1500);
  show('S1 requests', reqs);
  show('S1 drawer open after save', await d(p).count());
  await p.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await p.waitForTimeout(800);
  const s = await drawerState(p, 'app');
  show('S2 header after create', { kv: s.fields.Kvartal?.value, pr: s.fields['Məhsul']?.value, so: s.fields.Sort?.value, custom: s.custom?.value, age: s.fields['Ağac yaşı (alınarkən)']?.value, rows: await d(p).locator('fieldset input').evaluateAll((a) => a.map((i) => i.value)) });
  show('S3 sort list now', await pickerOpen(p, 'app', 'sort axtar…'));
  await p.keyboard.press('Escape');
  // I-41: «gala» typed (Şamaxı Alma has Golden only; use «golden»).
  await pick(p, 'app', 'kvartal axtar…', (await pickerOpen(p, 'app', 'kvartal axtar…')).items.map((x) => x.replace(/^\*/, '')).find((x) => x.startsWith('Alma')));
  await pick(p, 'app', 'sort axtar…', 'Digər sort…');
  await d(p).getByPlaceholder(/Sortun adını yazın/).fill('golden');
  await fillRows(p, 5, 5);
  reqs.length = 0;
  await d(p).getByRole('button', { name: 'Əkməni yarat' }).click();
  await p.waitForTimeout(1500);
  show('S4 requests for «golden»', reqs);
  show('S4 errors', await p.locator('[role="alert"]').allInnerTexts());
} finally {
  await browser.close();
}
