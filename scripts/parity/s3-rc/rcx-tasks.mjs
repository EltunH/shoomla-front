// Group RC pre-gate reader check, item RC5 / A2 (R-25, Q249 a): readers of a work line after its task type is renamed
// and switched off. As sahib@ on Quba Bağı, one page: Sahə işləri plans «Kölgələmə toru» (user task, hand norm 400
// metr, Q236 a); Reyestr › Əməliyyatlar renames it «Kölgələmə toru X» and switches it off; then reads the journal line,
// the complete dialog (name, unit, the hand norm check with a fact under it), completes the line, reads the journal,
// the detail, the attendance tab, the Maliyyə «Məsrəf» auto line and its detail (work source), and the plan drawer
// task list. Usage: node scripts/parity/s3-rc/rcx-tasks.mjs [width=1280] > <outside the repo>
import { btnInModal, chromium, clearToasts, dlg, financeTab, navTo, openEdit, registryTab, show, start, toastAfter, toggleRow, wait } from './rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const RX = /Kölgələmə/;
const PLAN = 'RCX kölgə toru';

const textOf = async (loc) => (await loc.innerText()).split('\n').map((t) => t.trim()).filter(Boolean);
async function clearRange(p) { const c = p.getByRole('button', { name: 'Təmizlə', exact: true }); if (await c.count()) { await c.first().click(); await wait(p, 500); } }
async function pickEmptyCombos(p, d) {
  const combos = d.getByRole('combobox');
  for (let i = 0; i < (await combos.count()); i += 1) {
    const c = combos.nth(i);
    if (!(await c.isVisible())) continue;
    const name = (await c.getAttribute('aria-label')) ?? '';
    if (/material|partiya|Sərf/i.test(name)) continue;
    if ((await c.evaluate((e) => e.tagName)) === 'SELECT') continue;
    if (await c.inputValue().catch(() => '')) continue;
    await c.click().catch(() => {}); await wait(p, 250);
    const opt = p.locator('[role="option"]:visible').first();
    if (await opt.count()) await opt.click();
    await wait(p, 250);
  }
}
const lineRow = (p) => p.locator('main tr, main li').filter({ hasText: PLAN }).first();
const journal = async (p, tag) => {
  await navTo(p, width, '/field-work'); await clearRange(p);
  show(tag, (await lineRow(p).count()) ? (await lineRow(p).innerText()).replace(/\s+/g, ' ').slice(0, 220) : '(no line)');
};

try {
  const p = await start(browser, '/field-work', width);
  await clearRange(p);
  await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click(); await wait(p, 900);
  const drawer = dlg(p);
  const task = drawer.getByPlaceholder('iş növü axtar…').first();
  await task.fill('Kölgələmə'); await wait(p, 300);
  await p.getByRole('option', { name: /Kölgələmə toru/ }).first().click(); await wait(p, 300);
  await pickEmptyCombos(p, drawer);
  const hc = drawer.getByLabel('Nəfər sayı').first();
  if ((await hc.count()) && !(await hc.inputValue())) await hc.fill('2');
  await drawer.getByLabel('Səhər planı — nə görüləcək (təsvir)').fill(PLAN);
  await drawer.getByRole('button', { name: 'Yadda saxla' }).click();
  show('W0 plan saved', { toast: await toastAfter(p), open: await p.getByRole('dialog').count() });
  if (await p.getByRole('dialog').count()) show('W0 drawer text', (await textOf(dlg(p))).filter((t) => /seçin|yazın|məcburi|olmalı/i.test(t)));
  await clearToasts(p);
  await journal(p, 'W1 journal before');
  // Catalogue: rename, then off.
  await registryTab(p, width, 'tasks');
  await openEdit(p, width, 'Kölgələmə toru');
  await dlg(p).getByLabel(/^Ad/).first().fill('Kölgələmə toru X');
  await btnInModal(p, 'Yadda saxla').click();
  show('C1 rename toast', await toastAfter(p)); await clearToasts(p);
  show('C2 switch off', await toggleRow(p, width, 'Kölgələmə toru X'));
  await journal(p, 'R1 journal after rename + off');
  // The complete dialog of the line.
  await lineRow(p).getByRole('button', { name: 'Tamamla' }).click(); await wait(p, 900);
  const d = dlg(p);
  show('R2 complete dialog head', (await textOf(d)).slice(0, 6));
  show('R2 complete dialog task / norm lines', (await textOf(d)).filter((t) => RX.test(t) || /norma|metr/i.test(t)));
  // A fact under the hand norm (heads × 400 metr): 300 metr.
  await d.getByPlaceholder('məs. 250').first().fill('300'); await wait(p, 1500);
  show('R3 complete dialog after fact 300', (await textOf(d)).filter((t) => RX.test(t) || /norma|400|az etdi|norma altı/i.test(t)).slice(0, 12));
  await d.getByLabel('Materialsız tamamla').check(); await wait(p, 400);
  await pickEmptyCombos(p, d);
  for (const e of await d.locator('input[type="text"]:visible, input:not([type]):visible, textarea:visible').all()) {
    const label = `${(await e.getAttribute('placeholder')) ?? ''} ${(await e.getAttribute('aria-label')) ?? ''}`;
    if (/[Ss]əbəb|izah/.test(label) && !(await e.inputValue())) await e.fill('külək idi');
  }
  await wait(p, 600);
  show('R3b complete dialog before submit', (await textOf(d)).filter((t) => /norma|400|səbəb|Səbəb/i.test(t)).slice(0, 12));
  await d.getByRole('button', { name: 'İşi tamamla' }).click();
  show('R4 complete', { toast: await toastAfter(p), open: await p.getByRole('dialog').count() });
  if (await p.getByRole('dialog').count()) {
    show('R4 dialog left', (await textOf(dlg(p))).filter((t) => /seçin|yazın|məcburi|olmalı|səbəb/i.test(t)));
    show('R4 invalid fields', await dlg(p).locator('[aria-invalid="true"]').evaluateAll((es) => es.map((e) => `${e.tagName}|${e.getAttribute('aria-label') ?? e.id}|${e.placeholder ?? ''}`)));
    await p.keyboard.press('Escape'); await wait(p, 400);
  }
  await clearToasts(p);
  await journal(p, 'R5 journal after completion');
  if (await lineRow(p).count()) {
    await lineRow(p).locator('td').first().click().catch(() => lineRow(p).click()); await wait(p, 800);
    if (await p.getByRole('dialog').count()) { show('R6 detail', (await textOf(dlg(p))).filter((t) => RX.test(t) || /Sİ-/.test(t)).slice(0, 4)); await p.keyboard.press('Escape'); await wait(p, 400); }
  }
  const att = p.getByRole('tab', { name: 'Davamiyyət tabeli' }).first();
  await ((await att.count()) ? att : p.getByRole('button', { name: 'Davamiyyət tabeli' }).first()).click(); await wait(p, 1000);
  show('R7 attendance lines', (await textOf(p.locator('main'))).filter((t) => RX.test(t)));
  await financeTab(p, width, 'Məsrəf');
  const exp = p.locator('main').getByText(RX).first();
  show('R8 finance Məsrəf lines', (await textOf(p.locator('main'))).filter((t) => RX.test(t)).slice(0, 4));
  if (await exp.count()) { await exp.click({ force: true }); await wait(p, 900); if (await p.getByRole('dialog').count()) show('R9 expense detail work source', (await textOf(dlg(p))).filter((t) => RX.test(t) || /Sİ-/.test(t)).slice(0, 6)); }
  await p.keyboard.press('Escape'); await wait(p, 300);
  await navTo(p, width, '/field-work');
  await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click(); await wait(p, 900);
  await dlg(p).getByPlaceholder('iş növü axtar…').first().fill('Kölgə'); await wait(p, 400);
  show('R10 plan drawer task options for «Kölgə»', await p.locator('[role="option"]:visible').allInnerTexts());
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
