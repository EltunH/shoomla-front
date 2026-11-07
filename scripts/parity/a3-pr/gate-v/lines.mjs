// Gate A3-PR V (app): every loss line of /plantings?parcel=f1k1&tab=history with its trash count. Usage: node scripts/parity/a3-pr/gate-v/lines.mjs
import { chromium } from '@playwright/test';
import { openSide, TRASH } from './lib.mjs';
const browser = await chromium.launch();
const { p } = await openSide(browser, 'app', 1280);
console.log(JSON.stringify(await p.evaluate((t) => [...document.querySelectorAll('li')].filter((li) => /ağac · /.test(li.innerText) && !li.querySelector('li')).map((li) => `${li.innerText.replace(/\s+/g, ' ')} | trash ${li.querySelectorAll(`button[title="${t}"]`).length}`), TRASH), null, 1));
await browser.close();
