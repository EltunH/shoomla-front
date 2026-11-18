// Group RC slice RC6: the «Yeni material» Gübrə-dərman field boxes in the prototype (label, input, gap), to explain the
// card height (proto 880×971, app 880×860 in rc6-app add). Read-only, nothing saved.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-rc/rc6-proto-fieldbox.mjs [width=1280]
import { chromium, openAs, tab, show, wait, header, M } from './rc56-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openAs(browser, width);
  await tab(p, width, 'materials');
  await header(p).click(); await wait(p, 400);
  await M(p).locator('select').filter({ has: p.locator('option', { hasText: 'İnventar' }) }).first().selectOption({ label: 'Gübrə-dərman' });
  await wait(p, 300);
  show('field boxes', await M(p).last().locator('label').evaluateAll((labels) => labels.map((l) => {
    const box = l.parentElement.getBoundingClientRect();
    const input = l.parentElement.querySelector('input, select');
    const lb = l.getBoundingClientRect();
    const ib = input?.getBoundingClientRect();
    return `${l.innerText.replace(/\n/g, ' ').slice(0, 30)} | wrap ${Math.round(box.height)} | label ${Math.round(lb.height)} | input ${ib ? Math.round(ib.height) : '-'} | gap ${getComputedStyle(l.parentElement.parentElement).gap}`;
  })));
} finally {
  await browser.close();
}
