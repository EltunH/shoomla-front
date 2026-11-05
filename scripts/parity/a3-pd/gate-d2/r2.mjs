// A3-PD D2 gate round 2, app side: re-check of the round 1 fixes and the controls that read the changed code.
//  B1 «Bağ» change under NEW with rows typed: every state of the calc box (no kvartal on the way, then the new one).
//  B2 OQ-33 b: decimal / bad row text, the error under the range, the preview body, the save refused.
//  B3 the 409 shortage alert: its role, place and whether it is in view at 1280 and 390.
//  B4 RETRO and NEW with no kvartal (yeni@): preview body parcelId null, the calc box.
// Usage: node scripts/parity/a3-pd/gate-d2/r2.mjs [B1..B7]
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from '../h.mjs';
import { card, typeRange } from './g.mjs';

/** Like g.mjs calcText, but the status also matches the round 1 states «Ehtiyat yoxlanılır…» / «… yoxlanılmadı …». */
const calc2 = (p) =>
  drawerOf(p, 'app').evaluate((root) => {
    const box = root.querySelector('section[aria-label="Canlı hesablama"]');
    if (!box) return null;
    const cells = [...box.querySelectorAll('dd')].map((e) => e.innerText.trim());
    const stock = box.querySelector('p.border-t');
    const chip = box.querySelector('p:last-child > span');
    return `${cells.join(' / ')} | ${stock ? stock.innerText.replace(/\s+/g, ' ').trim() : 'no stock'} | ${chip?.innerText.trim()}`;
  });

async function sample2(p, ms = 1800, step = 30) {
  const seen = [];
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await calc2(p);
    if (seen.at(-1)?.s !== s) seen.push({ t: Date.now() - t0, s });
    await p.waitForTimeout(step);
  }
  return seen;
}

function watchRequests(p) {
  const log = [];
  p.on('request', (r) => {
    if (r.method() === 'POST' && /\/v1\/plantings(\/preview)?$/.test(new URL(r.url()).pathname))
      log.push({ path: new URL(r.url()).pathname, body: r.postDataJSON() });
  });
  return log;
}

/** Optional section filter: node r2.mjs B3 */
const only = process.argv[2];
const run = (id) => !only || only === id;
const browser = await chromium.launch();
try {
  // ---- B1
  if (run('B1')) {
    const p = await openPlantings(browser, 'app');
    await openHeaderCreate(p, 'app');
    await card(p, 'app', 'Yeni əkin').click();
    await typeRange(p, 'app', '1', '20');
    await p.waitForTimeout(1500);
    show('B1.0 Quba NEW 1-20 settled', await calc2(p));
    const farm = drawerOf(p, 'app').locator('select').first();
    show('B1 farm options', await farm.evaluate((s) => [...s.options].map((o) => o.text)));
    await farm.selectOption({ label: 'Şamaxı Bağı' });
    show('B1.1 -> Şamaxı Bağı', await sample2(p, 2500));
    show('B1.1 kvartal', await drawerOf(p, 'app').getByPlaceholder('kvartal axtar…').first().inputValue());
    await farm.selectOption({ label: 'Quba Bağı' });
    show('B1.2 -> Quba Bağı', await sample2(p, 2500));
    show('B1.2 kvartal', await drawerOf(p, 'app').getByPlaceholder('kvartal axtar…').first().inputValue());
    await farm.selectOption({ label: 'Şamaxı Bağı' });
    show('B1.3 -> Şamaxı Bağı again (cached)', await sample2(p, 2000));
    await farm.selectOption({ label: 'Quba Bağı' });
    show('B1.4 -> Quba Bağı again (cached)', await sample2(p, 2000));
    await p.close();
  }
  // ---- B2
  if (run('B2')) for (const w of [1280, 390]) {
    const p = await openPlantings(browser, 'app', w);
    const req = watchRequests(p);
    await openHeaderCreate(p, 'app');
    const d = drawerOf(p, 'app');
    const err = () =>
      d.evaluate((root) =>
        [...root.querySelectorAll('li p[role="alert"]')].map((e) => {
          const r = e.getBoundingClientRect();
          const s = getComputedStyle(e);
          return `${e.innerText.trim()} @y${Math.round(r.y)} ${s.fontSize} ${s.color}`;
        }),
      );
    const inv = () =>
      d.evaluate((root) =>
        [...root.querySelectorAll('li input')].map((i) => `${i.getAttribute('aria-invalid')}:${getComputedStyle(i).borderColor}`),
      );
    for (const [from, to, tpr] of [
      ['1.5', '3', ''],
      ['1,5', '3', ''],
      ['-1', '3', ''],
      ['abc', '3', ''],
      [' 2 ', '3', ''],
      ['1', '3', '2.5'],
      ['1', '3', ''],
      ['0', '3', ''],
    ]) {
      await typeRange(p, 'app', from, to, tpr);
      await p.waitForTimeout(900);
      const last = req.filter((r) => r.path.endsWith('/preview')).at(-1)?.body.rowRanges;
      show(`B2 w${w} «${from}»-«${to}» tpr «${tpr}»`, { err: await err(), calc: await calc2(p), body: last, inv: await inv() });
    }
    if (w === 1280) {
      await typeRange(p, 'app', '1.5', '3', '');
      await p.waitForTimeout(500);
      const before = req.filter((r) => r.path === '/v1/plantings').length;
      await d.getByRole('button', { name: 'Əkməni yarat' }).click();
      await p.waitForTimeout(1200);
      show('B2 save with «1.5»: create POSTs', req.filter((r) => r.path === '/v1/plantings').length - before);
      show('B2 save with «1.5»: drawer open, errors', { open: await p.getByRole('dialog').count(), err: await err(), inv: await inv() });
      await typeRange(p, 'app', '1', '3', '');
      await p.waitForTimeout(900);
      show('B2 fixed to 1-3 after the save try', { err: await err(), calc: await calc2(p) });
    }
    await p.close();
  }
  // ---- B3
  if (run('B3')) for (const w of [1280, 390]) {
    const p = await openPlantings(browser, 'app', w);
    await openHeaderCreate(p, 'app');
    const d = drawerOf(p, 'app');
    await card(p, 'app', 'Yeni əkin').click();
    await pick(p, 'app', 'sort axtar…', 'Gala');
    await typeRange(p, 'app', '1', '1', '300');
    await p.waitForTimeout(900);
    await d.getByRole('button', { name: 'Əkməni yarat' }).click();
    await p.waitForTimeout(1500);
    show(
      `B3 w${w} after save`,
      await d.evaluate((root) => {
        const a = [...root.querySelectorAll('[role="alert"]')].map((e) => {
          const r = e.getBoundingClientRect();
          const sc = e.closest('.overflow-y-auto')?.getBoundingClientRect();
          return { text: e.innerText.trim().slice(0, 90), y: Math.round(r.y), h: Math.round(r.height), view: sc ? [Math.round(sc.top), Math.round(sc.bottom)] : null, tag: e.firstElementChild?.tagName };
        });
        return { alerts: a, active: document.activeElement?.innerText?.slice(0, 30) };
      }),
    );
    await p.close();
  }
  // ---- B4
  if (run('B4')) {
    const p = await openPlantings(browser, 'app', 1280, 'yeni@shoomla.az');
    const req = watchRequests(p);
    await openHeaderCreate(p, 'app');
    await p.waitForTimeout(1200);
    show('B4 yeni RETRO no kvartal', { calc: await calc2(p), body: req.at(-1)?.body });
    await card(p, 'app', 'Yeni əkin').click();
    show('B4 yeni NEW no kvartal', await sample2(p, 1500));
    await typeRange(p, 'app', '1', '2');
    await p.waitForTimeout(1200);
    show('B4 yeni NEW rows 1-2 no kvartal', { calc: await calc2(p), body: req.at(-1)?.body });
    await p.close();
  }
  // ---- B5 G-1 / G-2 with the round 1 status texts: a failing read (503 through a fetch wrapper), then recovery.
  if (run('B5')) {
    const p = await openPlantings(browser, 'app');
    await p.evaluate(() => {
      const real = window.fetch;
      window.fetch = (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        if (window.__failPreview && url.includes('/plantings/preview'))
          return Promise.resolve(new Response(JSON.stringify({ error: { code: 'UNAVAILABLE', message: 'down' } }), { status: 503, headers: { 'content-type': 'application/json' } }));
        return real(input, init);
      };
    });
    const fail = (on) => p.evaluate((on) => (window.__failPreview = on), on);
    await openHeaderCreate(p, 'app');
    await fail(true);
    await card(p, 'app', 'Yeni əkin').click();
    await typeRange(p, 'app', '1', '84');
    show('B5.1 fail from start, NEW 1-84', await sample2(p, 6000, 100));
    await fail(false);
    await typeRange(p, 'app', '1', '83');
    show('B5.2 read back, 1-83', await sample2(p, 2000, 50));
    await fail(true);
    await typeRange(p, 'app', '1', '2');
    show('B5.3 fail after a good answer, 1-2 (would be enough)', await sample2(p, 6000, 100));
    await card(p, 'app', 'Mövcud').click();
    show('B5.4 RETRO while failing', await sample2(p, 4500, 100));
    await fail(false);
    await card(p, 'app', 'Yeni əkin').click();
    show('B5.5 NEW again, read back', await sample2(p, 2000, 50));
    await p.close();
  }
  // ---- B6 D1 I-9 claim after the D2 cards: label tops of «Bağ», «Kvartal», «Məhsul», both sides, 1280 / 390.
  if (run('B6'))
    for (const side of ['proto', 'app'])
      for (const w of [1280, 390]) {
        const p = await openPlantings(browser, side, w);
        await openHeaderCreate(p, side);
        const tops = await drawerOf(p, side).evaluate((root) => {
          const out = {};
          for (const name of ['Bağ', 'Kvartal', 'Məhsul', 'Sort']) {
            const el = [...root.querySelectorAll('label, div, span')].find(
              (e) => e.offsetParent && e.childElementCount <= 1 && e.innerText?.trim().replace(/\s*\*$/, '') === name,
            );
            out[name] = el ? Math.round(el.getBoundingClientRect().y) : null;
          }
          return out;
        });
        show(`B6 ${side} w${w} label tops`, tops);
        await p.close();
      }
  // ---- B7 the 409 shortage alert after the form changes: a smaller count, then «Mövcud».
  if (run('B7')) {
    const p = await openPlantings(browser, 'app');
    await openHeaderCreate(p, 'app');
    const d = drawerOf(p, 'app');
    await card(p, 'app', 'Yeni əkin').click();
    await pick(p, 'app', 'sort axtar…', 'Gala');
    await typeRange(p, 'app', '1', '1', '300');
    await p.waitForTimeout(900);
    await d.getByRole('button', { name: 'Əkməni yarat' }).click();
    await p.waitForTimeout(1500);
    const state = async () => ({ alert: await d.locator('div[role="alert"]').allInnerTexts(), calc: await calc2(p) });
    show('B7.0 after the 409', await state());
    await typeRange(p, 'app', '1', '1', '2');
    await p.waitForTimeout(1200);
    show('B7.1 count lowered to 2', await state());
    await card(p, 'app', 'Mövcud').click();
    await p.waitForTimeout(1200);
    show('B7.2 «Mövcud» chosen', await state());
    await p.close();
  }
} finally {
  await browser.close();
}
