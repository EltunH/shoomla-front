// AV1 M-13: «Anbarlararası transfer» card and every descendant of the «Miqdar / Tarix» row (box, font, line height,
// margins), prototype (owner data, Sahib, «Parsinka (stolba)») vs app (mock, sahib@, «Topaz 100 EC») at 1280 and 390,
// so the 2.5 px of the row is located. Nothing is saved. Usage: AV_OUT=av1-before node scripts/parity/av/av1-m13.mjs
import { launch, openApp, openAs, show, wait, step, save } from './a-lib.mjs';
import { nav } from '../s3-lf/lf-lib.mjs';

const measure = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('[role="dialog"]')].at(-1) ?? [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.offsetParent).pop();
    if (!c) return null;
    const px = (n) => Math.round(n * 10) / 10;
    const b = (e) => { const r = e.getBoundingClientRect(); return `${px(r.width)}x${px(r.height)}@${px(r.left)},${px(r.top)}`; };
    const cs = getComputedStyle(c);
    const qty = [...c.querySelectorAll('input')].find((e) => /neçə/.test(e.placeholder));
    // the row = the nearest ancestor that also holds the date input
    let row = qty;
    while (row && !row.querySelector('input[type="date"], input[value*="20"]')) row = row.parentElement;
    const date = row && [...row.querySelectorAll('input')].find((e) => e !== qty);
    const desc = row ? [row, ...row.querySelectorAll('*')].map((e) => {
      const s = getComputedStyle(e);
      const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('').slice(0, 24);
      return `${e.tagName.toLowerCase()} ${b(e)} ${s.fontSize}/${s.lineHeight} mt ${s.marginTop} mb ${s.marginBottom} pad ${s.padding} ${s.display}${own ? ` «${own}»` : ''}`;
    }) : [];
    const next = row && row.nextElementSibling;
    return { card: b(c), pad: cs.padding, border: `${cs.borderTopWidth} ${cs.borderLeftWidth}`, row: row && b(row), next: next && `${b(next)} «${next.innerText.trim().slice(0, 24)}»`, qty: qty && b(qty), date: date && b(date), desc };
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
  save('M-13-row');
}
