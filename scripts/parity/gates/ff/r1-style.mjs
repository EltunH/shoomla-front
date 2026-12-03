// FF gate round 1 (checker), mock 5173, Sahib: the line's computed styles vs a party row (same measure as the prototype
// side, scripts/parity/ff/ff1-lib.mjs rowMeasure), 1280 and 390, plus the English text.
// Usage: timeout 200 node scripts/parity/gates/ff/r1-style.mjs > scripts/parity/gates/ff/out/r1-style.txt
import { open, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { rowMeasure } from '../../ff/ff1-lib.mjs';
import { INIT, LINE, kassa, seed } from './r1-lib.mjs';

const browser = await launch();
try {
  const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width: 1280, init: INIT });
  show('seed', await seed(p, [['f1', 'TA-931', 900]]));
  await kassa(p);
  for (const width of [1280, 390]) {
    await p.setViewportSize({ width, height: 900 });
    await wait(p, 800);
    show(`${width} line`, await p.evaluate(rowMeasure, { name: LINE }));
    show(`${width} party Yara`, await p.evaluate(rowMeasure, { name: 'Yara Azerbaijan' }));
  }
  await p.evaluate(async () => {
    const names = performance.getEntriesByType('resource').map((e) => e.name);
    const i18nUrl = names.find((n) => /node_modules\/\.vite\/deps\/i18next\.js/.test(n));
    if (i18nUrl) (await import(i18nUrl)).default.changeLanguage('en');
  });
  await wait(p, 900);
  show('en line text', await p.locator('main [data-row]').last().innerText().then((t) => t.replace(/\n/g, ' | ')));
  await p.context().close();
} finally {
  await browser.close();
}
