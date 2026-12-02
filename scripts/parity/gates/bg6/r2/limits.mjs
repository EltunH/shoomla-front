// BG6 round 2, G-24 / G-25 / G-26 (owner Q572 a): 200-letter limits on the record void reason, the payment note
// (supplier «Ödə» and customer «Ödəniş al») and the income note (sale and «Xidmət / Digər gəlir»). Per control:
// 2 letters, 201, 200, 200 inside spaces (201+ raw, 200 trimmed), the error text / colour / role, the button; a 422 on
// the field injected through the page's own MSW worker (`E/h.mjs inject`): where its text lands, dialog kept, toasts;
// typing again clears it; then a real save with 200 letters through the mock (the mock's own limit) and its body.
// Purchase void (Sərmayə MA row ×) 201 letters as the reader of the same dialog. sahib@, Quba.
// Usage: node scripts/parity/gates/bg6/r2/limits.mjs <width> > <scratch>/limits-<w>.txt
import { launch } from '../lock.mjs';
import { btnState, clean, err, go, inject, open, pickFarm, reset, setPage, show, step, toasts, visibleErrors, wait, watch } from '../E/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const refuse = (field) => err(422, 'VALIDATION', { details: { field } });
const L200 = 'a'.repeat(200);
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
      // Not the required «*» marks: the message itself.
      const e = [...d.querySelectorAll('[role=alert], .text-danger, .text-danger-strong, [id$="-error"], p')].find(
        (x) => x.offsetParent && x.childElementCount === 0 && /simvol|hərf|məcburi|qısa/i.test(x.innerText),
      );
      if (!e) return null;
      const s = getComputedStyle(e);
      return `${e.innerText.trim()} | ${s.fontSize} ${s.color} | role=${e.getAttribute('role')}`;
    });
  const edge = async (tag, field, button) => {
    for (const [label, value] of [
      ['2 letters', 'ab'],
      ['201', 'x'.repeat(201)],
      ['200', 'x'.repeat(200)],
      ['200 in spaces', `   ${'x'.repeat(200)}   `],
    ]) {
      await field().fill(value);
      await wait(page, 500);
      show(`${tag} ${label}: error / button`, [await errorBox(dialog()), await btnState(button())]);
    }
  };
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
  const real = async (tag, field, button, writeRe) => {
    await field().fill(L200);
    await wait(page, 800);
    list.length = 0;
    await button().click();
    await wait(page, 1800);
    show(`${tag} real 200: toasts / dialogs`, [await toasts(page), await page.getByRole('dialog').count()]);
    show(`${tag} real 200 writes`, list.filter((c) => writeRe.test(c)).map((c) => clean(c).replace(/a{200}/, '<200 a>').slice(0, 260)));
  };

  await step('G-24 record void reason (MS-001)', async () => {
    await page.getByRole('button', { name: 'MS-001 — ləğv et' }).first().click();
    await wait(page, 800);
    const f = () => dialog().getByRole('textbox').first();
    const b = () => dialog().getByRole('button', { name: 'Ləğv et' });
    await edge('void', f, b);
    await inject(page, 'post', '/v1/finance/events/:id/cancel', refuse('reason'));
    await refused('void', f, b, /cancel/);
    await real('void', f, b, /cancel/);
    await page.keyboard.press('Escape');
    await wait(page, 400);
  });

  await step('G-24 purchase void (Sərmayə MA row)', async () => {
    await go(page, '/finance?tab=capex');
    await wait(page, 900);
    const x = page.getByRole('button', { name: /^MA-\d+ — ləğv et$/ }).first();
    show('purchase × count', await page.getByRole('button', { name: /^MA-\d+ — ləğv et$/ }).count());
    await x.click();
    await wait(page, 800);
    const f = () => dialog().getByRole('textbox').first();
    const b = () => dialog().getByRole('button', { name: 'Ləğv et' });
    await f().fill('x'.repeat(201));
    await wait(page, 500);
    show('purchase 201: error / button', [await errorBox(dialog()), await btnState(b())]);
    await page.keyboard.press('Escape');
    await wait(page, 400);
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
    const f = () => dialog().getByRole('textbox', { name: /^Qeyd/ });
    const b = () => dialog().getByRole('button', { name: 'Ödənişi qeyd et' });
    await edge('supplier', f, b);
    await inject(page, 'post', '/v1/payments', refuse('note'));
    await refused('supplier', f, b, /^POST \/v1\/payments /);
    await page.keyboard.press('Escape');
    await wait(page, 500);
  });

  await step('G-25 customer payment note (Ödəniş al)', async () => {
    await go(page, '/finance?tab=cash');
    await page.getByRole('button', { name: /^Alacaq — kənar/ }).first().click();
    await wait(page, 1200);
    await page.getByRole('button', { name: /^Ödəniş al — / }).first().click();
    await dialog().waitFor();
    await wait(page, 1000);
    show('customer dialog', clean(await dialog().innerText()).slice(0, 80));
    await dialog().getByRole('textbox', { name: /^Məbləğ/ }).fill('1');
    const rec = dialog().getByRole('combobox', { name: /^Qəbul edən/ });
    if (await rec.count()) {
      await rec.click();
      await wait(page, 400);
      await page.getByRole('option', { name: 'Elşən Quliyev', exact: true }).first().click();
      await wait(page, 600);
    }
    const f = () => dialog().getByRole('textbox', { name: /^Qeyd/ });
    const b = () => dialog().getByRole('button', { name: 'Ödənişi qeyd et' });
    await edge('customer', f, b);
    await real('customer', f, b, /^POST \/v1\/payments /);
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
  await step('G-26 sale note (Fuji 10 kq × 2 ₼)', async () => {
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
    await edge('sale', f, b);
    await inject(page, 'post', '/v1/finance/sales', refuse('note'));
    await refused('sale', f, b, /^POST \/v1\/finance\/sales /);
    await real('sale', f, b, /^POST \/v1\/finance\/sales /);
  });

  await step('G-26 other income note', async () => {
    await go(page, '/finance?tab=income');
    await page.getByRole('button', { name: 'Yeni gəlir' }).click();
    await wait(page, 1500);
    await dialog().getByRole('button', { name: 'Xidmət / Digər gəlir' }).click();
    await wait(page, 500);
    await dialog().getByRole('combobox', { name: /^Kateqoriya/ }).selectOption({ index: 1 });
    await dialog().getByRole('textbox', { name: /^Məbləğ/ }).fill('80');
    await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    await wait(page, 800);
    const f = () => dialog().getByRole('textbox', { name: /^Qeyd/ }).last();
    const b = () => dialog().getByRole('button', { name: 'Gəliri qeyd et' });
    await edge('other', f, b);
    await real('other', f, b, /^POST \/v1\/finance\/other-income /);
  });
  show(
    'overflow at the end / widest',
    await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const over = [...document.querySelectorAll('body *')]
        .map((e) => [e, e.getBoundingClientRect()])
        .filter(([, r]) => r.right > vw + 1)
        .sort((a, b) => b[1].right - a[1].right)
        .slice(0, 3)
        .map(([e, r]) => `${e.tagName}.${String(e.className).slice(0, 50)} right ${Math.round(r.right)} «${e.innerText?.slice(0, 30) ?? ''}»`);
      return [location.pathname + location.search, document.documentElement.scrollWidth - vw, over];
    }),
  );
} finally {
  await browser.close();
}
