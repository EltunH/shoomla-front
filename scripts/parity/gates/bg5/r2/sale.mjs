// Gate BG5 round 2: G-31 (sale tara line with a failed sale preview) after the BG6 edits of IncomeDrawer (35dd3203
// lots without the preview, 99719de6 note limits). Three paths as the Sahib on Quba Bağı: the preview missing from the
// first open (404, AN-96: types from GET /v1/tara-types), a 500 after a good answer, and the good answer back.
// Usage: node scripts/parity/gates/bg5/r2/sale.mjs [width] > <file outside the repo>
import { flush, open, overflow, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { WRAP_INIT, err, setStubs } from '../fix-r1/wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const t0 = Date.now();
const PREVIEW = '/v1/finance/sales/preview$';
const browser = await launch();
let page;
const drawer = () => page.getByRole('dialog', { name: 'Yeni gəlir' });
const lines = () =>
  drawer().evaluate((d) => {
    const sw = d.querySelector('[role=switch]');
    return [...sw.parentElement.querySelectorAll('p')]
      .map((p) => p.textContent.replace(/[  ]/g, ' ').trim())
      .filter((x) => !x.startsWith('«Qayıdır»'));
  });
const typeSelect = async () => {
  const s = drawer().getByRole('combobox', { name: 'Tara növü' }).first();
  if (!(await s.count())) return null;
  return { value: await s.inputValue(), options: await s.locator('option').allInnerTexts() };
};
const startDrawer = async () => {
  await page.getByRole('button', { name: 'Yeni gəlir' }).first().click();
  await drawer().waitFor();
  await wait(page, 900);
  await drawer().getByRole('switch').click();
  await wait(page, 900);
  await drawer().getByRole('button', { name: 'Qayıtmır' }).first().click();
  await wait(page, 300);
};
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};

try {
  console.log(`== width ${width} ==`);
  await step('G-31 404 from the start', async () => {
    const s = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width, init: WRAP_INIT });
    page = s.page;
    await setStubs(page, [{ method: 'POST', re: PREVIEW, ...err(404, { code: 'NOT_FOUND' }) }]);
    const r0 = s.log.reqs.length;
    await startDrawer();
    show('404 line before a count', await lines());
    show('404 type select', await typeSelect());
    await drawer().getByRole('spinbutton', { name: 'Say' }).first().fill('3');
    await wait(page, 3000);
    show('404 count 3 lines', await lines());
    show('404 type select after count', await typeSelect());
    show('404 tara-types reads', s.log.reqs.slice(r0).filter((r) => r.includes('/v1/tara-types')));
    show('404 previews sent', s.log.reqs.slice(r0).filter((r) => r.includes('sales/preview')).length);
    await drawer().getByRole('button', { name: 'Qayıdır' }).first().click().catch(() => {});
    await wait(page, 600);
    show('404 «Qayıdır» lines', await lines());
    show('404 overflow', await overflow(page));
    flush('404', s.log);
    await s.context.close();
  });

  await step('G-31 500 after a good answer', async () => {
    const s = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width, init: WRAP_INIT });
    page = s.page;
    await startDrawer();
    await drawer().getByRole('spinbutton', { name: 'Say' }).first().fill('2');
    await wait(page, 2500);
    show('good count 2 lines', await lines());
    show('good type select', await typeSelect());
    await setStubs(page, [{ method: 'POST', re: PREVIEW, ...err(500, { code: 'INTERNAL' }) }]);
    await drawer().getByRole('spinbutton', { name: 'Say' }).first().fill('3');
    await wait(page, 1500);
    show('500 count 3 at 1.5 s', await lines());
    await wait(page, 5000);
    show('500 count 3 at 6.5 s', await lines());
    show('500 type select', await typeSelect());
    await setStubs(page, []);
    await drawer().getByRole('spinbutton', { name: 'Say' }).first().fill('4');
    await wait(page, 3000);
    show('back: count 4 lines', await lines());
    show('overflow', await overflow(page));
    flush('500', s.log);
    await s.context.close();
  });
} finally {
  await browser.close();
  console.log(`(run ${Math.round((Date.now() - t0) / 1000)} s)`);
}
