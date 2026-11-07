// Gate A3-PR V round 2: heights of every button on the loss lines under a coarse pointer (touch emulation), one side.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-v/r2-coarse.mjs <app|proto> [width]
import { chromium } from '@playwright/test';
import { openSide, show, TRASH } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 390);
const real = await chromium.launch();
const browser = { newContext: (o) => real.newContext({ ...o, hasTouch: true, isMobile: true }) };
try {
  const { p } = await openSide(browser, side, width);
  show(
    `${side} ${width} coarse line buttons`,
    await p.evaluate((t) => {
      const out = [];
      for (const b of document.querySelectorAll(`button[title="${t}"]`)) {
        if (!b.getClientRects().length) continue;
        out.push([...b.parentElement.querySelectorAll('button')].map((x) => `${(x.innerText || 'trash').trim()} ${Math.round(x.getBoundingClientRect().width)}x${Math.round(x.getBoundingClientRect().height)}`).join(', '));
      }
      return out;
    }, TRASH),
  );
} finally {
  await real.close();
}
