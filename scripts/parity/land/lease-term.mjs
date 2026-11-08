// A3-rest LND-04: the kvartal «İcarə şərtləri» value and the expiry notice on the app, f1k2 (both dates), f1k2 with the
// start removed in the MSW db (the module the app runs, imported through Vite), and f1k3 (expiring). Prototype side:
// scripts/parity/land/detail.mjs proto (the lease lines), map wiki/prototype/Land Tenure Archive Logic.md §2.
// Usage: node scripts/parity/land/lease-term.mjs [width]
import { chromium, openApp, show } from '../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const lease = (p) =>
  p.evaluate(() => {
    const lines = document.querySelector('main').innerText.split('\n').map((t) => t.trim());
    return {
      term: lines.find((l) => l.includes('müqavilə:')) ?? null,
      notice: lines.find((l) => /^İcarə müqaviləsi/.test(l)) ?? null,
    };
  });

try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/orchards/f1k2');
  await p.waitForTimeout(1200);
  show('L1 f1k2', await lease(p));
  // f1k1 is owned and never read yet: lease it without a start in the MSW db, then a client-side navigation.
  await p.evaluate(async () => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
    const { db } = await import(url);
    db.tenures.set('f1k1', { ...db.tenures.get('f1k2'), leaseStart: null });
    history.pushState({}, '', '/orchards/f1k1');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await p.waitForTimeout(1500);
  show('L2 f1k1 leased without a start', await lease(p));
  await p.evaluate(async () => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
    const { db } = await import(url);
    db.tenures.set('f1k4', { ...db.tenures.get('f1k2'), leaseStart: null, leaseEnd: null });
    history.pushState({}, '', '/orchards/f1k4');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await p.waitForTimeout(1500);
  show('L2b f1k4 leased without dates', await lease(p));
  await p.goto('http://localhost:5173/orchards/f1k3');
  await p.waitForTimeout(1500);
  show('L3 f1k3', await lease(p));
} finally {
  await browser.close();
}
