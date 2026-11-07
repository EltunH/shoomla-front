// Gate A3-PR R: the point-5 edge set on the app replant dialog (and the prototype parts that need a live answer).
// Usage: node scripts/parity/a3-pr/gate-r/edges.mjs <app|proto> [width]
import { chromium } from '@playwright/test';
import { measure, openSide, setVal, show, toasts } from './lib.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const brief = async (p) => {
  const d = await measure(p);
  return d ? { errs: d.errs.map((e) => e.split(' | ')[0]), save: d.buttons.at(-1), inputs: d.inputs.map((i) => i.split(' ')[0]) } : null;
};
const log = [];

try {
  // E1 odd counts (number input) on the open form.
  {
    const { p, entry } = await openSide(browser, side, width, 'open');
    await entry().click();
    await p.waitForTimeout(800);
    const qty = p.locator('input[type="number"]').last();
    const max = Number(await qty.inputValue());
    for (const v of ['0.4', `${max}.4`, `${max}.5`, '1e1', ' ', '00']) {
      await setVal(qty, v).catch((e) => show(`E1 fill «${v}» failed`, e.message.split('\n')[0]));
      show(`E1 qty «${v}»`, await brief(p));
    }
    // E2 Tab order from the open state (focus starts where each side puts it).
    await setVal(qty, String(max));
    const order = [];
    for (let i = 0; i < 6; i++) {
      await p.keyboard.press('Tab');
      order.push(await p.evaluate(() => {
        const a = document.activeElement;
        return `${a.tagName.toLowerCase()}${a.type ? `[${a.type}]` : ''} ${(a.innerText || '').trim().slice(0, 20)}`;
      }));
    }
    show('E2 Tab order', order);
    // E3 Escape, then an outside click.
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    show('E3 open after Escape', Boolean(await measure(p)));
    if (!(await measure(p))) {
      await entry().click();
      await p.waitForTimeout(600);
    }
    await p.mouse.click(5, 450);
    await p.waitForTimeout(300);
    show('E3 open after outside click', Boolean(await measure(p)));
    await p.context().close();
  }
  // E4 double click on «Yeri doldurulub — işarələ».
  {
    const { p, entry } = await openSide(browser, side, width, 'blocked');
    const reqs = [];
    p.on('request', (r) => /\/fill$/.test(r.url()) && reqs.push(r.method()));
    await entry().click();
    await p.waitForTimeout(800);
    await p.locator('button', { hasText: /^Yeri doldurulub — işarələ$/ }).last().dblclick();
    await p.waitForTimeout(900);
    show('E4 fill dblclick: requests', reqs);
    show('E4 fill dblclick: toasts', await toasts(p));
    show('E4 fill dblclick: open', Boolean(await measure(p)));
    await p.context().close();
  }
  if (side === 'app') {
    // E5 a 409 «no free space» on save (rows filled after the check): the card turns blocked.
    {
      const { p, entry } = await openSide(browser, side, width, 'open');
      await entry().click();
      await p.waitForTimeout(800);
      await p.evaluate(() => {
        const real = window.fetch;
        window.fetch = (input, init) => {
          const url = typeof input === 'string' ? input : input.url;
          if (/\/losses\/[^/]+\/replant(\?|$)/.test(url) && (init?.method ?? input.method) === 'POST')
            return Promise.resolve(new Response(JSON.stringify({ error: { code: 'OVERLAP_CONFLICT', message: 'x', requestId: 'g', details: { kind: 'NO_FREE_SPACE', rows: [60] } } }), { status: 409, headers: { 'content-type': 'application/json' } }));
          return real(input, init);
        };
      });
      await p.locator('button', { hasText: /^Əkildi qeyd et$/ }).last().click();
      await p.waitForTimeout(700);
      const d = await measure(p);
      show('E5 after 409', d && { card: d.card.split(' pad')[0], blocked: Boolean(d.blockedBox), buttons: d.buttons.map((b) => b.split(' ')[0] + ' ' + b.split(' ').slice(1, 4).join(' ')) });
      show('E5 toasts', await toasts(p));
      await p.context().close();
    }
    // E6 the check fails (500): what the card shows and whether anything can be saved.
    {
      const { p, entry } = await openSide(browser, side, width, 'open');
      await p.evaluate(() => {
        const real = window.fetch;
        window.fetch = (input, init) => {
          const url = typeof input === 'string' ? input : input.url;
          if (/replant-check/.test(url))
            return Promise.resolve(new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'x', requestId: 'g' } }), { status: 500, headers: { 'content-type': 'application/json' } }));
          return real(input, init);
        };
      });
      await entry().click();
      await p.waitForTimeout(4000);
      const d = await measure(p);
      show('E6 check 500', d && { card: d.card.split(' pad')[0], text: await p.locator('[role="dialog"]').innerText(), buttons: d.buttons });
      await p.context().close();
    }
    // E7 Fuji: replant 25 then the history line and the new planting row.
    {
      const { p, entry } = await openSide(browser, side, width, 'open');
      await entry().click();
      await p.waitForTimeout(800);
      await setVal(p.locator('input[type="number"]').last(), '25');
      await p.locator('button', { hasText: /^Əkildi qeyd et$/ }).last().click();
      await p.waitForTimeout(1200);
      show('E7 history lines', (await p.locator('li').filter({ hasText: /ağac ·|yeri doldurulub/ }).allInnerTexts()).map((t) => t.replace(/\s+/g, ' ')));
      await p.goto('http://localhost:5173/plantings?parcel=f1k1');
      await p.waitForTimeout(1500);
      show('E7 panel rows with Fuji', (await p.getByText(/^Fuji/).evaluateAll((els) => els.map((e) => e.closest('li, tr, [role="row"], div')?.innerText.replace(/\s+/g, ' ').slice(0, 160)))));
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
void log;
