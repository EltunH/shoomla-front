// Gate BG1b checker E: app «Tənzimləmələr» edge set on every typed row (Sahib, Quba Bağı): empty, 0, negative, comma /
// dot decimals, very large, spaces, same value again, focus + Tab without typing, Escape, Enter, ✓ double click; the
// request count after each step; a fast second row save (stale token); an invalid draft across an orchard switch.
// Usage: node scripts/parity/gates/bg1b/E-app-edges.mjs [width=1280] [part=all: numbers|keys|terms|race]
import {
  launchLocked, openCfg, show, wait, toasts, clearToasts, toastAfter, field, value, errorOf, okBtn, reqs, resetReqs,
  pickFarm, runPart, style,
} from './E-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const LEASE = 'İcarə bitmə xəbərdarlığı (gün)';
const TARA = 'Kənar tara xəbərdarlığı (gün)';
const LOT = 'Saxlama lotu xəbərdarlığı (gün) — DEFAULT';
const DOSE = 'Doza kənarlaşma həddi (±%)';
const NORM = 'Norma kənarlaşma həddi (%)';
const ROW = 'Cərgə arası məsafə (m)';
const START = 'Kvartal başlanğıc nöqtəsi';
const FUEL = 'Yanacaq sayım toleransı (%)';
const browser = await launchLocked();

async function tryValue(p, label, typed) {
  await resetReqs(p);
  await field(p, label).fill(typed);
  const ok = await okBtn(p, label).count();
  await field(p, label).blur();
  await wait(p, 700);
  show(`${label} «${typed}»`, { ok, value: await value(p, label), error: await errorOf(p, label), invalid: await field(p, label).getAttribute('aria-invalid'), req: await reqs(p), toast: await toasts(p) });
  await clearToasts(p);
}

try {
  await runPart('numbers', part, async () => {
    const p = await openCfg(browser, width);
    const sets = [
      [LEASE, ['', '   ', '0', '-5', '1,5', '1.5', '12abc', '99999999999', '367', '366', ' 45 ', '45', '180']],
      [TARA, ['', '0', '-1', '2,5', '99999999999', '40', '30']],
      [LOT, ['', '0', '-3', '7.5', '1e3', '60', '90']],
      [DOSE, ['', '0', '-5', '12,5', '1001', '1000', '15', '20']],
      [NORM, ['', '0', '100', '9,5', '99', '20']],
      [ROW, ['', '0', '-1', '2,255', '3.8', '3,80', '99999', 'abc', '2,2']],
      [START, ['', '   Çay tərəfi  ', 'Kənd tərəfi']],
    ];
    for (const [label, vals] of sets) {
      show(`== ${label} start`, { value: await value(p, label), ph: await field(p, label).getAttribute('placeholder') });
      for (const v of vals) await tryValue(p, label, v);
      // restore a clean state if an error is left
      if (await errorOf(p, label)) { await field(p, label).fill(await value(p, label)); }
    }
    show('fuel', { value: await value(p, FUEL), disabled: await field(p, FUEL).isDisabled(), ph: await field(p, FUEL).getAttribute('placeholder') });
    show('fuel wrapper', await field(p, FUEL).evaluate((i) => { let e = i; for (let k = 0; k < 6 && e; k += 1) { if (e.getAttribute && (e.getAttribute('title') || e.getAttribute('aria-label') || '').match(/ezliklə/)) return `${e.tagName} ${e.getAttribute('title')}`; e = e.parentElement; } return null; }));
    await field(p, FUEL).click({ force: true, timeout: 2000 }).catch(() => undefined);
    await p.keyboard.type('9'); await wait(p, 300);
    show('fuel after typing', [await value(p, FUEL), await reqs(p)]);
  });

  await runPart('keys', part, async () => {
    const p = await openCfg(browser, width);
    await resetReqs(p);
    await field(p, LEASE).focus(); await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await wait(p, 600);
    show('focus + Tab ×2 without typing', { req: await reqs(p), toast: await toasts(p) });
    await field(p, LEASE).fill('180'); await field(p, LEASE).blur(); await wait(p, 600);
    show('same value 180 typed again', { req: await reqs(p), toast: await toasts(p), ok: await okBtn(p, LEASE).count() });
    await field(p, LEASE).fill('190');
    show('dirty ✓', await style(okBtn(p, LEASE)));
    await field(p, LEASE).press('Escape'); await wait(p, 400);
    show('Escape while dirty', { value: await value(p, LEASE), ok: await okBtn(p, LEASE).count(), req: await reqs(p) });
    await field(p, LEASE).press('Enter'); await wait(p, 800);
    show('Enter after Escape', { value: await value(p, LEASE), ok: await okBtn(p, LEASE).count(), req: await reqs(p), toast: await toastAfter(p) });
    await clearToasts(p); await resetReqs(p);
    await field(p, LEASE).fill('170');
    const ok = okBtn(p, LEASE);
    await ok.dblclick(); await wait(p, 1000);
    show('✓ dblclick', { value: await value(p, LEASE), req: await reqs(p), toast: await toasts(p), ok: await ok.count(), focused: await p.evaluate(() => document.activeElement?.getAttribute('aria-label')) });
    await clearToasts(p); await resetReqs(p);
    // busy state: hold the PATCH answer
    await p.evaluate(() => { const orig = window.fetch; window.fetch = async (i, init) => { if ((init?.method ?? '') === 'PATCH') await new Promise((r) => setTimeout(r, 1500)); return orig(i, init); }; });
    await field(p, LEASE).fill('160');
    await ok.click(); await wait(p, 300);
    show('✓ while the request runs', await ok.evaluate((b) => `dis=${b.disabled}|busy=${b.getAttribute('aria-busy')}|svg=${b.querySelector('svg')?.getAttribute('class')}`).catch((e) => String(e).slice(0, 80)));
    await ok.click({ force: true, timeout: 1000 }).catch(() => undefined);
    await field(p, LEASE).press('Enter'); await wait(p, 2200);
    show('busy: second click + Enter', { req: await reqs(p), value: await value(p, LEASE), toast: await toasts(p) });
    await clearToasts(p); await resetReqs(p);
    // option chip while its request runs
    const g = p.getByRole('group', { name: 'İşçi ödəniş dövrü' });
    await g.getByRole('button', { name: '2 həftəlik' }).click(); await wait(p, 200);
    show('chip busy', await g.locator('button').evaluateAll((a) => a.map((b) => `${b.innerText}|dis=${b.disabled}|${b.getAttribute('aria-pressed')}`)));
    await g.getByRole('button', { name: 'Aylıq' }).click({ force: true, timeout: 800 }).catch(() => undefined);
    await wait(p, 2200);
    show('chip busy second pick', { req: await reqs(p), pressed: await g.locator('[aria-pressed="true"]').allInnerTexts(), toast: await toasts(p) });
  });

  await runPart('terms', part, async () => {
    const p = await openCfg(browser, width);
    const L2 = '2-ci səviyyənin adı';
    const g = p.getByRole('group', { name: L2 });
    await resetReqs(p);
    await g.getByRole('button', { name: 'Kvartal' }).click(); await wait(p, 600);
    show('current chip again', { req: await reqs(p), toast: await toasts(p) });
    await g.getByRole('button', { name: 'Parsel' }).dblclick(); await wait(p, 900);
    show('Parsel dblclick', { req: await reqs(p), toast: await toastAfter(p), pressed: await g.locator('[aria-pressed="true"]').allInnerTexts(), input: await value(p, L2), labels: await p.locator('main section p').evaluateAll((a) => a.slice(0, 4).map((x) => x.innerText)) });
    await clearToasts(p); await resetReqs(p);
    for (const typed of ['  Sahə ', 'Sahə', '   ', 'x'.repeat(200)]) {
      await field(p, L2).fill(typed); await field(p, L2).blur(); await wait(p, 800);
      show(`L2 «${typed.slice(0, 20)}${typed.length > 20 ? '…' + typed.length : ''}»`, { input: (await value(p, L2)).length > 30 ? `${(await value(p, L2)).length} chars` : await value(p, L2), error: await errorOf(p, L2), req: (await reqs(p)).map((r) => r.slice(0, 120)), pressed: await g.locator('[aria-pressed="true"]').allInnerTexts(), toast: await toasts(p) });
      await clearToasts(p); await resetReqs(p);
    }
    show('L2 input maxLength', await field(p, L2).evaluate((i) => i.maxLength));
    show('header / labels after a long name', await p.locator('main section p').evaluateAll((a) => a.slice(0, 2).map((x) => `${x.innerText.slice(0, 60)}|${Math.round(x.getBoundingClientRect().width)}`)));
    show('scrollWidth', await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]));
    await field(p, L2).fill(''); await field(p, L2).blur(); await wait(p, 800);
  });

  await runPart('race', part, async () => {
    const p = await openCfg(browser, width);
    await resetReqs(p);
    // two rows saved in quick succession: the second carries the token read before the first save
    await field(p, LEASE).fill('100');
    await field(p, TARA).click();
    await p.keyboard.type('4');
    await field(p, TARA).blur();
    await wait(p, 1500);
    show('two quick saves', { req: (await reqs(p)).map((r) => r.slice(0, 160)), lease: await value(p, LEASE), tara: await value(p, TARA), taraErr: await errorOf(p, TARA), toast: await toasts(p) });
    await clearToasts(p);
    // an invalid draft and an orchard switch
    await field(p, LEASE).fill('0'); await field(p, LEASE).blur(); await wait(p, 400);
    show('f1 lease «0»', { value: await value(p, LEASE), error: await errorOf(p, LEASE) });
    await pickFarm(p, 'Şamaxı Bağı'); await wait(p, 900);
    show('after switch to Şamaxı', { lease: await value(p, LEASE), error: await errorOf(p, LEASE), ok: await okBtn(p, LEASE).count(), tara: await value(p, TARA) });
    await resetReqs(p);
    await field(p, LEASE).fill('77'); await field(p, LEASE).blur(); await wait(p, 900);
    show('Şamaxı lease 77', { req: (await reqs(p)).map((r) => r.slice(0, 160)) });
  });
} finally {
  await browser.close();
}
