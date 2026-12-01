// Gate BG1a round 2: probe of one app screen's controls (roles and names), to pick selectors.
// Usage: node scripts/parity/gates/bg1a/r2/R2-probe.mjs <path> [email] [width]
import { chromium, openApp } from '../../../proto.mjs';

const [path = '/registry/units', email = 'sahib@shoomla.az', width = '1280'] = process.argv.slice(2);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, path, Number(width), 900, email);
  await p.waitForTimeout(1500);
  const out = await p.evaluate(() => {
    const main = document.querySelector('main');
    const rows = [...main.querySelectorAll('tbody tr')].slice(0, 12).map((tr) =>
      [...tr.querySelectorAll('td')].map((td) => {
        const ctl = [...td.querySelectorAll('button,[role=switch],input,select')].map((c) => `${c.getAttribute('role') ?? c.tagName}:${c.getAttribute('aria-label') ?? c.innerText.trim()}`);
        return ctl.length ? `${td.innerText.trim()} [${ctl.join(', ')}]` : td.innerText.trim();
      }).join(' ¦ '));
    const buttons = [...main.querySelectorAll('button')].filter((b) => !b.closest('tbody')).map((b) => b.getAttribute('aria-label') ?? b.innerText.trim());
    return { rows, buttons };
  });
  console.log(JSON.stringify(out, null, 1));
} finally {
  await browser.close();
}
