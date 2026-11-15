// Gate followups-f1 (F1a2 I-2): the «Bütün bağlar» land list banner for one user at one width, with a screenshot.
// Usage: node scripts/parity/gate-followups-f1/allfarms-land-390.mjs <width> <email> > out/allfarms-land-<width>.txt
import { chromium, openApp, APP_URL, dump, log, pickFarm } from './sweep-lib.mjs';

const [width = '390', email = 'teskilat@shoomla.az'] = process.argv.slice(2);
const browser = await chromium.launch();
const p = await openApp(browser, '/orchards', Number(width), 900, email);
await p.waitForTimeout(1200);
log('switcher buttons', await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /Bağ|bağlar/.test(b.textContent)).map((b) => b.textContent.trim().slice(0, 40)).slice(0, 6)));
await pickFarm(p, 'Bütün bağlar');
await p.goto(`${APP_URL}/orchards`);
await p.waitForTimeout(1800);
await dump(p, `${email} Bütün bağlar land list`, 'main');
await p.screenshot({ path: `out/allfarms-land-${width}.png` });
await browser.close();
