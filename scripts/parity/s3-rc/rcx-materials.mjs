// Group RC pre-gate reader check, item RC6. One page as sahib@ on Quba Bağı:
// - card: Reyestr › Materiallar «Yeni material» on «Gübrə-dərman»: the card box, its client / scroll height and those of
//   its scrolling parts (app 860 vs prototype 971 high at a 900 viewport);
// - wizard (R-3): the kvartal edit wizard «Material» step datalist before and after «Bordo qarışığı» is switched off and
//   «Karbamid» renamed «Karbamid X»;
// - waits (R-6): the complete dialogs of Sİ-026 (harvest on 3-cü kvartal, PHI of the Topaz spray of 21.10) and Sİ-028
//   (pruning, hand re-entry) before and after Topaz PHI 14 → 3 and hand re-entry 7 → 2 in the registry.
// Usage: node scripts/parity/s3-rc/rcx-materials.mjs [width=1280] > <outside the repo>
import { btnInModal, chromium, clearToasts, dlg, navTo, openEdit, registryTab, show, start, toastAfter, toggleRow, wait } from './rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();

const box = (p) => dlg(p).evaluate((d) => {
  const r = d.getBoundingClientRect();
  const scrollers = [d, ...d.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(e).overflowY));
  return {
    box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
    maxHeight: getComputedStyle(d).maxHeight,
    scrollers: scrollers.map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ').slice(0, 3).join('.')} client ${e.clientHeight} scroll ${e.scrollHeight}`),
    viewport: `${innerWidth}x${innerHeight}`,
  };
});
async function wizardList(p, tag) {
  // The create wizard (the edit wizard's material step has no trellis block, StepMaterial.tsx:88).
  await navTo(p, width, '/orchards');
  await p.locator('main').getByRole('button', { name: /əlavə et$/ }).first().click(); await wait(p, 900);
  const d = dlg(p);
  await d.getByLabel(/^Meyvə/).click(); await d.getByRole('option').filter({ visible: true }).first().click(); await wait(p, 600);
  const next = async () => { await d.getByRole('button', { name: 'Növbəti' }).click(); await wait(p, 800); };
  await next();
  await d.getByLabel(/^Cərgə sayı/).fill('20'); await d.getByLabel(/^Uzunluq/).fill('150');
  await next();
  await next();
  show(`${tag} wizard step`, (await dlg(p).innerText()).split('\n').find((t) => /Addım/.test(t)) ?? null);
  show(`${tag} datalist`, await dlg(p).locator('datalist option').evaluateAll((os) => os.map((o) => o.value)));
  await d.getByRole('button', { name: 'Ləğv et' }).click(); await wait(p, 500);
  if (await p.getByRole('dialog').count()) show(`${tag} dialog left`, (await dlg(p).innerText()).split('\n').slice(0, 3));
}
async function waits(p, tag) {
  await navTo(p, width, '/field-work');
  const c = p.getByRole('button', { name: 'Təmizlə', exact: true }); if (await c.count()) { await c.first().click(); await wait(p, 600); }
  for (const doc of ['Sİ-026', 'Sİ-028']) {
    const row = p.locator('main tr, main li').filter({ hasText: doc }).first();
    if (!(await row.count())) { show(`${tag} ${doc}`, '(no line)'); continue; }
    await row.getByRole('button', { name: 'Tamamla' }).click(); await wait(p, 1200);
    show(`${tag} ${doc} complete dialog waits`, (await dlg(p).innerText()).split('\n').map((t) => t.trim()).filter((t) => /PHI|gözləmə|çıxış|təhlükəsiz/i.test(t)).slice(0, 4));
    await p.keyboard.press('Escape'); await wait(p, 500);
    if (await p.getByRole('dialog').count()) { await p.keyboard.press('Escape'); await wait(p, 400); }
  }
}

try {
  const p = await start(browser, '/registry/materials', width);
  // Card height.
  await p.locator('main').getByRole('button', { name: 'Yeni material', exact: true }).click(); await wait(p, 500);
  await dlg(p).getByLabel(/^Kateqoriya/).selectOption({ label: 'Gübrə-dərman' }); await wait(p, 500);
  show('K Gübrə-dərman add card', await box(p));
  await btnInModal(p, 'Ləğv et').click(); await wait(p, 400);
  // Readers before.
  await wizardList(p, 'W0 before');
  await waits(p, 'P0 before');
  // Registry writes.
  await registryTab(p, width, 'materials');
  show('W1 «Bordo qarışığı» off', await toggleRow(p, width, 'Bordo qarışığı'));
  await openEdit(p, width, 'Karbamid');
  await dlg(p).getByLabel(/^Ad/).fill('Karbamid X');
  await btnInModal(p, 'Yadda saxla').click();
  show('W1 rename «Karbamid X»', await toastAfter(p)); await clearToasts(p);
  await openEdit(p, width, 'Topaz 100 EC');
  await dlg(p).getByLabel(/^PHI/).fill('3');
  await dlg(p).getByLabel(/^Sahəyə çıxış — əl/).fill('2');
  await btnInModal(p, 'Yadda saxla').click();
  show('P1 Topaz PHI 3, hand 2', await toastAfter(p)); await clearToasts(p);
  if (await p.getByRole('dialog').count()) show('P1 dialog left', (await dlg(p).innerText()).split('\n').slice(0, 6));
  // Readers after.
  await wizardList(p, 'W2 after');
  await waits(p, 'P2 after');
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
