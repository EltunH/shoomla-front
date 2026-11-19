// Group RS pre-gate reader check, item RS2 (Günəmuzd kateqoriyaları; sahib@, Quba Bağı, one page): history readers
// first (journal crew texts, Kassa crew chips, attendance sheet); then the tab creates «QA Kat» (25 ₼), renames it
// «QA Kateq», tries the person name «Elşən Quliyev» (Q304 a: field error), switches «Göylərdən» off and deletes
// «Qonaqkənddən» (soft when used); then the plan drawer crew picker, the «Davamiyyət yaz» day-wage select and the
// readers again (old lines keep the stored names).
// Usage: node scripts/parity/s3-rs/rsx-workers.mjs [width=1280] > <outside the repo>
import {
  btnInModal, chromium, clearToasts, closeAll, dlg, financeTab, lines, navTo, openEdit, registryTab, show, start,
  textOf, toastAfter, toggleRow, wait,
} from './rsx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const CATS = /QA Kat|Göylərdən|Qonaqkənddən|Həmyəli|Alətli|Yığım/;
const browser = await chromium.launch();

async function fieldWorkTab(p, label) {
  if (!p.url().includes('/field-work')) await navTo(p, width, '/field-work');
  await p.locator('main').getByRole('button', { name: label, exact: true }).first().click(); await wait(p, 1000);
}
async function readers(p, tag) {
  await fieldWorkTab(p, 'Jurnal');
  show(`${tag} journal`, [...new Set(await lines(p, CATS))].slice(0, 8));
  await fieldWorkTab(p, 'Davamiyyət tabeli');
  show(`${tag} tabel`, (await lines(p, CATS)).map((t) => t.slice(0, 160)).slice(0, 8));
  await financeTab(p, width, 'Kassa');
  show(`${tag} Kassa`, (await lines(p, CATS)).slice(0, 8));
}

try {
  const p = await start(browser, '/registry/workers', width);
  await readers(p, 'H0');
  await registryTab(p, width, 'workers');
  const add = async (name, rate) => {
    await p.locator('main').getByRole('button', { name: 'Yeni kateqoriya' }).click(); await wait(p, 500);
    await dlg(p).getByLabel('Kateqoriya adı').fill(name);
    await dlg(p).getByLabel('Günəmuzd qiyməti — kişi').fill(rate);
    await clearToasts(p);
    await dlg(p).locator('button[type=submit]').click(); await wait(p, 700);
    const out = { toast: await toastAfter(p), errors: (await p.getByRole('dialog').count()) ? await dlg(p).evaluate((d) => [...d.querySelectorAll('[id$="-error"]')].map((e) => e.textContent)) : [] };
    await closeAll(p);
    return out;
  };
  show('W1 create «QA Kat»', await add('QA Kat', '25'));
  await openEdit(p, width, 'QA Kat');
  await dlg(p).getByLabel('Kateqoriya adı').fill('QA Kateq');
  await clearToasts(p);
  await dlg(p).locator('button[type=submit]').click();
  show('W2 rename', await toastAfter(p)); await clearToasts(p); await closeAll(p);
  show('W3 person name clash', await add('elşən quliyev', '25'));
  show('W4 Göylərdən off', await toggleRow(p, width, 'Göylərdən'));
  await openEdit(p, width, 'Qonaqkənddən');
  await btnInModal(p, 'Sil').click(); await wait(p, 900);
  show('W5 delete dialog', (await textOf(dlg(p))).slice(0, 6));
  const del = btnInModal(p, 'Sil');
  const overlays = () => p.locator('div.fixed.inset-0[data-state="open"]').evaluateAll((a) => a.map((e) => e.innerText.slice(0, 40).replace(/\n+/g, ' | ')));
  show('W5 «Sil» enabled', (await del.count()) ? await del.isEnabled() : null);
  if ((await del.count()) && (await del.isEnabled())) { await del.click(); show('W5 delete', await toastAfter(p)); await clearToasts(p); }
  show('W5 overlays', await overlays());
  await p.keyboard.press('Escape'); await wait(p, 500);
  show('W5 after Escape', await overlays());
  const cancel = p.getByRole('button', { name: 'Ləğv et' }).last();
  if (await cancel.count()) { await cancel.click(); await wait(p, 500); }
  show('W5 after «Ləğv et»', await overlays());
  await closeAll(p);
  show('W5 still open', (await p.locator('div.fixed.inset-0[data-state="open"]').allInnerTexts()).map((t) => t.slice(0, 200)));
  show('W6 list', await lines(p, CATS));
  await fieldWorkTab(p, 'Jurnal');
  await p.getByRole('button', { name: 'Yeni iş qeydi' }).first().click(); await wait(p, 900);
  const who = dlg(p).locator('input[role=combobox][id*="-who-"]').first();
  await who.click(); await wait(p, 400);
  show('P plan crew picker', (await p.locator('[role="option"]:visible').allInnerTexts()).map((t) => t.trim()));
  await closeAll(p);
  await fieldWorkTab(p, 'Davamiyyət tabeli');
  await p.getByRole('button', { name: 'Davamiyyət yaz' }).first().click(); await wait(p, 900);
  show('P attendance day-wage selects', await dlg(p).locator('select').evaluateAll((ss) => ss.map((s) => [...s.options].map((o) => o.text).join(' / '))));
  await closeAll(p);
  await readers(p, 'H1');
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
