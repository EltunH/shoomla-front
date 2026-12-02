// Gate BG6 round 1, checker E: owner Q572 a (forms stop at 200 letters with a field error) on the record void dialog
// (`POST /v1/finance/events/{id}/cancel`, reason maxLength 200) and the supplier payment note (`POST /v1/payments`,
// note maxLength 200): what the app sends with 201 letters and what it shows. sahib@, Quba.
// Usage: node scripts/parity/gates/bg6/E/E-q572.mjs [width] > <scratch>/E-q572-<width>.txt
import { launch } from '../lock.mjs';
import { btnState, calls, clean, flush, go, open, pickFarm, setPage, show, step, toasts, visibleErrors, wait, watch } from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  console.log(`== width ${width} ==`);
  const { page, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=opex', width });
  setPage(page);
  const list = watch(page);
  await pickFarm(page, 'Quba Bağı');
  await wait(page, 1500);
  await step('record void reason 201', async () => {
    const x = page.getByRole('button', { name: /— ləğv et$/ }).first();
    show('×', await x.getAttribute('aria-label'));
    await x.click();
    await wait(page, 800);
    const d = page.getByRole('dialog').first();
    await d.getByRole('textbox').first().fill('r'.repeat(201));
    await wait(page, 400);
    const confirm = d.getByRole('button', { name: 'Ləğv et' });
    show('confirm / errors', [await btnState(confirm), await visibleErrors(d)]);
    list.length = 0;
    await confirm.click({ timeout: 2000 }).catch(() => {});
    await wait(page, 1500);
    show('requests', list.filter((c) => /cancel|void/.test(c)).map((c) => c.slice(0, 120)));
    show('toasts / dialog', [await toasts(page), (await page.getByRole('dialog').count()) ? clean(await d.innerText()).slice(0, 200) : 'closed']);
    flush('void', log);
    if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape');
    await wait(page, 500);
  });
  await step('payment note 201', async () => {
    await go(page, '/finance?tab=cash');
    await page.getByRole('button', { name: /^Verəcək — kənar/ }).first().click();
    await wait(page, 1200);
    await page.getByRole('button', { name: 'Ödə — Box Pak MMC', exact: true }).first().click();
    const d = page.getByRole('dialog', { name: 'Ödə — Box Pak MMC' });
    await d.waitFor();
    await wait(page, 1000);
    await d.getByRole('textbox', { name: /^Məbləğ/ }).fill('1');
    await d.getByRole('combobox', { name: /^Ödənişi tapşıran/ }).click();
    await wait(page, 400);
    await page.getByRole('option', { name: 'Elşən Quliyev', exact: true }).first().click();
    await d.getByRole('textbox', { name: /^Qeyd/ }).fill('n'.repeat(201));
    await wait(page, 500);
    const save = d.getByRole('button', { name: 'Ödənişi qeyd et' });
    show('save / errors', [await btnState(save), await visibleErrors(d)]);
    list.length = 0;
    await save.click({ timeout: 2000 }).catch(() => {});
    await wait(page, 1600);
    show('requests', list.filter((c) => /^POST \/v1\/payments /.test(c)).map((c) => c.slice(0, 140)));
    show('toasts / dialog', [await toasts(page), await d.count(), await visibleErrors(d).catch(() => [])]);
    flush('payment', log);
  });
} finally {
  await browser.close();
}
