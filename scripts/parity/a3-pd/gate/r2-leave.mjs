// A3-PD D1 gate round 2, app only (G-13): leaving the screen with a create drawer open (browser back, an in-app route
// change) keeps the form for the next header open; a save then still leaves only its own draft (P:13544).
// Usage: node scripts/parity/a3-pd/gate/r2-leave.mjs
import { chromium, drawerState, pick, show } from '../h.mjs';
import { openApp } from '../../a3-pl/gate/h.mjs';

const browser = await chromium.launch();
const d = (p) => p.getByRole('dialog');
try {
  const p = await openApp(browser, '/orchards', 1280, 900, 'sahib@shoomla.az');
  await p.waitForTimeout(900);
  // In-app route change to the planting screen, so a browser back stays inside the SPA.
  await p.evaluate(() => {
    history.pushState({}, '', '/plantings');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await p.waitForTimeout(1200);
  await p.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await p.waitForTimeout(700);
  await pick(p, 'app', 'sort axtar…', 'Rozblov');
  await p.goBack();
  await p.waitForTimeout(900);
  show('L1 after back: path / dialogs', [await p.evaluate(() => location.pathname), await d(p).count()]);
  await p.goForward();
  await p.waitForTimeout(1200);
  await p.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await p.waitForTimeout(700);
  const s = await drawerState(p, 'app');
  show('L2 header after leaving with the drawer open', { kv: s.fields.Kvartal?.value, so: s.fields.Sort?.value });
} finally {
  await browser.close();
}
