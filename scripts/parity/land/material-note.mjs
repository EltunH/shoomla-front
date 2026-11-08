// Land material note box (LND-04 gate G-7), app side: sets a note on f1k1 in the page's own mock db, opens the parcel
// by SPA navigation and measures the box. Prototype reference: P:578-583 and the LND-04 gate report (38px at 1280).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/land/material-note.mjs [width]
import { chromium, openApp, show } from '../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/dashboard');
  await p.evaluate(async () => {
    const url = performance
      .getEntriesByType('resource')
      .map((e) => e.name)
      .find((n) => /\/src\/mocks\/db\.ts/.test(n));
    const mod = await import(new URL(url).pathname + new URL(url).search);
    mod.db.parcels.find((x) => x.id === 'f1k1').materialNote = 'Damcı xətti 2-ci cərgədə dəyişilib';
    history.pushState({}, '', '/orchards/f1k1');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await p.waitForTimeout(2000);
  show(
    'note box',
    await p.evaluate(() => {
      const box = document.querySelector('[data-material-note]');
      if (!box) return null;
      const cs = getComputedStyle(box);
      const text = getComputedStyle(box.querySelector('span'));
      const prev = box.previousElementSibling?.getBoundingClientRect();
      const r = box.getBoundingClientRect();
      return {
        h: Math.round(r.height * 10) / 10,
        gapAbove: prev ? Math.round(r.top - prev.bottom) : null,
        bg: cs.backgroundColor,
        border: cs.borderColor,
        radius: cs.borderRadius,
        padding: cs.padding,
        font: `${text.fontSize} ${text.fontWeight} ${text.color}`,
        icon: box.querySelector('svg')?.getAttribute('class'),
      };
    }),
  );
} finally {
  await browser.close();
}
