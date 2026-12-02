// BG6 fix round 1, G-28: a void refused 409 OVERDRAFT with and without `details.balance` (injected through the page's
// MSW worker): the sale void (Gəlir row ×) and a kassa operation void (Kassa dəftəri KS row ×). Per case: the red
// callout text and box, the confirm button, toasts. sahib@, Quba.
// Usage: node scripts/parity/gates/bg6/fix-r1/g28-overdraft.mjs <width> > <scratch>/g28-<w>.txt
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
      return `${c.innerText.replace(/\s+/g, ' ').trim()} | ${Math.round(r.width)}x${Math.round(r.height)}`;
    });
  const run = async (tag, tab, buttonName, route, details) => {
    await go(page, `/finance?tab=${tab}`);
    await wait(page, 900);
    await inject(page, 'post', route, err(409, 'OVERDRAFT', details ? { details } : {}));
    await page.getByRole('button', { name: buttonName }).first().click();
    await wait(page, 700);
    await dialog().getByRole('textbox').first().fill('səhv yazılıb');
    await dialog().getByRole('button', { name: 'Ləğv et' }).click();
    await wait(page, 1200);
    show(`${tag}: callout / button / toasts`, [clean(await callout()), await btnState(dialog().getByRole('button', { name: 'Ləğv et' })), await toasts(page)]);
    await reset(page);
    await page.keyboard.press('Escape');
    await wait(page, 500);
  };
  await step('sale void', async () => {
    await run('sale, no details', 'income', /^GS-\d+ — ləğv et$/, '/v1/finance/events/:id/cancel', null);
    await run('sale, balance 10000', 'income', /^GS-\d+ — ləğv et$/, '/v1/finance/events/:id/cancel', { balance: 10000 });
  });
  await step('kassa operation void', async () => {
    await run('KS, no details', 'cash', /^KS-\d+ əməliyyatını ləğv et$/, '/v1/cash-operations/:id/cancel', null);
    await run('KS, balance 2500', 'cash', /^KS-\d+ əməliyyatını ləğv et$/, '/v1/cash-operations/:id/cancel', { balance: 2500 });
  });
  show('overflow', await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
} finally {
  await browser.close();
}
