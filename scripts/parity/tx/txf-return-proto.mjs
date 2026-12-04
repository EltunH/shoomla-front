// TXF G-4: the prototype's «Kənardan qayıdış» field layout, live (rects of every label and control in the card).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/tx/txf-return-proto.mjs [width]
import { LOGINS, openAs, nav, show, wait } from '../s3-lf/lf-lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { step, tab, closeAll } from './tx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  p.setDefaultTimeout(8000);
  await nav(p, width, 'Texnika');
  await tab(p, /^Yanacaq$/);
  await step('R layout', async () => {
    await closeAll(p);
    await p.locator('main button', { hasText: 'Qayıdış yaz' }).first().click();
    await wait(p, 300);
    show('R layout', await p.evaluate(() => {
      const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
      const r = (e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; };
      const c = card.getBoundingClientRect();
      return {
        card: `${Math.round(c.x)},${Math.round(c.y)} ${Math.round(c.width)}x${Math.round(c.height)}`,
        labels: [...card.querySelectorAll('label')].map((l) => `${l.innerText.trim()}|${r(l)}|${getComputedStyle(l).fontSize}`),
        controls: [...card.querySelectorAll('select, input')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.type}|${r(e)}|${e.parentElement.tagName}.${e.parentElement.className}|${getComputedStyle(e.parentElement).display} ${getComputedStyle(e.parentElement).gridTemplateColumns}`),
        grids: [...card.querySelectorAll('div')].filter((d) => getComputedStyle(d).display === 'grid').map((d) => `${r(d)}|${getComputedStyle(d).gridTemplateColumns}|gap ${getComputedStyle(d).gap}|children ${d.children.length}`),
        lines: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      };
    }));
  }, p);
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
