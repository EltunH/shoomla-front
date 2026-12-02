// Gate BG6 checker D: the purchase rows (MA-…) of Məsrəf and Sərmayə and their × for the Sahib, the Mühasib and the
// Menecer on Quba (purchase voids follow the Materiallar rights, ExpenseTable.tsx:179-186), and where the Menecer's ×
// leads (dialog text; the void is not confirmed). Usage: node …/D/purchase-x.mjs <width> > <scratch>/D-purchase-x-<w>.txt
import { launch } from '../lock.mjs';
import { closeAll, flush, go, open, show, step, text, wait } from './dlib.mjs';

const width = Number(process.argv[2] ?? 1280);
const t0 = Date.now();
const browser = await launch();
const rows = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main table tbody tr')]
      .filter((r) => r.getClientRects().length)
      .map((r) => {
        const cells = r.innerText.replace(/\s*\n+\s*/g, ' ¦ ').slice(0, 90);
        const x = [...r.querySelectorAll('button')].filter((b) => /border-danger-border/.test(b.className)).length;
        return `${cells} [x${x}]`;
      })
      .filter((t) => /MA-|MS-|SR-/.test(t)),
  );
try {
  for (const name of ['sahib', 'muhasib', 'menecer']) {
    await step(name, async () => {
      const { context, page: p, log } = await open(browser, { email: `${name}@shoomla.az`, path: '/finance', width });
      for (const tab of ['opex', 'capex']) {
        await go(p, `/finance?tab=${tab}`);
        show(`${name} ${tab} rows`, await rows(p));
      }
      if (name === 'menecer') {
        await go(p, '/finance?tab=capex');
        const x = p.locator('main button[aria-label$="— ləğv et"]').first();
        if (await x.count()) {
          show('menecer capex × label', await x.getAttribute('aria-label'));
          await x.click();
          await wait(p, 1000);
          show('menecer capex void dialog', await text(p, 'dialog', 600));
          await closeAll(p);
        }
        await go(p, '/materials');
        show('menecer materials main', await text(p, 'main', 300));
      }
      flush(name, log);
      await context.close();
    });
  }
} finally {
  await browser.close();
  show('script seconds', Math.round((Date.now() - t0) / 1000));
}
