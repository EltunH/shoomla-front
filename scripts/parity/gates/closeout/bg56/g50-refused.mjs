// Closeout BG6 G-50: a backend 422 on the void reason, the supplier payment note and the sale note for a 10-letter text
// («qeyd mətni») shows the plain refusal «Mətn qəbul olunmadı — yoxlayıb dəyişin», not «Ən çox 200 simvol yazın»;
// retyping clears it. The 422 is injected through the page's own MSW worker (`bg6/E/h.mjs inject`), as the round 2
// limits.mjs did (same flows, its error matcher widened to the new text). sahib@, Quba.
// Usage: node scripts/parity/gates/closeout/bg56/g50-refused.mjs <width> > scripts/parity/gates/closeout/bg56/out/g50-refused-<w>.txt
import { launch } from '../../bg6/lock.mjs';
import { btnState, err, go, inject, open, pickFarm, reset, setPage, show, step, toasts, wait, watch } from '../../bg6/E/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const refuse = (field) => err(422, 'VALIDATION', { details: { field } });
const browser = await launch();
try {
  const { page } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=opex', width });
  setPage(page);
  const list = watch(page);
  await pickFarm(page, 'Quba Bağı');
  await wait(page, 1200);
  const dialog = () => page.getByRole('dialog').last();
  const errorBox = (host) =>
    host.evaluate((d) => {
      const e = [...d.querySelectorAll('[role=alert], .text-danger, .text-danger-strong, [id$="-error"], p')].find(
        (x) => x.offsetParent && x.childElementCount === 0 && /simvol|hərf|məcburi|qısa|qəbul olunmadı/i.test(x.innerText),
      );
      if (!e) return null;
      const s = getComputedStyle(e);
      return `${e.innerText.trim()} | ${s.fontSize} ${s.color} | role=${e.getAttribute('role')}`;
    });
  const refused = async (tag, field, button, writeRe) => {
    await field().fill('qeyd mətni');
    await wait(page, 600);
    list.length = 0;
    await button().click();
    await wait(page, 1500);
    show(`${tag} 422: error / dialogs / toasts / button`, [await errorBox(dialog()), await page.getByRole('dialog').count(), await toasts(page), await btnState(button())]);
    show(`${tag} 422 writes`, list.filter((c) => writeRe.test(c)).map((c) => c.slice(0, 90)));
    await field().fill('qeyd mətni 2');
    await wait(page, 500);
    show(`${tag} after retyping: error / button`, [await errorBox(dialog()), await btnState(button())]);
    await reset(page);
  };
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  await step('void reason (MS-001)', async () => {
    await page.getByRole('button', { name: 'MS-001 — ləğv et' }).first().click();
    await wait(page, 800);
    const f = () => dialog().getByRole('textbox').first();
    const b = () => dialog().getByRole('button', { name: 'Ləğv et' });
    await inject(page, 'post', '/v1/finance/events/:id/cancel', refuse('reason'));
    await refused('void', f, b, /cancel/);
    await f().fill('x'.repeat(201));
    await wait(page, 500);
    show('void 201 (length text stays): error / button', [await errorBox(dialog()), await btnState(b())]);
    show('void overflow', await overflow());
    await page.keyboard.press('Escape');
    await wait(page, 400);
  });

  await step('supplier payment note (AgroKimya)', async () => {
    await go(page, '/finance?tab=cash');
    await page.getByRole('button', { name: /^Verəcək — kənar/ }).first().click();
    await wait(page, 1200);
    await page.getByRole('button', { name: 'Ödə — AgroKimya MMC', exact: true }).first().click();
    await dialog().waitFor();
    await wait(page, 1000);
    await dialog().getByRole('button', { name: 'Seç' }).first().click();
    await dialog().getByRole('combobox', { name: /^Ödənişi tapşıran/ }).click();
    await wait(page, 400);
    await page.getByRole('option', { name: 'Elşən Quliyev', exact: true }).first().click();
    await wait(page, 800);
    const f = () => dialog().getByRole('textbox', { name: /^Qeyd/ });
    const b = () => dialog().getByRole('button', { name: 'Ödənişi qeyd et' });
    await inject(page, 'post', '/v1/payments', refuse('note'));
    await refused('supplier', f, b, /^POST \/v1\/payments /);
    show('supplier overflow', await overflow());
    await page.keyboard.press('Escape');
    await wait(page, 500);
  });

  const pick = async (label, query, option) => {
    const box = dialog().getByRole('combobox', { name: label }).first();
    await box.click();
    await box.fill(query);
    await wait(page, 400);
    await page.getByRole('option', { name: option }).first().click();
    await wait(page, 300);
  };
  await step('sale note (Fuji 10 kq × 2 ₼)', async () => {
    await go(page, '/finance?tab=income');
    await page.getByRole('button', { name: 'Yeni gəlir' }).click();
    await wait(page, 1500);
    await pick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
    await dialog().getByRole('textbox', { name: /^Miqdar/ }).fill('10');
    await dialog().getByRole('textbox', { name: /^Qiymət/ }).fill('2');
    await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    await wait(page, 1200);
    const f = () => dialog().getByRole('textbox', { name: /^Qeyd/ }).last();
    const b = () => dialog().getByRole('button', { name: 'Gəliri qeyd et' });
    await inject(page, 'post', '/v1/finance/sales', refuse('note'));
    await refused('sale', f, b, /^POST \/v1\/finance\/sales /);
    show('sale overflow', await overflow());
  });
} finally {
  await browser.close();
}
