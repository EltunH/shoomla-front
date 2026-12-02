// BG6 fix round 1, G-24 / G-25 / G-26 (owner Q572 a): the record void reason, the supplier payment note and the sale
// note stop at 200 letters with «Ən çox 200 simvol yazın»; a backend 422 on that field (injected through the page's own
// MSW worker, `E/h.mjs inject`) lands on the field. Per control: 201 letters (error, its box and colour, the button),
// 200 letters (no error, the button), the 422 (error, dialog kept, toasts), writes sent. sahib@, Quba.
// Usage: node scripts/parity/gates/bg6/fix-r1/g24-limits.mjs <width> > <scratch>/g24-<w>.txt
import { launch } from '../lock.mjs';
import { btnState, err, go, inject, open, pickFarm, reset, setPage, show, step, toasts, visibleErrors, wait, watch } from '../E/h.mjs';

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
      const e = [...d.querySelectorAll('[role=alert], .text-danger')].find((x) => x.offsetParent && /200/.test(x.innerText));
      if (!e) return null;
      const s = getComputedStyle(e);
      return `${e.innerText.trim()} | ${s.fontSize} ${s.color}`;
    });
  const edge = async (tag, field, button, writeRe) => {
    await field().fill('x'.repeat(201));
    await wait(page, 500);
    show(`${tag} 201: error / button`, [await errorBox(dialog()), await btnState(button())]);
    await field().fill('x'.repeat(200));
    await wait(page, 700);
    show(`${tag} 200: errors / button`, [await visibleErrors(dialog()), await btnState(button())]);
    await field().fill('qeyd mətni');
    await wait(page, 700);
    list.length = 0;
    await button().click();
    await wait(page, 1500);
    show(`${tag} 422: error / dialog / toasts`, [await errorBox(dialog()), await page.getByRole('dialog').count(), await toasts(page)]);
    show(`${tag} writes`, list.filter((c) => writeRe.test(c)).map((c) => c.slice(0, 90)));
    await reset(page);
    await page.keyboard.press('Escape');
    await wait(page, 500);
  };

  await step('G-24 record void reason (MS-001)', async () => {
    await inject(page, 'post', '/v1/finance/events/:id/cancel', refuse('reason'));
    await page.getByRole('button', { name: 'MS-001 — ləğv et' }).first().click();
    await wait(page, 800);
    await edge(
      'void',
      () => dialog().getByRole('textbox').first(),
      () => dialog().getByRole('button', { name: 'Ləğv et' }),
      /cancel/,
    );
  });

  await step('G-25 supplier payment note (AgroKimya)', async () => {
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
    await inject(page, 'post', '/v1/payments', refuse('note'));
    await edge(
      'payment',
      () => dialog().getByRole('textbox', { name: /^Qeyd/ }),
      () => dialog().getByRole('button', { name: 'Ödənişi qeyd et' }),
      /^POST \/v1\/payments /,
    );
  });

  await step('G-26 sale note (Fuji 10 kq × 2 ₼)', async () => {
    await go(page, '/finance?tab=income');
    await page.getByRole('button', { name: 'Yeni gəlir' }).click();
    await wait(page, 1500);
    const pick = async (label, query, option) => {
      const box = dialog().getByRole('combobox', { name: label }).first();
      await box.click();
      await box.fill(query);
      await wait(page, 400);
      await page.getByRole('option', { name: option }).first().click();
      await wait(page, 300);
    };
    await pick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
    await dialog().getByRole('textbox', { name: /^Miqdar/ }).fill('10');
    await dialog().getByRole('textbox', { name: /^Qiymət/ }).fill('2');
    await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    await wait(page, 1200);
    await inject(page, 'post', '/v1/finance/sales', refuse('note'));
    await edge(
      'sale',
      () => dialog().getByRole('textbox', { name: /^Qeyd/ }).last(),
      () => dialog().getByRole('button', { name: 'Gəliri qeyd et' }),
      /^POST \/v1\/finance\/sales /,
    );
  });
  show('overflow', await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
} finally {
  await browser.close();
}
