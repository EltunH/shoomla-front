// Gate S3 B11e2a (round 2), both sides: the G-3 fix (focus in «Ad» once the form is loaded) and the controls it
// touches: focus over time on open (new, edit, slow preview, failed preview + retry), Tab / Shift+Tab order from «Ad»,
// Escape and an outside click keep the form (and where the focus goes), typing into «Ad» by keyboard (duplicate and
// similar lines appear while the focus stays), «İmtina» closes and a reopen is empty with the focus in «Ad».
// The prototype side runs the same open / Tab / Escape / outside-click / typing steps for comparison.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate2-type-focus.mjs <app|proto> [width] [height]
import { chromium, openApp, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const height = Number(process.argv[4] ?? 900);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const CARD = side === 'proto' ? 'div.agri-modal-card' : '[role="dialog"]';
const NAME_PH = 'məs. Bim (böyük yeşik)';
const focus = (p) =>
  p.evaluate(() => {
    const a = document.activeElement;
    if (!a || a === document.body) return 'body';
    const label = a.placeholder || a.getAttribute('aria-label') || a.innerText?.trim().slice(0, 24) || a.title || '';
    const sel = a.tagName === 'INPUT' && a.type !== 'number' ? ` sel ${a.selectionStart}-${a.selectionEnd}` : '';
    return `${a.tagName}${a.type ? '/' + a.type : ''} «${label}»${a.value !== undefined && a.tagName !== 'BUTTON' ? ' =«' + a.value + '»' : ''}${sel}`;
  });
const isOpen = (p) => p.evaluate((CARD) => [...document.querySelectorAll(CARD)].filter((c) => c.offsetParent !== null).length, CARD);
const state = (p) =>
  p.evaluate((CARD) => {
    const c = [...document.querySelectorAll(CARD)].at(-1);
    if (!c) return 'closed';
    const b = [...c.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Yadda saxla');
    const lines = [...c.querySelectorAll('p, div, span')].filter((d) => d.children.length === 0 && /artıq var|qiymət yazın|İnventar/.test(d.innerText)).map((d) => d.innerText.slice(0, 40));
    const off = b.disabled || getComputedStyle(b).cursor === 'not-allowed';
    return `${off ? 'grey' : 'green'} ${[...new Set(lines)].join(' / ')}`;
  }, CARD);
// focus samples every 50 ms for `ms`, collapsed to the transitions
async function track(p, ms) {
  const out = [];
  for (let t = 0; t <= ms; t += 50) {
    const f = await focus(p);
    if (out.at(-1)?.[1] !== f) out.push([t, f]);
    await wait(p, 50);
  }
  return out;
}
async function tabs(p, n, key = 'Tab') {
  const out = [];
  for (let i = 0; i < n; i++) {
    await p.keyboard.press(key);
    out.push(await focus(p));
  }
  return out;
}
const nameBox = (p) => p.locator(CARD).last().locator(`input[placeholder="${NAME_PH}"]`);

try {
  const p = side === 'proto' ? await openProto(browser, width) : await openApp(browser, '/materials', width, height);
  if (side === 'proto') {
    await p.setViewportSize({ width, height });
    await protoNav(p, width, 'Materiallar & Anbar');
  }
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 1000);
  const wrap = async () => {
    // MSW answers inside the service worker, so page.route never sees it: wrap fetch (window.__mode).
    await p.evaluate(() => {
      const real = window.fetch;
      window.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        const mode = window.__mode || '';
        if (url.includes('/tara/types/preview')) {
          if (mode === 'slowPreview') await new Promise((r) => setTimeout(r, 1500));
          if (mode === 'failPreview') return new Response(JSON.stringify({ error: { code: 'UNAVAILABLE', message: 'down' } }), { status: 503, headers: { 'content-type': 'application/json' } });
        }
        return real(input, init);
      };
    });
  };
  const fresh = async () => {
    // a reload empties the query cache, so the next open shows the skeleton while the preview answers
    await p.reload();
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await wait(p, 1000);
    await wrap();
  };
  if (side === 'app') await wrap();
  const mode = (m) => p.evaluate((m) => (window.__mode = m), m);
  const hdr = p.getByRole('button', { name: /^Tara növü$/ });

  // N: new form
  await hdr.click();
  show('N0 focus over 1.2 s from open', await track(p, 1200));
  show('N1 Tab x8 from the resting focus', await tabs(p, 8));
  await nameBox(p).focus();
  show('N2 Shift+Tab x2 from «Ad»', await tabs(p, 2, 'Shift+Tab'));
  await nameBox(p).focus();
  await p.keyboard.press('Escape');
  await wait(p, 300);
  show('N3 Escape: open / focus', [await isOpen(p), await focus(p)]);
  await p.mouse.click(5, 5);
  await wait(p, 300);
  show('N4 outside click: open / focus', [await isOpen(p), await focus(p)]);
  // typing by keyboard into «Ad» (focus taken by the fix, re-taken here after the outside click)
  await nameBox(p).click();
  await p.keyboard.type('Bim', { delay: 40 });
  await wait(p, 900);
  show('N5 typed «Bim»: state / focus', [await state(p), await focus(p)]);
  await p.keyboard.press('ControlOrMeta+a');
  await p.keyboard.type('Anker qutusu', { delay: 30 });
  await wait(p, 900);
  show('N6 typed «Anker qutusu»: state / focus', [await state(p), await focus(p)]);
  await p.keyboard.press('Tab');
  show('N7 Tab from «Ad» with the similar box', await focus(p));
  await p.keyboard.type('abc');
  await wait(p, 300);
  show('N8 reason «abc»: state / focus', [await state(p), await focus(p)]);
  await p.locator(CARD).last().getByRole('button', { name: 'İmtina' }).click();
  await wait(p, 400);
  show('N9 İmtina: open / focus', [await isOpen(p), await focus(p)]);
  await hdr.click();
  await wait(p, 900);
  show('N10 reopen: name / focus / state', [await nameBox(p).inputValue(), await focus(p), await state(p)]);
  await p.locator(CARD).last().getByRole('button', { name: 'İmtina' }).click();
  await wait(p, 400);

  // E: edit form
  const pen = side === 'proto'
    ? p.locator('[title="Harada nə qədər — klik"]').filter({ hasText: 'Plastik yeşik' }).first().locator('button[title="Redaktə"]')
    : p.getByRole('button', { name: 'Redaktə · Plastik yeşik' });
  await pen.click();
  show('E0 edit focus over 1.2 s from open', await track(p, 1200));
  show('E1 Tab x7 from the resting focus', await tabs(p, 7));
  await nameBox(p).click();
  await p.keyboard.press('ControlOrMeta+a');
  await p.keyboard.type('Bim', { delay: 40 });
  await wait(p, 900);
  show('E2 edit typed «Bim»: state / focus', [await state(p), await focus(p)]);
  await p.keyboard.press('Escape');
  await p.mouse.click(5, 5);
  await wait(p, 300);
  show('E3 Escape + outside click: open', await isOpen(p));
  await p.locator(CARD).last().getByRole('button', { name: 'İmtina' }).click();
  await wait(p, 400);

  if (side === 'app') {
    // S: slow preview (1.5 s): where the focus is while the skeleton shows, and after it answers
    await fresh();
    await mode('slowPreview');
    await hdr.click();
    show('S0 slow preview focus over 2.2 s', await track(p, 2200));
    await p.locator(CARD).last().getByRole('button', { name: 'İmtina' }).click();
    await wait(p, 400);
    // S1: a user who tabs during the skeleton: does the field take the focus from them?
    await fresh();
    await mode('slowPreview');
    await hdr.click();
    await wait(p, 200);
    await p.keyboard.press('Tab');
    show('S1 Tab during skeleton', await focus(p));
    show('S2 then over 1.8 s', await track(p, 1800));
    await p.locator(CARD).last().getByRole('button', { name: 'İmtina' }).click();
    await wait(p, 400);
    // F: failed preview, then retry
    await fresh();
    await mode('failPreview');
    await hdr.click();
    await wait(p, 300);
    await p.locator(CARD).last().getByRole('button', { name: 'Yenidən cəhd et' }).waitFor({ timeout: 20000 });
    show('F0 failed preview focus', await focus(p));
    await mode('');
    await p.locator(CARD).last().getByRole('button', { name: 'Yenidən cəhd et' }).click();
    show('F1 after retry focus over 1.2 s', await track(p, 1200));
    await p.locator(CARD).last().getByRole('button', { name: 'İmtina' }).click();
    await wait(p, 400);
    await mode('');
    // R: a background refetch while typing in another field must not pull the focus back to «Ad»
    await hdr.click();
    await wait(p, 900);
    await nameBox(p).fill('Gate fokus');
    await wait(p, 900);
    const price = p.locator(CARD).last().locator('input[placeholder="istəyə bağlı"]').first();
    await price.click();
    await p.keyboard.type('2');
    await p.evaluate(() => window.dispatchEvent(new Event('focus')));
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await wait(p, 1200);
    show('R0 focus after a window refocus while in «Qiymət»', await focus(p));
    await p.locator(CARD).last().getByRole('button', { name: 'İmtina' }).click();
  }
} finally {
  await browser.close();
}
