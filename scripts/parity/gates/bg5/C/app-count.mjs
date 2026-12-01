// Gate BG5 round 1, checker C: the app «Tara sayımı» (B11e C-1 .. C-12) on http://localhost:5173 (MSW mock). Sahib,
// Quba Bağı: the «Sayım» button, the card, «Yer» / «Tara növü», «Sistemdə», the edge figures, the reason, the save gate,
// a save without a difference, a double-clicked save with one, a slow answer (busy), failures 500 / 422 R-12 / 423, the
// preview 404 fallback (Q545 a); «Bütün bağlar»; yeni@ (no types).
// Usage: node scripts/parity/gates/bg5/C/app-count.mjs [width] > <scratchpad>/app-count-<width>.txt
import { box, dialog, flush, open, overflow, pickFarm, show, toastAfter, toasts, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { failInit, held, release, setFail } from './fail.mjs';

const width = Number(process.argv[2] ?? 1280);
// `fail`: only the failure, slow-answer and preview-404 steps (the edges ran already).
const onlyFail = process.argv[3] === 'fail';
const step = async (tag, page, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
  }
};
const writes = (log, re = /tara/) => {
  const w = log.writes.filter((x) => re.test(x));
  log.writes.length = 0;
  return w;
};
const tabTara = async (page) => {
  await page.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(page, 1500);
};
const style = (loc) =>
  loc.evaluate((e) => {
    const c = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} bg ${c.backgroundColor} color ${c.color} ${c.fontSize}/${c.fontWeight} pad ${c.padding} rad ${c.borderRadius} cursor ${c.cursor}`;
  });

const browser = await launch();
try {
  const { page, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width, init: failInit });
  if (width < 768) {
    await page.getByRole('button', { name: 'Menyunu aç' }).click().catch(() => {});
    await wait(page, 300);
  }
  await pickFarm(page, 'Quba Bağı').catch(async () => {
    await page.keyboard.press('Escape');
  });
  await tabTara(page);
  const card = () => dialog(page);
  const total = () => card().getByRole('spinbutton', { name: /İndi neçə var/ });
  const reason = () => card().getByRole('textbox', { name: /Fərqin səbəbi/ });
  const save = () => card().getByRole('button', { name: 'Yadda saxla' });
  const state = async () => ({
    system: await card().getByTestId('tara-count-system').innerText(),
    diff: await card().getByTestId('tara-count-diff').evaluate((e) => `${e.innerText} | ${getComputedStyle(e).backgroundColor} ${getComputedStyle(e).color}`),
    save: await save().evaluate((b) => `${b.disabled ? 'disabled' : 'enabled'} ${getComputedStyle(b).backgroundColor}`),
    reason: await reason().count(),
  });
  const setTotal = async (v) => {
    await total().fill(v);
    await wait(page, 900);
  };

  if (!onlyFail) await step('C-1 button', page, async () => {
    const b = page.getByRole('button', { name: 'Sayım', exact: true });
    show('C-1 Sayım', await style(b));
    show('C-1 Tara növü', await style(page.getByRole('button', { name: 'Tara növü', exact: true })));
    show('C-1 overflow', await overflow(page));
    await b.click();
    await card().getByTestId('tara-count-system').waitFor();
    await wait(page, 800);
    show('C-2 card', await box(card()));
    show('C-2 text', (await card().innerText()).split('\n').filter(Boolean).slice(0, 14));
    show('C-3 Yer options', await card().getByRole('combobox', { name: 'Yer' }).locator('option').allInnerTexts());
    show('C-4 type options', await card().getByRole('combobox', { name: 'Tara növü' }).locator('option').allInnerTexts());
    show('C-5 initial', await state());
    await page.keyboard.press('Escape');
    await wait(page, 300);
    show('C-12 open after Escape', await card().count());
    await page.mouse.click(5, 450);
    await wait(page, 300);
    show('C-12 open after outside click', await card().count());
    flush('open', log);
  });
  if (!onlyFail) await step('C-6 .. C-10 edges', page, async () => {
    await card().getByRole('combobox', { name: 'Tara növü' }).selectOption({ label: 'Bim' });
    await wait(page, 900);
    const sys = Number((await card().getByTestId('tara-count-system').innerText()).split(' ')[0]);
    show('C-5 Bim system', sys);
    for (const v of ['', String(sys), String(sys + 0.004), String(sys - 5), String(sys + 5), '-1', '1.5', '0', ' ']) {
      await setTotal(v);
      show(`C-7 total «${v}»`, await state());
    }
    await setTotal(String(sys - 2));
    for (const r of ['', '   ', 'ab', ' ab ', 'abc']) {
      await reason().fill(r);
      await wait(page, 200);
      show(`C-8 reason «${r}»`, (await state()).save);
    }
    show('C-10 card with diff', await box(card()));
    // C-4: a party place, then the other farm (Q89 a: the same-name type there).
    const places = card().getByRole('combobox', { name: 'Yer' });
    const parties = await places.locator('option').evaluateAll((o) => o.filter((x) => x.value.startsWith('p:')).map((x) => x.textContent));
    if (parties.length) {
      await places.selectOption({ label: parties[0] });
      await wait(page, 1000);
      show(`C-4 party ${parties[0]}`, { ...(await state()), type: await card().getByRole('combobox', { name: 'Tara növü' }).evaluate((s) => s.options[s.selectedIndex]?.text), types: await card().getByRole('combobox', { name: 'Tara növü' }).locator('option').allInnerTexts() });
    }
    await places.selectOption({ label: 'Şamaxı Bağı' });
    await wait(page, 1200);
    show('C-4 Şamaxı (was Bim)', { ...(await state()), type: await card().getByRole('combobox', { name: 'Tara növü' }).evaluate((s) => s.options[s.selectedIndex]?.text), types: await card().getByRole('combobox', { name: 'Tara növü' }).locator('option').allInnerTexts() });
    show('C-4 requests', log.reqs.filter((r) => /count/.test(r)).slice(-3));
    await card().getByRole('button', { name: 'İmtina' }).click();
    await wait(page, 400);
    show('C-12 after İmtina', await card().count());
    flush('edges', log);
    log.writes.length = 0;
  });
  if (!onlyFail) await step('C-11 save without difference', page, async () => {
    await page.getByRole('button', { name: 'Sayım', exact: true }).click();
    await card().getByTestId('tara-count-system').waitFor();
    await card().getByRole('combobox', { name: 'Tara növü' }).selectOption({ label: 'Bim' });
    await wait(page, 900);
    const sys = (await card().getByTestId('tara-count-system').innerText()).split(' ')[0];
    await setTotal(sys);
    await save().click();
    show('C-11 toasts', await toastAfter(page));
    show('C-11 toast kind', await page.evaluate(() => [...document.querySelectorAll('[data-toaster] [role]')].map((e) => e.getAttribute('role'))));
    show('C-11 open', await card().count());
    show('C-11 writes', writes(log));
    await wait(page, 4500);
  });
  await step('C-11 slow save, busy, double click', page, async () => {
    await page.getByRole('button', { name: 'Sayım', exact: true }).click();
    await card().getByTestId('tara-count-system').waitFor();
    await card().getByRole('combobox', { name: 'Tara növü' }).selectOption({ label: 'Bim' });
    await wait(page, 900);
    const sys = Number((await card().getByTestId('tara-count-system').innerText()).split(' ')[0]);
    await setTotal(String(sys - 2));
    await reason().fill('sınıb');
    await wait(page, 300);
    await setFail(page, [{ method: 'POST', path: '^/v1/tara-moves/counts$', hold: true }]);
    try {
      await save().dblclick();
      await wait(page, 400);
      show('C-11 in flight', await card().evaluate((c) => [...c.querySelectorAll('button')].map((b) => `${b.innerText.trim() || b.getAttribute('aria-label')} disabled=${b.disabled} busy=${b.getAttribute('aria-busy')} svg=${b.querySelectorAll('svg').length}`)));
      show('C-11 held requests', await held(page));
    } finally {
      await release(page);
      await wait(page, 300);
    }
    show('C-11 toasts', await toastAfter(page));
    show('C-11 open', await card().count());
    show('C-11 writes', writes(log));
    await wait(page, 1500);
    show('C-11 journal first rows', (await page.locator('section', { has: page.getByRole('heading', { name: 'Qəbz jurnalı' }) }).locator('tbody tr').allInnerTexts()).slice(0, 2).map((t) => t.replace(/\s+/g, ' ')));
    await wait(page, 3500);
  });
  for (const [status, answer] of [
    [500, { error: { code: 'INTERNAL', message: 'boom' } }],
    [422, { error: { code: 'VALIDATION', rule: 'R-12', message: 'reason' } }],
    [423, { error: { code: 'LOCKED', rule: 'R-52', message: 'locked' } }],
  ]) {
    await step(`C-11 failure ${status}`, page, async () => {
      await page.getByRole('button', { name: 'Sayım', exact: true }).click();
      await card().getByTestId('tara-count-system').waitFor();
      await card().getByRole('combobox', { name: 'Tara növü' }).selectOption({ label: 'Bim' });
      await wait(page, 900);
      const sys = Number((await card().getByTestId('tara-count-system').innerText()).split(' ')[0]);
      await setTotal(String(sys - 1));
      await reason().fill('sınıb');
      await setFail(page, [{ method: 'POST', path: '^/v1/tara-moves/counts$', status, body: answer }]);
      await save().click();
      await wait(page, 900);
      show(`C-11 ${status} toasts`, await toasts(page));
      show(`C-11 ${status} card`, { open: await card().count(), save: (await state()).save, errors: (await card().innerText()).split('\n').filter((x) => /Fərq var|səbəb|kilid|bağlı|xəta|alınmadı/i.test(x)) });
      await release(page);
      await card().getByRole('button', { name: 'İmtina' }).click();
      await wait(page, 3500);
      log.writes.length = 0;
      flush(`failure ${status}`, log);
    });
  }
  await step('C (Q545 a) preview 404', page, async () => {
    await setFail(page, [{ method: 'POST', path: '^/v1/tara/counts/preview$', status: 404, body: { error: { code: 'NOT_FOUND', message: 'x' } } }]);
    await page.getByRole('button', { name: 'Sayım', exact: true }).click();
    await card().getByTestId('tara-count-system').waitFor();
    await wait(page, 1200);
    show('Q545 initial', await state());
    show('Q545 Yer options', await card().getByRole('combobox', { name: 'Yer' }).locator('option').allInnerTexts());
    await setTotal('3');
    show('Q545 total 3', await state());
    log.writes.length = 0;
    await save().click();
    show('Q545 save toasts', await toastAfter(page));
    show('Q545 writes', writes(log));
    show('Q545 open', await card().count());
    if (await card().count()) await card().getByRole('button', { name: 'İmtina' }).click();
    await release(page);
    await wait(page, 500);
    flush('Q545', log);
  });
  await step('C-1 «Bütün bağlar»', page, async () => {
    if (width < 768) { await page.getByRole('button', { name: 'Menyunu aç' }).click().catch(() => {}); await wait(page, 300); }
    await pickFarm(page, 'Bütün bağlar');
    show('C-1 all farms Sayım', await page.getByRole('button', { name: 'Sayım', exact: true }).count());
    show('all overflow', await overflow(page));
  });
  await page.context().close();

  const yeni = await open(browser, { email: 'yeni@shoomla.az', path: '/materials', width });
  await step('C-1 yeni@ no types', yeni.page, async () => {
    await tabTara(yeni.page);
    await yeni.page.getByRole('button', { name: 'Sayım', exact: true }).click();
    show('C-1 yeni toasts', await toastAfter(yeni.page));
    show('C-1 yeni dialog', await dialog(yeni.page).count());
    flush('yeni', yeni.log);
  });
} finally {
  await browser.close();
}
