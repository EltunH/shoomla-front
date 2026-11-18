// Group RC pre-gate reader check, item RC2: the history readers of loss reasons after catalogue changes. In one app
// page (MSW mock, no reload): Reyestr › İtki səbəbləri adds «Dolu» and «Dolu test»; Əkmələr › 1-ci kvartal › Fuji
// records three tree losses: «Dolu test» picked, «dolu» typed (folds onto «Dolu», Q211 a), the base «Mexaniki zədə»
// picked; Reyestr then switches «Dolu» and «Mexaniki zədə» off and renames «Dolu test» → «Dolu testi». Then reads every
// history reader (they keep the stored text, P:13648): Əkmələr › Tarixçə, Torpaq › parcel timeline and row card
// «İTKİ TARİXÇƏSİ», Maliyyə › Ziyan (rows and a detail).
// Usage: node scripts/parity/s3-rc/rcx-history.mjs [width=1280] > <outside the repo>; then copy to out/rcx-history-{width}.txt
import { btnInModal, chromium, clearToasts, dlg, lines, navTo, openEdit, registryTab, show, start, toastAfter, toasts, toggleRow, wait } from './rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const RX = /dolu|mexaniki/i;
const browser = await chromium.launch();

async function openLoss(p) {
  if (!p.url().includes('/plantings')) await navTo(p, width, '/plantings');
  const lossBtn = p.getByRole('button', { name: 'İtki / köçür' }).first();
  if (!p.url().includes('parcel=f1k1')) { await p.getByRole('button', { name: '1-ci kvartal' }).first().click(); await wait(p, 900); }
  for (let i = 0; i < 2 && !(await lossBtn.isVisible().catch(() => false)); i += 1) { await p.getByRole('button', { name: /Fuji/ }).first().click(); await wait(p, 600); }
  await lossBtn.click(); await wait(p, 700);
  return p.getByRole('dialog', { name: 'Ağac itkisi / köçürmə' });
}
async function recordLoss(p, { pick, typed }) {
  const m = await openLoss(p);
  const sel = m.getByLabel('Səbəb', { exact: true });
  await m.getByLabel(/İtən ağac sayı/).fill('1');
  await m.getByPlaceholder('məs. 7 və ya 60-68').fill('62'); // a row, so the row card lists it
  await wait(p, 400);
  const options = await sel.evaluate((s) => [...s.options].map((o) => o.text));
  if (pick) await sel.selectOption({ label: pick });
  else { await sel.selectOption({ label: '+ Başqa səbəb…' }); await wait(p, 300); await m.getByPlaceholder(/Səbəbi yazın/).fill(typed); }
  await wait(p, 200);
  await m.getByRole('button', { name: 'İtkini qeyd et' }).click();
  const toast = await toastAfter(p);
  for (let i = 0; i < 15 && (await m.count()); i += 1) await wait(p, 200);
  const out = { options, toast, open: await m.count() };
  await clearToasts(p);
  return out;
}

try {
  const p = await start(browser, '/registry/losses', width);
  for (const name of ['Dolu', 'Dolu test']) {
    await p.locator('main').getByRole('button', { name: 'Yeni səbəb', exact: true }).click(); await wait(p, 300);
    await dlg(p).locator('input').first().fill(name);
    await btnInModal(p, 'Əlavə et').click();
    show(`A add «${name}»`, await toastAfter(p)); await clearToasts(p);
  }
  show('L1 loss «Dolu test»', await recordLoss(p, { pick: 'Dolu test' }));
  show('L2 loss typed «dolu»', await recordLoss(p, { typed: 'dolu' }));
  show('L3 loss «Mexaniki zədə»', await recordLoss(p, { pick: 'Mexaniki zədə' }));
  await registryTab(p, width, 'losses');
  show('C0 catalogue after the losses', await lines(p, /./));
  for (const name of ['Dolu', 'Mexaniki zədə']) show(`C1 «${name}» off`, await toggleRow(p, width, name));
  await openEdit(p, width, 'Dolu test');
  await dlg(p).locator('input').first().fill('Dolu testi');
  await btnInModal(p, 'Yadda saxla').click();
  show('C2 rename toast', await toastAfter(p)); await clearToasts(p);
  show('C3 catalogue', await lines(p, RX));
  const m = await openLoss(p);
  show('R0 loss dialog reasons', await m.getByLabel('Səbəb', { exact: true }).evaluate((s) => [...s.options].map((o) => o.text)));
  await p.keyboard.press('Escape'); await wait(p, 500);
  const histTab = p.getByRole('tab', { name: 'Tarixçə' }).first();
  await ((await histTab.count()) ? histTab : p.getByRole('button', { name: 'Tarixçə' }).first()).click();
  await wait(p, 900);
  show('R1 plantings history', await lines(p, RX));
  await navTo(p, width, '/orchards');
  await p.locator('main a[href="/orchards/f1k1"]:visible').first().click();
  await wait(p, 1200);
  show('R2 parcel url', p.url());
  await p.locator('[data-timeline] > button[aria-expanded]').click(); await wait(p, 900);
  show('R2 parcel timeline', await lines(p, RX));
  // The row list: every row with a loss, its card «İTKİ TARİXÇƏSİ».
  const lossRows = p.locator('[data-testid="row-line"]').filter({ hasText: /itki/ });
  show('R3 rows with a loss', (await lossRows.allInnerTexts()).map((t) => t.replace(/\n+/g, ' | ')));
  const cards = [];
  for (let i = 0; i < Math.min(await lossRows.count(), 6); i += 1) {
    await lossRows.nth(i).click(); await wait(p, 600);
    cards.push(...(await p.locator('[data-testid="row-loss"]').allInnerTexts()));
  }
  show('R3 row card losses', [...new Set(cards)]);
  await navTo(p, width, '/finance');
  const zt = p.getByRole('tab', { name: /Ziyan/ }).first();
  await ((await zt.count()) ? zt : p.getByRole('button', { name: /^Ziyan/ }).first()).click();
  await wait(p, 1200);
  show('R4 finance Ziyan rows', await lines(p, RX));
  const row = p.locator('main').getByText(/^Dolu test$/).first();
  if (await row.count()) { await row.click({ force: true }); await wait(p, 900); show('R5 Ziyan detail', await lines(p, RX, 'dialog')); }
  else show('R5 Ziyan detail', 'no «Dolu test» row');
  show('alive', await p.evaluate(() => window.__alive === 1));
  show('toasts left', await toasts(p));
} finally {
  await browser.close();
}
