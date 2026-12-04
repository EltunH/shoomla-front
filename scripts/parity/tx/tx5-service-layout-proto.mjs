// Group TX slice TX5 (build): the prototype service modal's layout, which the inventory run did not record: each label
// and control's box, the card's children, at the given width (the app came out 880x336 against 880x404 at 1280).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/tx/tx5-service-layout-proto.mjs [width] > out/tx5-service-layout-proto-<w>.txt
import { LOGINS, openAs, nav, show, wait } from '../s3-lf/lf-lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { step, openRow } from './tx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  p.setDefaultTimeout(8000);
  await nav(p, width, 'Texnika');
  await step('L1 layout', async () => {
    await openRow(p, 'Belarus MTZ-82');
    await p.locator('main button', { hasText: 'Baxım yaz' }).first().click();
    await wait(p, 400);
    show(
      'L1',
      await p.evaluate(() => {
        const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
        const top = card.getBoundingClientRect().top;
        const r = (e) => {
          const b = e.getBoundingClientRect();
          return `${Math.round(b.left)},${Math.round(b.top - top)} ${Math.round(b.width)}x${Math.round(b.height)}`;
        };
        const s = (e) => {
          const c = getComputedStyle(e);
          return `pad ${c.padding}; gap ${c.gap}; grid ${c.gridTemplateColumns}; display ${c.display}`;
        };
        return {
          card: `${r(card)} | ${s(card)}`,
          children: [...card.children].map((e) => `${e.tagName}|${r(e)}|${s(e)}|${e.innerText.slice(0, 30).replace(/\n/g, ' / ')}`),
          grandchildren: [...card.children].flatMap((e) => [...e.children].map((x) => `${x.tagName}|${r(x)}|${s(x)}|${x.innerText.slice(0, 25).replace(/\n/g, ' / ')}`)),
          labels: [...card.querySelectorAll('label')].map((e) => `${e.innerText}|${r(e)}|${getComputedStyle(e).fontSize}`),
          inputs: [...card.querySelectorAll('input')].map((e) => `${e.type}|${r(e)}|h ${getComputedStyle(e).height}; pad ${getComputedStyle(e).padding}`),
        };
      }),
    );
  }, p);
} finally {
  await browser.close();
}
