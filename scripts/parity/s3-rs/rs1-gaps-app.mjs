// RS1 test gaps, app side, MSW mock: the registry worker form row «+ Yeni işçi əlavə et… (tam forma)» in the person
// pickers of the Məsrəf drawer, the Kassa əməliyyatı drawer and the field work «Tamamla» dialog (Sahib, Quba Bağı):
// present, enabled, and the form it opens; then the Operator's «Tamamla»: no person picker, no add row. Pairs with
// src/test/registryStaffRs1Gaps.test.tsx. A «RELOAD» line voids the run.
// Usage: node scripts/parity/s3-rs/rs1-gaps-app.mjs [width=1280]   (app dev server on :5173)
import { chromium, start, show, wait, dlg, financeTab, navTo } from '../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const ADD = '+ Yeni işçi əlavə et… (tam forma)';
const browser = await chromium.launch();

/** Opens the picker `label` of the host dialog, reads the list and the add row, clicks the row, reads the form. */
async function probe(p, host, tag, label) {
  const box = host.getByRole('combobox', { name: label });
  if (!(await box.count())) { show(`${tag} picker`, 'ABSENT'); return; }
  await box.click(); await wait(p, 300);
  const wrap = box.locator('xpath=..');
  show(`${tag} options`, await wrap.getByRole('option').allInnerTexts());
  const add = wrap.getByRole('button', { name: ADD });
  if (!(await add.count())) { show(`${tag} add row`, 'ABSENT'); await p.keyboard.press('Escape'); return; }
  show(`${tag} add row`, await add.evaluate((b) => `present|${b.disabled ? 'disabled' : 'enabled'}|${b.innerText}`));
  await add.click(); await wait(p, 700);
  const form = dlg(p);
  show(`${tag} form`, (await form.innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 2));
  await form.getByRole('button', { name: 'Ləğv et' }).click(); await wait(p, 500);
  show(`${tag} after cancel, dialogs open`, await p.locator('[role="dialog"]').count());
}

async function run(name, fn) {
  try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 300)); }
}

try {
  await run('expense', async () => {
    const p = await start(browser, '/finance', width);
    await financeTab(p, width, 'Məsrəf');
    await p.locator('main').getByRole('button', { name: 'Yeni məsrəf', exact: true }).first().click(); await wait(p, 900);
    const host = dlg(p);
    show('X host', (await host.innerText()).split('\n')[0]);
    await probe(p, host, 'X Tapşırıq verən', /^Tapşırıq verən/);
    await probe(p, host, 'X Ödəyən', /^Ödəyən/);
    await p.context().close();
  });

  await run('cash', async () => {
    const p = await start(browser, '/finance', width);
    await financeTab(p, width, 'Kassa');
    await p.locator('main').getByRole('button', { name: 'Kassa əməliyyatı', exact: true }).first().click(); await wait(p, 900);
    const host = dlg(p);
    show('C host', (await host.innerText()).split('\n')[0]);
    await probe(p, host, 'C Tapşırıq verən', /^Tapşırıq verən/);
    await probe(p, host, 'C Ödəyən', /^Ödəyən/);
    await p.context().close();
  });

  for (const email of ['sahib@shoomla.az', 'operator@shoomla.az']) {
    await run(`complete ${email}`, async () => {
      const p = await start(browser, '/field-work', width, email);
      if (!p.url().includes('/field-work')) await navTo(p, width, '/field-work');
      await p.getByText('Sİ-011', { exact: true }).first().waitFor();
      const row = p.locator('main tr').filter({ hasText: 'Sİ-011' }).first();
      await row.getByRole('button', { name: 'Tamamla', exact: true }).click(); await wait(p, 900);
      const host = dlg(p);
      const tag = email.startsWith('operator') ? 'O' : 'T';
      show(`${tag} ${email} host`, (await host.innerText()).split('\n')[0]);
      show(`${tag} wage block`, await host.evaluate((d) => d.innerText.split('\n').map((t) => t.trim()).filter((t) => /Haqq|Tapşırıq verən|Ödəyən|veriləcək/.test(t))));
      show(`${tag} comboboxes`, await host.getByRole('combobox').evaluateAll((list) => list.map((e) => `${e.tagName}:${e.getAttribute('aria-label') ?? e.labels?.[0]?.innerText ?? e.id}`)));
      await probe(p, host, `${tag} Tapşırıq verən`, /^Tapşırıq verən/);
      await probe(p, host, `${tag} Ödəyən`, /^Ödəyən/);
      show(`${tag} add row anywhere in dialog`, await host.getByRole('button', { name: ADD }).count());
      await p.context().close();
    });
  }
} finally {
  await browser.close();
}
