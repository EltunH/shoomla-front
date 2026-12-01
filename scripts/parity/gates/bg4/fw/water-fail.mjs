// Gate BG4 round 1: forced failures of the field-work water fact (fx2-contract-main.md FX2-3, FX2-8, FX2-13, FX2-16)
// with the bw8g gate's window.fetch wrapper (MSW answers in the service worker; page.route does not see /v1).
// Usage: node scripts/parity/gates/bg4/fw/water-fail.mjs [width]
import { chromium, openStubbed, setRules, takeLog, err, show, wait, lines, overflow } from '../bw8g/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
async function rowOf(page, docNo) {
  const clear = page.getByRole('button', { name: 'Təmizlə' });
  if (await clear.count()) {
    await clear.first().click();
    await wait(page, 800);
  }
  const rows = page.locator('tr, li').filter({ hasText: docNo });
  for (let i = 0; i < (await rows.count()); i += 1) if (await rows.nth(i).isVisible()) return rows.nth(i);
  throw new Error(`no visible row ${docNo}`);
}
const toastTexts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], [role=status], [role=alert]')].map((t) => t.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));

// FX2-3: the lakes read fails once (500), then the retry succeeds.
await step('FX2-3', async () => {
  const page = await openStubbed(browser, '/field-work', width, 'sahib@shoomla.az', 900, [
    { method: 'GET', path: '^/v1/lakes\\?', status: 500, body: err('INTERNAL', 'boom'), times: 2 },
  ]);
  await (await rowOf(page, 'Sİ-016')).getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: 'İşi tamamla — axşam faktı' });
  await dialog.waitFor();
  await wait(page, 1500);
  await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('10');
  await dialog.getByLabel(/^Neçə saat/).fill('4');
  const retry = dialog.getByRole('button', { name: 'Yenidən cəhd et' });
  const save = dialog.getByRole('button', { name: 'İşi tamamla' });
  show('FX2-3 retry buttons', await retry.count());
  show('FX2-3 save disabled while failed', await save.isDisabled());
  show('FX2-3 water block texts', lines(await dialog.innerText()).filter((l) => /göl|Göl|alınmadı|xəta|Xəta/i.test(l)).slice(0, 6));
  await setRules(page, []);
  if (await retry.count()) await retry.first().click();
  await wait(page, 1200);
  show('FX2-3 after retry: lake value', await dialog.getByRole('combobox', { name: 'Göl' }).inputValue().catch(() => null));
  show('FX2-3 after retry: save disabled', await save.isDisabled());
  show('FX2-3 typed fact / hours kept', [await dialog.getByLabel('Axşam: faktiki kəmiyyət').inputValue(), await dialog.getByLabel(/^Neçə saat/).inputValue()]);
  await page.context().close();
});

// FX2-8: 422 3.6.5-water on waterLakeId and on waterHoursMilli; the dialog stays.
for (const field of ['waterLakeId', 'waterHoursMilli']) {
  await step(`FX2-8 ${field}`, async () => {
    const page = await openStubbed(browser, '/field-work', width);
    await (await rowOf(page, 'Sİ-016')).getByRole('button', { name: 'Tamamla' }).click();
    const dialog = page.getByRole('dialog', { name: 'İşi tamamla — axşam faktı' });
    await dialog.waitFor();
    await page.waitForFunction(() => {
      const el = document.querySelector('#work-complete-lake');
      return el instanceof HTMLSelectElement && !el.disabled;
    });
    await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('10');
    await dialog.getByLabel(/^Neçə saat/).fill('4');
    await dialog.getByRole('button', { name: 'Veriləcək — işçi borcu' }).click();
    await dialog.getByRole('combobox', { name: /Tapşırıq verən/ }).click();
    await page.getByRole('option', { name: 'Elşən Quliyev' }).click();
    await setRules(page, [
      { method: 'POST', path: '/complete$', status: 422, body: err('VALIDATION', 'water', '3.6.5-water', [{ field, message: 'no' }]), times: 1 },
    ]);
    await takeLog(page);
    await dialog.getByRole('button', { name: 'İşi tamamla' }).click();
    await wait(page, 1200);
    show(`FX2-8 ${field}: dialog open`, await dialog.count());
    const described = async (sel) =>
      page.evaluate((s) => {
        const el = document.querySelector(s);
        const ids = (el?.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
        return ids.map((id) => document.getElementById(id)?.textContent ?? null);
      }, sel);
    show(`FX2-8 ${field}: lake field messages`, await described('#work-complete-lake'));
    show(`FX2-8 ${field}: hours field messages`, await described('#work-complete-water-hours'));
    show(`FX2-8 ${field}: toasts`, await toastTexts(page));
    await page.context().close();
  });
}

// FX2-13: the detail correction refused (422 water-reason, 409, 423); FX2-16 the archived lake label.
for (const [tag, status, body] of [
  ['422 reason', 422, err('VALIDATION', 'reason', '3.6.5-water-reason', [{ field: 'reason', message: 'short' }])],
  ['409', 409, err('STALE_UPDATE', 'stale')],
  ['423', 423, err('LOCKED', 'locked')],
]) {
  await step(`FX2-13 ${tag}`, async () => {
    const page = await openStubbed(browser, '/field-work', width);
    await (await rowOf(page, 'Sİ-017')).getByRole('button', { name: 'Sİ-017 — ətraflı bax' }).click();
    const detail = page.getByRole('dialog', { name: /Sİ-017/ });
    await detail.waitFor();
    await detail.getByRole('button', { name: 'Su faktını düzəlt' }).click();
    show(`FX2-16 lake options (${tag})`, await detail.getByRole('combobox', { name: 'Göl' }).locator('option').allTextContents().catch(() => null));
    await detail.getByLabel('Neçə saat').fill('5');
    await detail.getByLabel('Düzəliş səbəbi').fill('Saat səhv yazılıb');
    await setRules(page, [{ method: 'PUT', path: '/water$', status, body, times: 1 }]);
    await detail.getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 1200);
    show(`FX2-13 ${tag}: detail open`, await detail.count());
    show(`FX2-13 ${tag}: block still open (save button)`, await detail.getByRole('button', { name: 'Yadda saxla' }).count());
    show(`FX2-13 ${tag}: texts`, lines(await detail.innerText().catch(() => '')).filter((l) => /simvol|səbəb|Xəta|xəta|dəyişib|kilid/i.test(l)).slice(0, 5));
    show(`FX2-13 ${tag}: toasts`, await toastTexts(page));
    show(`FX2-13 ${tag}: overflow`, await overflow(page));
    await page.context().close();
  });
}
await browser.close();
