// Gate LG round 1: prototype measurements the checker re-takes itself (detail card box model, overlay, header, field
// lines; the «more» button; count chip) at one width. Read only (sign-in writes a row in the throw-away context).
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/gates/lg/r1-proto.mjs [width]
import { LOGINS, openAs, show, wait } from '../../s3-au/au-lib.mjs';
import { nav } from '../../s3-lf/lf-lib.mjs';
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const css = (el, keys) => {
  const c = getComputedStyle(el);
  return keys.map((k) => `${k}=${c[k]}`).join(' ');
};
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  await nav(p, width, 'Audit jurnalı');
  await wait(p, 600);
  show('C count', await p.evaluate(() => document.querySelector('main div.agri-view span.tnum')?.innerText.trim() ?? null));
  await p.locator('main input.agri-dinp[type="date"]').nth(0).fill('2026-01-01');
  await wait(p, 600);
  // The «more» button.
  show(
    'P more',
    await p.evaluate(() => {
      const b = [...document.querySelectorAll('main button')].find((x) => /^Daha \d+ göstər/.test(x.innerText.trim()));
      if (!b) return null;
      const r = b.getBoundingClientRect();
      const c = getComputedStyle(b);
      return { text: b.innerText.trim(), box: `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.x)},${Math.round(r.y)}`, font: `${c.fontSize} ${c.fontWeight} ${c.color}`, pad: c.padding, bg: c.backgroundColor, border: `${c.borderTopWidth} ${c.borderTopColor}`, r: c.borderRadius, cursor: c.cursor };
    }),
  );
  // Open the first row's eye.
  for (const [tag, text] of [
    ['first', null],
    ['create', 'Test aqreqati'],
  ]) {
    if (text) {
      await p.getByPlaceholder('jurnalda axtar — kim / modul / dəyişiklik…').fill(text);
      await wait(p, 600);
    }
    await p.locator('main tbody tr').first().locator('button').first().click();
    await wait(p, 700);
    const m = await p.evaluate((cssSrc) => {
      const cssFn = new Function(`return ${cssSrc}`)();
      const ov = [...document.querySelectorAll('div')].filter((d) => {
        const c = getComputedStyle(d);
        return c.position === 'fixed' && c.backgroundColor === 'rgba(15, 23, 42, 0.5)';
      }).at(-1);
      if (!ov) return null;
      const card = ov.firstElementChild;
      const r = card.getBoundingClientRect();
      const title = [...card.querySelectorAll('*')].find((e) => e.childElementCount === 0 && e.textContent.trim() === 'Audit qeydinin təfsilatı');
      const tr = title?.getBoundingClientRect();
      const x = [...card.querySelectorAll('button')][0];
      const xr = x?.getBoundingClientRect();
      const heads = [...card.querySelectorAll('*')].filter((e) => e.childElementCount === 0 && /^(Qeyd|Dəyişiklik — təfərrüat)$/i.test(e.textContent.trim()));
      const hr = heads.map((h) => { const b = h.getBoundingClientRect(); return `${h.textContent.trim()} ${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; });
      return {
        overlay: cssFn(ov, ['zIndex', 'padding', 'alignItems', 'justifyContent']),
        card: `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.x)},${Math.round(r.y)} ` + cssFn(card, ['padding', 'borderRadius', 'maxHeight', 'boxShadow']),
        title: tr ? `${Math.round(tr.x)},${Math.round(tr.y)} ` + cssFn(title, ['fontSize', 'fontWeight', 'color', 'letterSpacing']) : null,
        x: xr ? `${Math.round(xr.x)},${Math.round(xr.y)} ${Math.round(xr.width)}x${Math.round(xr.height)} ` + cssFn(x, ['padding', 'color', 'borderTopWidth']) : null,
        heads: hr,
        lines: card.innerText.split('\n').filter(Boolean).slice(0, 16),
      };
    }, css.toString());
    show(`M ${tag}`, m);
    await p.keyboard.press('Escape');
    await wait(p, 300);
    // × is the first button of the card.
    await p.evaluate(() => {
      const ov = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && getComputedStyle(d).backgroundColor === 'rgba(15, 23, 42, 0.5)').at(-1);
      ov?.firstElementChild?.querySelector('button')?.click();
    });
    await wait(p, 400);
  }
} finally {
  await browser.close();
}
