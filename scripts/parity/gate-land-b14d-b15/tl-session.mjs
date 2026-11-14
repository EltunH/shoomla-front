// Gate land-b14d-b15 (round 1): does the «Tarixçə» open flag and filter survive a move to another kvartal without a
// reload (Q116 a)? Two ways: in-app links (breadcrumb → list row) and history.pushState. Also logs full reloads
// (a `load` event) and Vite HMR messages, to tell an app bug from a dev-server reload. Read only.
// Usage: node tl-session.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  for (let run = 1; run <= 2; run += 1) {
    const p = await openApp(browser, '/orchards/f1k1', width, 900, 'sahib@shoomla.az');
    let loads = 0;
    p.on('load', () => { loads += 1; });
    p.on("console", (m) => { if (/connecting/i.test(m.text())) console.log("  vite reconnect"); });
    await p.waitForTimeout(4000);
    const state = async () => ({
      url: new URL(p.url()).pathname,
      expanded: await p.locator('[data-timeline] button[aria-expanded]').getAttribute('aria-expanded').catch(() => null),
      pressed: await p.locator('[data-timeline] button[aria-pressed="true"]').innerText().catch(() => null),
      rows: await p.locator('[data-timeline] li').count(),
      loads,
    });
    await p.locator('[data-timeline] button[aria-expanded]').click(); await p.waitForTimeout(600);
    await p.locator('[data-timeline] button[aria-pressed]').filter({ hasText: 'Əkmə & itki' }).click(); await p.waitForTimeout(1200);
    show(`run ${run} f1k1 open + Əkmə & itki`, await state());
    // In-app links: breadcrumb orchard → list → the f1k3 row link.
    await p.locator('main nav ol a').first().click(); await p.waitForTimeout(2000);
    show(`run ${run} list`, { url: new URL(p.url()).pathname, loads });
    await p.locator('main a[href="/orchards/f1k3"]').first().click({ timeout: 10000 }).catch(() => console.log('  no f1k3 link'));
    await p.waitForTimeout(2500);
    show(`run ${run} f1k3 via links`, await state());
    await p.evaluate(() => { history.pushState({}, '', '/orchards/f1k2'); dispatchEvent(new PopStateEvent('popstate')); });
    await p.waitForTimeout(2500);
    show(`run ${run} f1k2 via pushState`, await state());
    await p.context().close();
  }
} finally {
  await browser.close();
}
