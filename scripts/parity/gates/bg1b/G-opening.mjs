// Gate BG1b checker G, inventory bw8c-parties-employees.md C2-11 .. C2-16: «İlkin borc qalığı» on the backend routes,
// with the edge set (empty, 0, double click, a second live one, a 2-letter reason) and every request checked against
// api/openapi.json. Usage: timeout 900 node scripts/parity/gates/bg1b/G-opening.mjs [width] > out/G-opening-<width>.txt
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';
import { dialogLines, overflow, show, step, toasts, wait, wire } from './G-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launchLocked();
const t0 = Date.now();
try {
  const page = await openApp(browser, '/finance?tab=cash', width, 900, 'sahib@shoomla.az');
  const log = wire(page);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  console.log(`== width ${width} ==`);
  await step(page, 'opening', async () => {
    await page.getByRole('button', { name: /^Alacaq — kənar/ }).first().click();
    await wait(page, 900);
    await page.getByRole('button', { name: '+ İlkin qalıq' }).click();
    await wait(page, 1300);
    const dialog = page.getByRole('dialog').last();
    const yaz = dialog.getByRole('button', { name: 'Yaz', exact: true });
    show('empty Yaz disabled', await yaz.isDisabled());
    await dialog.getByRole('combobox').selectOption({ label: 'Aaf Meyvə MMC' });
    await dialog.getByLabel('Məbləğ (₼)', { exact: false }).fill('0');
    await wait(page, 300);
    show('amount 0 Yaz disabled', await yaz.isDisabled());
    show('amount 0 lines', (await dialogLines(page)).filter((l) => /0|məbləğ|Məbləğ/.test(l)).slice(0, 6));
    await dialog.getByLabel('Məbləğ (₼)', { exact: false }).fill('500');
    log.req.splice(0);
    await yaz.dblclick();
    await wait(page, 1600);
    show('C2-13 toasts', await toasts(page));
    show('C2-13 POSTs', log.req.filter((r) => r.startsWith('POST')));
    show('C2-13 dialog', (await dialogLines(page)).slice(0, 40));
    log.req.splice(0);
    await dialog.getByRole('combobox').selectOption({ label: 'Aaf Meyvə MMC' });
    await dialog.getByLabel('Məbləğ (₼)', { exact: false }).fill('20');
    await wait(page, 300);
    show('second Yaz disabled', await yaz.isDisabled());
    await yaz.click({ timeout: 3000 }).catch(() => show('second Yaz click', 'blocked'));
    await wait(page, 1500);
    show('C2-14 dialog', (await dialogLines(page)).slice(0, 40));
    show('C2-14 reqs', log.req.splice(0).filter((r) => r.startsWith('POST')));
    await dialog.getByRole('button', { name: 'Ləğv', exact: true }).first().click();
    await wait(page, 500);
    await dialog.getByLabel('Səbəb', { exact: false }).fill('sə');
    const cancel = dialog.getByRole('button', { name: 'Ləğv et' });
    show('reason 2 letters disabled', await cancel.isDisabled());
    await dialog.getByLabel('Səbəb', { exact: false }).fill('səhv');
    await cancel.dblclick();
    await wait(page, 1500);
    show('C2-16 toasts', await toasts(page));
    show('C2-16 reqs', log.req.splice(0).filter((r) => r.includes('cancel')));
    show('C2-16 dialog', (await dialogLines(page)).slice(0, 40));
    show('overflow opening', await overflow(page));
  });
  show('VIOLATIONS', log.viol);
  show('problems', log.bad);
  show('seconds', Math.round((Date.now() - t0) / 1000));
} finally {
  await browser.close();
}
