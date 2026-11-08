// Gate FW-08 S2: banner boxes and their place in the dialog (top / bottom against the window line and the staff label),
// «Saxla» at rest and under the mouse, the card size. States: untouched today with a record, note typed, today+1.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/gate-att/s2-boxes.mjs [proto|app] [width]
import { chromium, iso, openDialog, openTab, saveBtn, setDate, show, tick, typeNote } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();

const boxes = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const c = document.querySelector('[role="dialog"]') ?? [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    const re = /^(Bu tarixin qeydi|Dəyişiklik var|Bu tarix yazı|⚠? ?SAHİB TƏSDİQİ)/;
    // The box: the element whose own background is not transparent, or the outermost one with the text.
    const hits = [...c.querySelectorAll('div, p, span')].filter((e) => vis(e) && re.test(e.innerText.trim()));
    const box = hits.find((e) => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)') ?? hits[0];
    const r = (e) => (e ? e.getBoundingClientRect() : null);
    const win = [...c.querySelectorAll('span')].find((e) => vis(e) && /^yazıla bilən pəncərə/.test(e.innerText.trim()));
    const lab = [...c.querySelectorAll('label, span')].find((e) => vis(e) && /^Daimi işçilər — gələnlər/.test(e.innerText.trim()));
    const s = box ? getComputedStyle(box) : null;
    const cr = c.getBoundingClientRect();
    return {
      card: { w: Math.round(cr.width), h: Math.round(cr.height) },
      box: box
        ? {
            tag: box.tagName,
            w: Math.round(r(box).width),
            h: Math.round(r(box).height),
            gapAboveFromWindow: Math.round(r(box).top - r(win).bottom),
            gapBelowToStaff: Math.round(r(lab).top - r(box).bottom),
            color: s.color,
            bg: s.backgroundColor,
            border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`,
            pad: `${s.paddingTop} ${s.paddingRight} ${s.paddingBottom} ${s.paddingLeft}`,
            radius: s.borderRadius,
            font: `${s.fontSize}/${s.fontWeight} lh ${s.lineHeight}`,
          }
        : null,
      windowToStaff: box ? null : Math.round(r(lab).top - r(win).bottom),
    };
  });
const saveCss = (p) =>
  saveBtn(p).evaluate((b) => {
    const s = getComputedStyle(b);
    const r = b.getBoundingClientRect();
    return `${Math.round(r.width)}x${Math.round(r.height)} bg ${s.backgroundColor} ${s.fontSize}/${s.fontWeight} lh ${s.lineHeight} pad ${s.paddingTop} ${s.paddingLeft} r ${s.borderRadius} ${s.cursor} op ${s.opacity}`;
  });

try {
  const p = await openTab(browser, side, width);
  await openDialog(p);
  show('B0 no record', await boxes(p));
  show('B0 save rest', await saveCss(p));
  await saveBtn(p).hover();
  await p.waitForTimeout(250);
  show('B0 save hover grey', await saveCss(p));
  await p.getByRole('button', { name: /^Hamısını seç$/ }).click();
  await p.mouse.move(5, 5);
  await p.waitForTimeout(250);
  show('B1 save green rest', await saveCss(p));
  await saveBtn(p).hover();
  await p.waitForTimeout(250);
  show('B1 save green hover', await saveCss(p));
  await saveBtn(p).click();
  await p.waitForTimeout(800);
  await openDialog(p);
  show('B2 record banner', await boxes(p));
  await typeNote(p, 'x');
  show('B3 correction banner', await boxes(p));
  await setDate(p, iso(1));
  show('B4 outside banner', await boxes(p));
} finally {
  await browser.close();
}
