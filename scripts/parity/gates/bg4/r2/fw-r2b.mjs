// Gate BG4 round 2, field work inputs: G-16 (row 0 refused in the plan rows and the «Tamamla» piece rows) and G-17
// (cancel and PHI reasons capped at 200) with the PARITY_GATE point 5 edge set. Writes that would change the mock are
// answered 500 by the fetch wrapper, except the last valid plan (the page's own mock db).
// Usage: SECTION=plan|piece|cancel|phi node scripts/parity/gates/bg4/r2/fw-r2b.mjs [width] > scripts/parity/gates/bg4/r2/out/fw-r2b-<section>-<width>.txt
import { chromium, clearFilters, clearToasts, err, go, lines, openStubbed, overflow, pickFarm, setRules, show, takeBad, takeLog, toasts, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const SECTION = process.env.SECTION ?? 'all';
const browser = await chromium.launch();
let page;
const on = (s) => SECTION === 'all' || SECTION === s;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page?.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const fresh = async (email = 'sahib@shoomla.az') => {
  if (page) await page.context().close();
  page = await openStubbed(browser, '/field-work', width, email);
  if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
  await pickFarm(page, 'Quba Bağı');
  await clearFilters(page);
};
const invalidIn = (box) =>
  box.evaluate((root) =>
    [...root.querySelectorAll('[aria-invalid=true]')].map((n) => {
      const ids = (n.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
      const text = ids.map((id) => document.getElementById(id)?.innerText).filter(Boolean).join(' | ');
      return `${n.getAttribute('aria-label') || n.getAttribute('name') || n.id}: ${text || '(no text)'}`;
    }),
  );
const posts = async (re) => (await takeLog(page)).filter((c) => c.method === 'POST' && re.test(c.path));
console.log(`== width ${width} ==`);

if (on('plan')) {
  await step('G-16 plan rows', async () => {
    await fresh();
    const drawer = () => page.getByRole('dialog', { name: 'Yeni əməliyyat' });
    await page.getByRole('button', { name: 'Yeni iş qeydi', exact: true }).click();
    await drawer().waitFor();
    await wait(page, 1500);
    const box = drawer().getByRole('combobox', { name: 'iş növü seçin', exact: true }).last();
    await box.click();
    await wait(page, 300);
    await box.locator('xpath=..').getByRole('option', { name: 'Budama', exact: true }).click();
    await wait(page, 400);
    await drawer().getByRole('button', { name: 'Sort: Bütün sortlar' }).click();
    await drawer().getByRole('button', { name: /^Golden/ }).click();
    await drawer().getByRole('button', { name: 'Bağla', exact: true }).last().click();
    const rows = drawer().getByRole('textbox', { name: /^cərgə/ });
    const save = drawer().getByRole('button', { name: 'Yadda saxla', exact: true });
    // A refused POST would leave the drawer: every save here is answered 500 so nothing is written.
    await setRules(page, [{ method: 'POST', path: '^/v1/work-entries$', status: 500, body: err('INTERNAL', 'gate') }]);
    for (const v of ['', '0', '0-5', '5-0', '00', '05', '1-0', '0 - 3', 'abc', '5', '1-10', '7 - 9']) {
      await clearToasts(page);
      await rows.fill(v);
      await takeLog(page);
      await save.click();
      await wait(page, 1500);
      const reason = drawer().getByRole('textbox', { name: /adam-günü davamiyyətdən çoxdur/ });
      if (await reason.isVisible().catch(() => false)) {
        await reason.fill('iki növbə işlədi');
        await save.click();
        await wait(page, 1500);
      }
      const sent = await posts(/^\/v1\/work-entries$/);
      show(`plan rows «${v}»`, {
        posts: sent.length,
        rowRanges: sent.at(-1)?.body?.entries?.map((e) => e.rowRanges ?? null),
        invalid: await invalidIn(drawer()),
        toasts: await toasts(page),
      });
    }
    // Double click with a valid range: one POST (answered slow, then 500).
    await setRules(page, [{ method: 'POST', path: '^/v1/work-entries$', delay: 1200, status: 500, body: err('INTERNAL', 'gate') }]);
    await rows.fill('3-4');
    await takeLog(page);
    await save.dblclick();
    await wait(page, 2500);
    show('plan rows dblclick posts', (await posts(/^\/v1\/work-entries$/)).length);
    show('overflow', await overflow(page));
  });
}

if (on('piece')) {
  const COMPLETE = /\/v1\/work-entries\/[^/]+\/complete$/;
  await step('G-16 piece rows', async () => {
    await fresh();
    await setRules(page, [{ method: 'POST', path: '/v1/work-entries/[^/]+/complete$', status: 500, body: err('INTERNAL', 'gate') }]);
    for (const v of ['', '0', '0-5', '05', 'abc', '5-3x', '1-5', '1-2 4-6', '3 - 1']) {
      if ((await page.getByRole('dialog').count()) > 0) {
        await page.keyboard.press('Escape');
        await wait(page, 600);
      }
      await page.getByRole('row', { name: /Sİ-015/ }).getByRole('button', { name: 'Tamamla', exact: true }).click();
      const box = page.getByRole('dialog').last();
      await box.waitFor();
      await wait(page, 1500);
      await box.getByLabel('Axşam: faktiki kəmiyyət').fill('30');
      await box.getByRole('button', { name: /^Veriləcək/ }).click();
      await box.getByRole('combobox', { name: /Tapşırıq verən/ }).click();
      await box.getByRole('option', { name: 'Elşən Quliyev' }).first().click();
      await box.getByLabel(/^Cərgələr/).fill(v);
      await box.getByLabel(/^Cərgələr/).blur();
      await wait(page, 900);
      const preview = lines(await box.innerText()).filter((l) => /Cərgələr:|ağac|anlaşılmadı|cərgə var/.test(l)).slice(0, 4);
      await clearToasts(page);
      await takeLog(page);
      await box.getByRole('button', { name: 'İşi tamamla', exact: true }).click();
      await wait(page, 1800);
      const sent = await posts(COMPLETE);
      show(`piece rows «${v}»`, {
        posts: sent.length,
        pieceRowRanges: sent.at(-1)?.body?.pieceRowRanges ?? null,
        invalid: await invalidIn(box).catch(() => 'closed'),
        preview,
        toasts: await toasts(page),
      });
    }
  });
}

if (on('cancel')) {
  await step('G-17 cancel reason', async () => {
    await fresh();
    const open = async () => {
      if ((await page.getByRole('dialog').count()) === 0) {
        await page.getByRole('button', { name: 'Sİ-011 — səhər planını ləğv et' }).click();
        await page.getByRole('dialog').waitFor();
        await wait(page, 500);
      }
      return page.getByRole('dialog');
    };
    const x = (n) => 'ə'.repeat(n);
    for (const [tag, reason, rule] of [
      ['empty', '', null],
      ['spaces', '     ', null],
      ['2 chars', 'ab', null],
      ['2 chars padded', '  ab  ', null],
      ['0', '0', null],
      ['200', x(200), { status: 500, body: err('INTERNAL', 'gate') }],
      ['201 typed', x(201), { status: 500, body: err('INTERNAL', 'gate') }],
      ['422 reason on 200', x(200), { status: 422, body: err('VALIDATION', 'reason', undefined, [{ field: 'reason', constraints: { maxLength: 'x' } }]) }],
      ['422 reason on «abc»', 'abc', { status: 422, body: err('VALIDATION', 'reason', undefined, [{ field: 'reason', constraints: { minLength: 'x' } }]) }],
      ['422 other field', 'səhv plan', { status: 422, body: err('VALIDATION', 'x', undefined, [{ field: 'farmId', constraints: { isUuid: 'x' } }]) }],
    ]) {
      const box = await open();
      await clearToasts(page);
      await setRules(page, rule ? [{ method: 'POST', path: '/cancel$', times: 1, ...rule }] : []);
      const input = box.getByLabel(/Ləğv səbəbi/);
      await input.fill(reason);
      const btn = box.getByRole('button', { name: 'Ləğv et', exact: true });
      const disabled = await btn.isDisabled();
      await takeLog(page);
      if (!disabled) await btn.click();
      await wait(page, 1500);
      const sent = await posts(/\/cancel$/);
      show(`cancel ${tag}`, {
        value: (await input.inputValue().catch(() => '')).length,
        disabled,
        posts: sent.map((c) => c.body?.reason?.length ?? null),
        invalid: await invalidIn(box).catch(() => 'closed'),
        toasts: await toasts(page),
        open: await page.getByRole('dialog').count(),
      });
    }
    const box = await open();
    await setRules(page, [{ method: 'POST', path: '/cancel$', delay: 1200, status: 500, body: err('INTERNAL', 'gate') }]);
    await box.getByLabel(/Ləğv səbəbi/).fill('səhv plan');
    await takeLog(page);
    await box.getByRole('button', { name: 'Ləğv et', exact: true }).dblclick();
    await wait(page, 2500);
    show('cancel dblclick posts', (await posts(/\/cancel$/)).length);
    await page.keyboard.press('Escape');
    await wait(page, 500);
    show('cancel after Escape dialogs', await page.getByRole('dialog').count());
    show('overflow', await overflow(page));
  });
}

if (on('phi')) {
  await step('G-17 PHI reason', async () => {
    await fresh();
    await page.getByRole('button', { name: 'Sİ-027 — ətraflı bax' }).click();
    const box = page.getByRole('dialog').first();
    await box.waitFor();
    await wait(page, 1500);
    const x = (n) => 'ə'.repeat(n);
    for (const [tag, reason, rule] of [
      ['empty', '', null],
      ['4 chars', 'abcd', null],
      ['4 padded', '  abcd  ', null],
      ['200', x(200), { status: 500, body: err('INTERNAL', 'gate') }],
      ['201 typed', x(201), { status: 500, body: err('INTERNAL', 'gate') }],
      ['422 reason maxLength on 200', x(200), { status: 422, body: err('VALIDATION', 'reason', undefined, [{ field: 'reason', constraints: { maxLength: 'x' } }]) }],
      ['422 other field on 10', 'analiz №12', { status: 422, body: err('VALIDATION', 'x', undefined, [{ field: 'farmId', constraints: { isUuid: 'x' } }]) }],
    ]) {
      await clearToasts(page);
      await setRules(page, rule ? [{ method: 'POST', path: '/phi-resolution$', times: 1, ...rule }] : []);
      await box.getByRole('button', { name: 'Partiya həll edildi' }).click().catch(() => {});
      const input = box.getByLabel('Həll səbəbi');
      await input.fill(reason);
      await takeLog(page);
      await box.getByRole('button', { name: 'Təsdiq et' }).click();
      await wait(page, 1600);
      const sent = await posts(/\/phi-resolution$/);
      show(`phi ${tag}`, {
        value: (await input.inputValue().catch(() => '')).length,
        posts: sent.map((c) => c.body?.reason?.length ?? null),
        alerts: await box.getByRole('alert').allInnerTexts().catch(() => []),
        toasts: await toasts(page),
      });
    }
    await setRules(page, [{ method: 'POST', path: '/phi-resolution$', delay: 1200, status: 500, body: err('INTERNAL', 'gate') }]);
    await box.getByLabel('Həll səbəbi').fill('analiz №12');
    await takeLog(page);
    await box.getByRole('button', { name: 'Təsdiq et' }).dblclick();
    await wait(page, 2500);
    show('phi dblclick posts', (await posts(/\/phi-resolution$/)).length);
    show('overflow', await overflow(page));
  });
}
show('bad', page ? await takeBad(page) : []);
show('console', page?.__bad ?? []);
await browser.close();
