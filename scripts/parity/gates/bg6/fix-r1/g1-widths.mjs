// BG6 fix round 1, G-1 / G-35: modal card widths by the prototype rule (P:59: 880 from 960px up with five or more
// children). Record details MS-001 (paid: the date box only), MS-002 (a debt: date box + FIFO note), MS-021 (a wage
// row) and the «Maaş hesabla» modal, each at the given width: the dialog box and its blocks. sahib@, Quba.
// Usage: node scripts/parity/gates/bg6/fix-r1/g1-widths.mjs <width> > <scratch>/g1-<w>.txt
import { launch } from '../lock.mjs';
import { go, open, pickFarm, show, step, wait } from '../E/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  const { page } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=opex', width });
  await pickFarm(page, 'Quba Bağı');
  await wait(page, 1200);
  const box = () =>
    page.evaluate(() => {
      const d = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).at(-1);
      if (!d) return null;
      const r = d.getBoundingClientRect();
      const blocks = [...d.querySelectorAll('.rounded-callout, p')].filter((e) => e.offsetParent).length;
      return `${d.innerText.split('\n')[0]} | ${Math.round(r.width)}x${Math.round(r.height)} | blocks+notes ${blocks}`;
    });
  for (const docNo of ['MS-001', 'MS-002', 'MS-021']) {
    await step(docNo, async () => {
      await go(page, '/finance?tab=opex');
      await wait(page, 700);
      await page.getByRole('textbox', { name: 'Məsrəf axtar' }).fill(docNo).catch(() => {});
      await wait(page, 700);
      await page.getByRole('button', { name: `${docNo} — ətraflı bax` }).first().click();
      await wait(page, 1200);
      show(docNo, await box());
      await page.keyboard.press('Escape');
      await wait(page, 400);
    });
  }
  await step('salary', async () => {
    await go(page, '/finance?tab=opex');
    await wait(page, 700);
    await page.getByRole('button', { name: 'Maaş hesabla' }).first().click();
    await wait(page, 1500);
    show('salary modal', await box());
  });
  show('overflow', await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
} finally {
  await browser.close();
}
