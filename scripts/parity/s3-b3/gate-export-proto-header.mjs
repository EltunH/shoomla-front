// S3 B3 part 2 gate round 1 (prototype): the Maliyyə header «İxrac» on the Ziyan tab (P:17127-17129) with a filter on,
// and the drawer at the given width. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b3/gate-export-proto-header.mjs [width]
import { chromium, openFin, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const p = await openFin(browser, width, { tab: 'Ziyan', farm: 'Quba Bağı' });
await p.getByRole('button', { name: /^Material · / }).first().click();
await p.waitForTimeout(400);
const hdr = p.locator('button[title="Bu tabın hesabatını CSV kimi çıxar"]');
show('H0 header İxrac', await hdr.evaluateAll((bs) => bs.map((b) => `${b.innerText.trim()} visible=${!!b.offsetParent}`)));
await hdr.first().click({ force: true });
await p.waitForTimeout(500);
const r = await p.evaluate(() => {
  const s = [...document.querySelectorAll('select')].find((x) => [...x.options].some((o) => o.value === 'ziyan'));
  if (!s) return null;
  let d = s; while (d && getComputedStyle(d).position !== 'fixed') d = d.parentElement;
  const panel = d.firstElementChild; const pr = panel.getBoundingClientRect();
  const hint = [...panel.querySelectorAll('div')].filter((x) => /sətir\. «İxrac et»/.test(x.innerText)).at(-1);
  const btns = [...panel.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => { const br = b.getBoundingClientRect(); return `${b.innerText.trim() || 'x'} ${Math.round(br.x)},${Math.round(br.y)} ${Math.round(br.width)}x${Math.round(br.height)}`; });
  return { type: s.value, hint: hint?.innerText.trim(), panel: [Math.round(pr.x), Math.round(pr.width), Math.round(pr.height)], select: Math.round(s.getBoundingClientRect().width), btns };
});
show('H1 drawer from header', r);
await browser.close();
