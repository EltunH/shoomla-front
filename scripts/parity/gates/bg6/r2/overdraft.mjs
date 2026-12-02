// BG6 round 2, G-28 (BR-87): a void refused 409 OVERDRAFT, injected through the page's own MSW worker, with no
// `details`, with `details.balance`, with `details {balance, farmId: f2}` and with a non-number balance. Readers of
// `spentKassa`: the record void (sale GS row and expense MS row, VoidExpenseDialog), the kassa operation void (KS row)
// and the payment void (VoidMovementDialog). Per case: the red callout text and box, the confirm button, toasts, dialog
// kept. sahib@, Quba.
// Usage: node scripts/parity/gates/bg6/r2/overdraft.mjs <width> > <scratch>/overdraft-<w>.txt
import { launch } from '../lock.mjs';
import { btnState, clean, err, go, inject, open, pickFarm, reset, setPage, show, step, toasts, wait } from '../E/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  const { page } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width });
  setPage(page);
  await pickFarm(page, 'Quba Bağı');
  await wait(page, 1200);
  const dialog = () => page.getByRole('dialog').last();
  const callout = () =>
    dialog().evaluate((d) => {
      const c = [...d.querySelectorAll('.rounded-callout')].find((x) => x.offsetParent && /xərclənib/.test(x.innerText));
      if (!c) return null;
      const r = c.getBoundingClientRect();
      const s = getComputedStyle(c);
      return `${c.innerText.replace(/\s+/g, ' ').trim()} | ${Math.round(r.width)}x${Math.round(r.height)} ${s.backgroundColor} ${s.color}`;
    });
  const run = async (tag, tab, buttonName, route, details) => {
    await go(page, `/finance?tab=${tab}`);
    await wait(page, 900);
    await inject(page, 'post', route, err(409, 'OVERDRAFT', details === undefined ? {} : { details }));
    const x = page.getByRole('button', { name: buttonName }).first();
    show(`${tag} target`, await x.getAttribute('aria-label'));
    await x.click();
    await wait(page, 700);
    await dialog().getByRole('textbox').first().fill('səhv yazılıb');
    await dialog().getByRole('button', { name: 'Ləğv et' }).click();
    await wait(page, 1200);
    show(`${tag}: callout / button / toasts / dialogs`, [clean(await callout()), await btnState(dialog().getByRole('button', { name: 'Ləğv et' })), await toasts(page), await page.getByRole('dialog').count()]);
    await reset(page);
    await page.keyboard.press('Escape');
    await wait(page, 500);
  };
  const cases = [
    ['no details', undefined],
    ['balance 10000', { balance: 10000 }],
    ['balance 2500 farm f2', { balance: 2500, farmId: 'f2' }],
    ['balance "25"', { balance: '25' }],
  ];
  await step('sale void', async () => {
    for (const [t, d] of cases) await run(`GS ${t}`, 'income', /^GS-\d+ — ləğv et$/, '/v1/finance/events/:id/cancel', d);
  });
  await step('expense void', async () => {
    await run('MS no details', 'opex', 'MS-001 — ləğv et', '/v1/finance/events/:id/cancel', undefined);
  });
  await step('kassa operation void', async () => {
    for (const [t, d] of cases) await run(`KS ${t}`, 'cash', /^KS-\d+ əməliyyatını ləğv et$/, '/v1/cash-operations/:id/cancel', d);
  });
  await step('payment void', async () => {
    await run('payment no details', 'cash', /ödənişini ləğv et$/, '/v1/payments/:id/cancel', undefined);
    await run('payment balance 3000', 'cash', /ödənişini ləğv et$/, '/v1/payments/:id/cancel', { balance: 3000 });
  });
  show('overflow', await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
} finally {
  await browser.close();
}
