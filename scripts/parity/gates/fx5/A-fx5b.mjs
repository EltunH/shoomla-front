// Gate FX5 round 1, checker A: own live run of FX5b (import caps, Günəmuzd rate cap, late price 3.0.9-2) on the app
// (http://localhost:5173, MSW mock). Size refusals are the page's own check or the mock's answer; answers the mock
// cannot give (422 csv, IM-format line 20002 after send, 500) are stubbed through the fetch wrapper. No repo file edited.
// Usage: timeout 280 node scripts/parity/gates/fx5/A-fx5b.mjs [width] [step regex] > <scratch>/A-fx5b-<width>.txt
import { dialog, go, open, overflow, show, toastAfter, tr, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP, clearLog, logOf, setStubs } from '../ff/wrap.mjs';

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
const page = async (path, email = 'sahib@shoomla.az') => {
  const { page: p, log } = await open(browser, { email, width, init: WRAP });
  await go(p, path);
  await wait(p, 700);
  return { p, log };
};
const lines = (count, line) => Array.from({ length: count }, (_, index) => line(index)).join('\n');

/** Pastes `text` into the open import modal and reads the dry run's failure line, posts, «Yaz» state. */
async function paste(p, route, text) {
  const d = dialog(p);
  await clearLog(p);
  await d.getByRole('textbox').evaluate((el, value) => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, text);
  await wait(p, 1800);
  const failure = await d.getByText(/^Yoxlama alınmadı:/).textContent({ timeout: 6000 }).catch(() => null);
  const posts = await logOf(p, `^POST /v1/imports/${route}`);
  return {
    failure,
    posts: posts.length,
    csvLen: posts[0] ? JSON.parse(posts[0].slice(posts[0].indexOf('{'))).csv?.length ?? null : null,
    bodyBytes: posts[0] ? new TextEncoder().encode(posts[0].slice(posts[0].indexOf('{'))).length : null,
    save: await d.getByRole('button', { name: /^Yaz — / }).textContent().catch(() => null),
    saveOn: await d.getByRole('button', { name: /^Yaz — / }).isEnabled().catch(() => null),
  };
}
async function importCase(tag, path, route, text, { email, stubs, openWith = 'İmport' } = {}) {
  const { p, log } = await page(path, email);
  if (stubs) await setStubs(p, stubs);
  await p.getByRole('button', { name: openWith }).click();
  await wait(p, 500);
  const r = await paste(p, route, text);
  show(`${tag}`, r);
  show(`${tag} answers>=400`, log.bad.filter((b) => !b.includes('auth/refresh')));
  show(`${tag} overflow`, await overflow(p));
  await p.keyboard.press('Escape');
  await wait(p, 400);
  show(`${tag} Escape dialogs`, await p.locator('[role="dialog"]').count());
  await setStubs(p, []);
  await p.context().close();
}
const stub = (re, status, error) => [{ method: 'POST', re, status, body: { error } }];

try {
  await step('I size cap per catalogue', async () => {
    await importCase('I varieties 102401', '/registry/varieties', 'varieties', `Sort adı;Məhsul\n${'x'.repeat(102_400)};Alma`);
    await importCase('I tasks 102401', '/registry/tasks', 'task-types', `Ad;Vahid\n${'x'.repeat(102_400)};cərgə`);
    await importCase('I materials 102401', '/registry/materials', 'materials', `Ad;Vahid\n${'x'.repeat(102_400)};kq`);
    await importCase('I stock rows 20001', '/materials', 'opening-stock', `Material;Miqdar\n${lines(20_001, (i) => `m${i};1`)}`);
  });
  await step('J party near the cap (B-1 side)', async () => {
    // One row whose rebuilt CSV is exactly 102 400 characters: header 'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd' (30) + \n + name + ';;;;;'.
    const name = 'y'.repeat(102_400 - 30 - 1 - 5);
    await importCase('J party csv=102400', '/registry/customers', 'parties', `Ad\n${name}`);
    await importCase('J party csv=102401', '/registry/customers', 'parties', `Ad\n${name}y`);
    // Many short rows: under 102 400 characters, over the 100 KB body once the line breaks are JSON-escaped.
    await importCase('J party 12000 rows', '/registry/customers', 'parties', `Ad\n${lines(12_000, (i) => `p${i}`)}`);
  });
  await step('K tasks 20000 rows (B-3)', async () => {
    await importCase('K tasks 20000 rows', '/registry/tasks', 'task-types', `Ad\n${lines(20_000, (i) => `t${i}`)}`);
    await importCase('K tasks 20001 rows', '/registry/tasks', 'task-types', `Ad\n${lines(20_001, (i) => `t${i}`)}`);
  });
  await step('S stubbed answers after send', async () => {
    const small = 'Ad;Vahid\nGate iş;cərgə';
    for (const [tag, path, route, text, re] of [
      ['S tasks', '/registry/tasks', 'task-types', small, '/v1/imports/task-types'],
      ['S party', '/registry/customers', 'parties', 'Ad\nGate müştəri', '/v1/imports/parties'],
      ['S stock', '/materials', 'opening-stock', 'Material;Miqdar\nKarbamid;1', '/v1/imports/opening-stock'],
    ]) {
      await importCase(`${tag} 422 csv`, path, route, text, { stubs: stub(re, 422, { code: 'VALIDATION', message: 'x', details: [{ field: 'csv', constraints: ['csv must be shorter than or equal to 102400 characters'] }] }) });
      await importCase(`${tag} IM-format 20002`, path, route, text, { stubs: stub(re, 422, { code: 'VALIDATION', rule: 'IM-format', message: 'x', details: { errors: [{ line: 20002, message: 'Too many rows' }] } }) });
      await importCase(`${tag} IM-format 1`, path, route, text, { stubs: stub(re, 422, { code: 'VALIDATION', rule: 'IM-format', message: 'x', details: { errors: [{ line: 1, message: 'Bad header' }] } }) });
      await importCase(`${tag} 500`, path, route, text, { stubs: stub(re, 500, { code: 'INTERNAL', message: 'x' }) });
    }
  });
  await step('W roles import buttons', async () => {
    for (const email of ['menecer@shoomla.az', 'muhasib@shoomla.az', 'baxis@shoomla.az', 'teskilat@shoomla.az']) {
      const { p } = await page('/registry/workers', email);
      const imp = await p.getByRole('button', { name: 'İmport' }).count();
      const add = await p.getByRole('button', { name: 'Yeni kateqoriya' }).count();
      await go(p, '/materials');
      const bulk = await p.getByRole('button', { name: tr('materials.stock.bulkPriceButton') }).count();
      show(`W ${email} workers import / new / bulk price / url`, [imp, add, bulk, p.url()]);
      await p.context().close();
    }
  });
  await step('G Günəmuzd edit and create at the cap', async () => {
    const { p, log } = await page('/registry/workers');
    const first = p.getByRole('button', { name: new RegExp(`^${tr('common.actions.edit')}: `) }).first();
    show('G edit row', await first.getAttribute('aria-label'));
    await first.click();
    await wait(p, 600);
    let d = dialog(p);
    const rate = d.getByLabel(/^Günəmuzd qiyməti — kişi/);
    const female = d.getByLabel(/^Günəmuzd qiyməti — qadın/);
    const err = (f) => f.evaluate((el) => document.getElementById(`${el.id}-error`)?.textContent ?? null);
    for (const [k, q] of [['1000000,01', ''], ['1000000', '1000000,01'], ['abc', ''], ['99999999999999999999', ''], ['1000000,004', '']]) {
      await rate.fill(k);
      await female.fill(q);
      await wait(p, 200);
      show(`G edit kişi=${k} qadın=${q}`, [await rate.inputValue(), await d.getByRole('button', { name: tr('common.actions.save') }).isEnabled(), await err(rate), await err(female)]);
    }
    await p.keyboard.press('Escape');
    await wait(p, 500);
    await clearLog(p);
    await p.getByRole('button', { name: 'Yeni kateqoriya' }).click();
    await wait(p, 500);
    d = dialog(p);
    await d.getByLabel(/^Kateqoriya adı/).fill('Gate milyon');
    await d.getByLabel(/^Günəmuzd qiyməti — kişi/).fill('1000000');
    await d.getByLabel(/^Günəmuzd qiyməti — qadın/).fill('1000000');
    await d.getByRole('button', { name: tr('common.actions.add') }).dblclick();
    show('G create 1 000 000 toast', await toastAfter(p));
    show('G create posts', (await logOf(p, '^POST /v1/worker-categories')).map((x) => x.slice(0, 160)));
    await wait(p, 600);
    show('G create listed', await p.getByText('Gate milyon').count());
    show('G overflow', await overflow(p));
    show('G /v1>=400', log.bad);
    await p.context().close();
  });
  await step('P late price', async () => {
    const { p, log } = await page('/materials');
    await p.getByRole('button', { name: tr('materials.stock.bulkPriceButton') }).click();
    await wait(p, 800);
    const d = dialog(p);
    await d.getByRole('listitem').first().waitFor();
    await clearLog(p);
    const field = d.getByLabel('Karbamid (MA-003) — qiymət, ₼');
    await field.fill('3000000000');
    await d.getByRole('button', { name: tr('materials.bulkPrice.save') }).dblclick();
    show('P 3.0.9-2 toast', await toastAfter(p));
    await wait(p, 500);
    show('P posts after dblclick', (await logOf(p, '^POST /v1/price-overrides')).length);
    show('P dialogs', await p.locator('[role="dialog"]').count());
    show('P price kept', await field.inputValue());
    show('P overflow', await overflow(p));
    await wait(p, 4500);
    // At the assumed edge: 2 000 000 000 ₼ × 50 kq = 100 000 000 000 ₼? the mock's line value is in qəpik.
    await clearLog(p);
    await setStubs(p, stub('/v1/price-overrides', 500, { code: 'INTERNAL', message: 'x' }));
    await field.fill('5');
    await d.getByRole('button', { name: tr('materials.bulkPrice.save') }).click();
    show('P 500 toast', await toastAfter(p));
    await setStubs(p, []);
    await wait(p, 4500);
    await clearLog(p);
    await field.fill('5');
    await d.getByRole('button', { name: tr('materials.bulkPrice.save') }).click();
    show('P 5 ₼ toast', await toastAfter(p));
    show('P 5 ₼ posts', (await logOf(p, '^POST /v1/price-overrides')).length);
    show('P /v1>=400', log.bad);
    await p.context().close();
  });
} finally {
  await browser.close();
}
