// AV part A: M-13 (materials) «Anbarlararası transfer — {ad}» card height. Prototype (owner data, Sahib, «Parsinka (stolba)»)
// and app (mock, sahib@, «Topaz 100 EC») at 1280 and 390: card box and every child's box, so a height gap is located.
// Nothing is saved (the dialog is closed with Escape / context close). Usage: node scripts/parity/av/a-m13.mjs
import { launch, openApp, openAs, show, wait, step, save } from './a-lib.mjs';
import { nav } from '../s3-lf/lf-lib.mjs';

const measure = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('[role="dialog"]')].at(-1) ?? [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.offsetParent).pop();
    if (!c) return null;
    const px = (n) => Math.round(n * 10) / 10;
    const b = (e) => { const r = e.getBoundingClientRect(); return `${px(r.width)}x${px(r.height)}@${px(r.top)}`; };
    const s = getComputedStyle(c);
    // descend through single-child wrappers to the content column
    let col = c;
    while (col.children.length === 1) col = col.children[0];
    const kids = [...col.children].map((k) => {
      const ks = getComputedStyle(k);
      return `${k.tagName.toLowerCase()} ${b(k)} mt ${ks.marginTop} mb ${ks.marginBottom} «${k.innerText.trim().replace(/\s+/g, ' ').slice(0, 40)}»`;
    });
    const inputs = [...c.querySelectorAll('input, select, textarea, button')].filter((e) => e.offsetParent).map((e) => `${e.tagName.toLowerCase()} ${b(e)} «${(e.innerText || e.placeholder || e.value || '').trim().slice(0, 20)}»`);
    return { card: b(c), pad: s.padding, maxW: s.maxWidth, maxH: s.maxHeight, colKids: col.children.length, kids, inputs };
  });
const browser = await launch();
try {
  for (const w of [1280, 390]) {
    await step(`P${w}`, async () => {
      const p = await openAs(browser, w);
      await nav(p, w, 'Materiallar & Anbar');
      await p.locator('.agri-view div.agri-row').filter({ hasText: 'Parsinka (stolba)' }).filter({ has: p.locator('button', { hasText: 'Transfer' }) }).first().locator('button', { hasText: 'Transfer' }).click();
      await wait(p, 700);
      show(`proto ${w} transfer`, await measure(p));
      await p.context().close();
    });
    await step(`A${w}`, async () => {
      const p = await openApp(browser, '/materials', w);
      await wait(p, 1200);
      await p.getByRole('button', { name: /^Topaz 100 EC/ }).first().locator('..').getByRole('button', { name: 'Transfer' }).click();
      await p.getByRole('dialog').waitFor();
      await wait(p, 700);
      show(`app ${w} transfer`, await measure(p));
      await p.context().close();
    });
  }
} finally {
  await browser.close();
  save('M-13');
}
