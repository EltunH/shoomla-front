// Gate land-material-note round 1, app roles: sets a note on f1k1 in the page's own mock db, opens the parcel by SPA
// navigation and reports whether the note box shows, per demo login.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/land/gate-note/roles.mjs [width]
import { chromium, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  for (const who of ['sahib', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis']) {
    const p = await openApp(browser, width, `${who}@shoomla.az`, '/dashboard');
    await p.evaluate(async () => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
      const { db } = await import(url);
      db.parcels.find((x) => x.id === 'f1k1').materialNote = 'Damcı xətti 2-ci cərgədə dəyişilib';
      history.pushState({}, '', '/orchards/f1k1');
      dispatchEvent(new PopStateEvent('popstate'));
    });
    await p.waitForTimeout(1800);
    show(who, {
      url: new URL(p.url()).pathname,
      box: await p.evaluate(() => {
        const b = document.querySelector('[data-material-note]');
        if (!b) return null;
        const r = b.getBoundingClientRect();
        return `${Math.round(r.width)}x${Math.round(r.height)} «${b.innerText.trim()}»`;
      }),
    });
    await p.context().close();
  }
} finally {
  await browser.close();
}
