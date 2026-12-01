// Gate BG1b checker A: RS1a S-28 / B-28 live: a person switched off in «İşçilər» leaves the person pickers, stays in
// the leave month's salary list (P:7913-7914, P:7634-7636). Sahib, Quba Bağı; client navigation only (MSW state kept).
// A «RELOAD» line voids the run. Usage: node scripts/parity/gates/bg1b/A-app-picker-off.mjs
import { start, show, wait, dlg, rowByName, registryTab, financeTab, toastAfter } from '../../s3-rc/rcx-lib.mjs';
import { launchLocked } from './lock.mjs';

const browser = await launchLocked();
try {
  const p = await start(browser, '/registry/customers', 1280);
  await registryTab(p, 1280, 'staff');
  await rowByName(p, 'Rauf Hüseynov').getByRole('switch').click(); await wait(p, 500);
  await dlg(p).getByRole('button', { name: 'Deaktiv et' }).click();
  show('O off toast', await toastAfter(p));
  await wait(p, 600);
  show('O row', await rowByName(p, 'Rauf Hüseynov').innerText());
  await financeTab(p, 1280, 'Məsrəf');
  await p.getByRole('button', { name: 'Yeni məsrəf' }).first().click(); await wait(p, 900);
  const box = p.getByRole('combobox', { name: /^Tapşırıq verən/ }).last();
  await box.click(); await wait(p, 400);
  show('O Məsrəf «Tapşırıq verən» options', await p.locator('[role=option]:visible').allInnerTexts());
  await p.keyboard.press('Escape'); await wait(p, 300);
  await p.keyboard.press('Escape'); await wait(p, 500);
  if (await p.locator('[role=dialog]:visible').count()) { await dlg(p).getByRole('button', { name: /^(Ləğv et|Bağla)$/ }).first().click().catch(() => {}); await wait(p, 500); }
  await p.getByRole('button', { name: /Maaş hesabla/ }).first().click(); await wait(p, 900);
  show('O salary dialog has Rauf', /Rauf Hüseynov/.test(await dlg(p).innerText()));
  show('O salary dialog «Tapşırıq verən» options', await (async () => { const b = dlg(p).getByRole('combobox').first(); await b.click(); await wait(p, 400); return p.locator('[role=option]:visible').allInnerTexts(); })());
} finally {
  await browser.close();
}
