// Gate A3-PR R: the app «(boş yer)» state. The mock seed cannot reach it (free = loss qty or 0), so the page's fetch
// answers replant-check with {freeTrees: 40, maxTrees: 40} for Fuji's loss of 150 (as test R-7 does).
// Usage: node scripts/parity/a3-pr/gate-r/app-free.mjs [width]
import { chromium } from '@playwright/test';
import { measure, openSide, setVal, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const { p, entry } = await openSide(browser, 'app', width, 'open');
  await p.evaluate(() => {
    const real = window.fetch;
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (/replant-check/.test(url))
        return Promise.resolve(new Response(JSON.stringify({ data: { freeTrees: 40, maxTrees: 40, blocked: false } }), { status: 200, headers: { 'content-type': 'application/json' } }));
      return real(input, init);
    };
  });
  await entry().click();
  await p.waitForTimeout(800);
  const d = await measure(p);
  show('F1 open', { hint: d.hint, inputs: d.inputs.map((i) => i.split(' ')[0]), save: d.buttons.at(-1) });
  await setVal(p.locator('input[type="number"]').last(), '41');
  const e = await measure(p);
  show('F2 qty 41', { errs: e.errs, save: e.buttons.at(-1) });
} finally {
  await browser.close();
}
