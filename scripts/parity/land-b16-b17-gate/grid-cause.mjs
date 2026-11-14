// Gate land-b16-b17: what sizes the empty second grid row (116 px) of the kvartal detail at 1280. Read-only probe.
import { chromium, openApp } from '../proto.mjs';
const browser = await chromium.launch();
const p = await openApp(browser, '/orchards/f1k1', 1280, 900);
await p.getByTestId('row-line').first().waitFor();
await p.waitForTimeout(1200);
console.log(await p.evaluate(() => {
  const g = document.querySelector('[data-testid="row-line"]').closest('.grid');
  const card = g.children[1];
  const out = [`start ${getComputedStyle(g).gridTemplateRows} card class «${card.className}»`];
  card.classList.remove('md:min-h-72');
  out.push(`no min-h-72: ${getComputedStyle(g).gridTemplateRows}`);
  card.classList.add('md:min-h-72');
  const lakes = g.nextElementSibling;
  out.push(`grid style: ${getComputedStyle(g).height} next sibling ${lakes?.tagName} ${lakes?.className?.slice(0, 60)}`);
  return out;
}));
await browser.close();
