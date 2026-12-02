// Group FX5 slice FX5b: the builder's own live run on the app (http://localhost:5173, MSW mock) of the behaviour table
// in docs/inventory/drafts/fx5b-import-amount-caps.md. The prototype has no import size cap and no amount cap
// (inventory «Prototype»), so there is no prototype side. Every refusal is the page's own check or the mock's own
// answer; nothing here edits a repo file or the page's mock state.
// Usage: node scripts/parity/fx5/fx5b-app.mjs [width] [step regex]
import { dialog, go, open, overflow, show, toastAfter, tr, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { WRAP, clearLog, logOf } from '../gates/ff/wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const browser = await launch();
const step = async (tag, fn) => {
  if (only && !only.test(tag)) return;
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const page = async (path) => {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
  await go(p, path);
  await wait(p, 700);
  return { p, log };
};
const lines = (count, line) => Array.from({ length: count }, (_, index) => line(index)).join('\n');
const WORKERS_HEAD = 'Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün';

/** Opens «İmport», pastes the text and reads the dry run's failure line and the import posts. */
async function importRun(path, route, text) {
  const { p, log } = await page(path);
  await p.getByRole('button', { name: 'İmport' }).click();
  await wait(p, 500);
  const d = dialog(p);
  await clearLog(p);
  // As a paste: the value set at once and one input event (Playwright's fill of 20 000 lines passes its 30 s timeout).
  await d.getByRole('textbox').evaluate((el, value) => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, text);
  await wait(p, 1500);
  const failure = await d
    .getByText(/^Yoxlama alınmadı:/)
    .textContent({ timeout: 8000 })
    .catch(() => null);
  return {
    p,
    log,
    failure,
    posts: (await logOf(p, `^POST /v1/imports/${route}`)).length,
    save: await d.getByRole('button', { name: /^Yaz — / }).isEnabled(),
  };
}
const report = async (tag, run) => {
  show(`${tag} failure`, run.failure);
  show(`${tag} posts`, run.posts);
  show(`${tag} save enabled`, run.save);
  show(`${tag} overflow`, await overflow(run.p));
  show(`${tag} console errors`, run.log.errors);
  await run.p.context().close();
};

try {
  await step('I1 catalogue size cap (B-2)', async () => {
    const run = await importRun('/registry/workers', 'worker-categories', `${WORKERS_HEAD}\n${'x'.repeat(102_400)};5`);
    await report('I1', run);
  });
  await step('I2 catalogue row cap (B-4)', async () => {
    const run = await importRun(
      '/registry/workers',
      'worker-categories',
      `${WORKERS_HEAD}\n${lines(20_001, (i) => `a${i};5`)}`,
    );
    await report('I2', run);
  });
  await step('I3 catalogue 20 000 rows + blank rows (B-3 B-5: size, not rows)', async () => {
    const run = await importRun(
      '/registry/workers',
      'worker-categories',
      `${WORKERS_HEAD}\n${lines(20_000, (i) => `a${i};5`)}\n${lines(5, () => ';;')}`,
    );
    await report('I3', run);
  });
  await step('I4 catalogue under the caps (B-1 side: sent)', async () => {
    const run = await importRun('/registry/workers', 'worker-categories', `${WORKERS_HEAD}\nFX5b usta;30`);
    await report('I4', run);
  });
  await step('I5 party row cap (FX5b-2)', async () => {
    const run = await importRun('/registry/customers', 'parties', `Ad\n${lines(20_001, (i) => `a${i}`)}`);
    await report('I5', run);
  });
  await step('I6 opening stock size cap (FX5b-1)', async () => {
    const run = await importRun('/materials', 'opening-stock', `Material;Miqdar\n${'x'.repeat(102_400)};1`);
    await report('I6', run);
  });
  await step('I7 journal body over 100 KB (FX5b-8, B-7)', async () => {
    const run = await importRun(
      '/field-work',
      'work-entries',
      `Tarix;İş növü;Qeyd\n${lines(1_500, (i) => `20.08.2026;Budama;${'qeyd '.repeat(20)}${i}`)}`,
    );
    await report('I7', run);
  });

  await step('G Günəmuzd rate caps (B-10 .. B-13)', async () => {
    const { p, log } = await page('/registry/workers');
    await p.getByRole('button', { name: 'Yeni kateqoriya' }).click();
    await wait(p, 500);
    const d = dialog(p);
    const rate = d.getByLabel(/^Günəmuzd qiyməti — kişi/);
    const female = d.getByLabel(/^Günəmuzd qiyməti — qadın/);
    const save = d.getByRole('button', { name: tr('common.actions.add') });
    const errorOf = (field) =>
      field.evaluate((el) => document.getElementById(`${el.id}-error`)?.textContent ?? null);
    await d.getByLabel(/^Kateqoriya adı/).fill('FX5b böyük usta');
    const at = async (tag, kişi, qadın) => {
      await rate.fill(kişi);
      await female.fill(qadın);
      await wait(p, 200);
      show(`G ${tag} save enabled`, await save.isEnabled());
      show(`G ${tag} kişi error`, await errorOf(rate));
      show(`G ${tag} qadın error`, await errorOf(female));
      show(`G ${tag} kişi aria-invalid`, await rate.getAttribute('aria-invalid'));
    };
    await at('B-10 1000000', '1000000', '');
    await at('B-11 1000000,01', '1000000,01', '');
    await at('B-12 qadın 1000001', '35', '1000001');
    await at('B-13 qadın 0', '35', '0');
    await at('B-13 qadın .', '35', '.');
    await at('B-13 kişi empty', '', '');
    await at('B-13 kişi 0', '0', '');
    await at('B-11 again', '1000000,01', '');
    const box = await rate.evaluate((el) => {
      const r = document.getElementById(`${el.id}-error`)?.getBoundingClientRect();
      const dlg = el.closest('[role="dialog"]').getBoundingClientRect();
      return r ? `error ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} in dialog x ${Math.round(dlg.x)}..${Math.round(dlg.right)}` : null;
    });
    show('G error box', box);
    show('G overflow', await overflow(p));
    show('G posts', (await logOf(p, '^POST /v1/worker-categories')).length);
    show('G console errors', log.errors);
    await p.context().close();
  });

  await step('P late price 3.0.9-2 (B-15)', async () => {
    const { p, log } = await page('/materials');
    await p.getByRole('button', { name: tr('materials.stock.bulkPriceButton') }).click();
    await wait(p, 800);
    const d = dialog(p);
    await d.getByRole('listitem').first().waitFor();
    await clearLog(p);
    // Karbamid MA-003 holds 50 kq in the seed: 3 000 000 000 ₼ × 50 passes 100 000 000 000 qəpik.
    await d.getByLabel('Karbamid (MA-003) — qiymət, ₼').fill('3000000000');
    await d.getByRole('button', { name: tr('materials.bulkPrice.save') }).click();
    show('P toast', await toastAfter(p));
    await wait(p, 500);
    show('P dialogs', await p.locator('[role="dialog"]').count());
    show('P posts', (await logOf(p, '^POST /v1/price-overrides')).length);
    show('P save enabled', await d.getByRole('button', { name: tr('materials.bulkPrice.save') }).isEnabled());
    show('P overflow', await overflow(p));
    show('P /v1>=400', log.bad);
    show('P console errors', log.errors);
    await p.context().close();
  });
} finally {
  await browser.close();
}
