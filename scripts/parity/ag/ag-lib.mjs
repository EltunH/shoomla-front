// Group AG inventories: shared helpers for the ag<n>-*-proto.mjs scripts (on top of `../s3-lf/lf-lib.mjs`).
// `defS` puts two helpers on the page: `__S(el)` (text, box, computed styles) and `__view()` (the Aqronomluq view).
// `inject` edits the throw-away context's copy of the owner data (localStorage `agriUserData.v1`) and reloads, so a state
// the owner data lacks («iş qeydində», an unknown priority, more observation lines) can be measured. Never the real data.
import { LOGINS, wait } from '../s3-lf/lf-lib.mjs';

export const defS = (p) =>
  p.evaluate(() => {
    window.__S = (el) => {
      if (!el) return null;
      const c = getComputedStyle(el), r = el.getBoundingClientRect();
      return {
        t: (el.innerText || el.placeholder || el.value || '').trim().replace(/\n/g, ' | ').slice(0, 140),
        tag: el.tagName.toLowerCase(),
        icon: el.tagName.toLowerCase() === 'svg' ? el.getAttribute('class') : (el.querySelector('svg')?.getAttribute('class') ?? null),
        box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
        fs: c.fontSize, fw: c.fontWeight, col: c.color, bg: c.backgroundColor,
        bd: `${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor}`, rad: c.borderTopLeftRadius,
        pad: c.padding, mt: c.marginTop, mb: c.marginBottom, gap: c.gap, lh: c.lineHeight, disp: c.display,
        op: c.opacity, cur: c.cursor, mw: c.maxWidth, ff: c.fontVariantNumeric,
      };
    };
    window.__view = () => [...document.querySelectorAll('main div.agri-view')].find((v) => v.innerText.includes('Aqronom tövsiyələri')) ?? null;
  });

/** Re-login after a reload when the login form shows (the session may not survive it). */
export async function relogin(p, email = LOGINS.sahib) {
  await wait(p, 1200);
  if (await p.locator('input[type=password]').count()) {
    await p.locator('input').first().fill(email);
    if (email !== LOGINS.sahib) await p.locator('input[type=password]').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await wait(p, 1500);
  }
}

/** Apply `fn(data)` (a function source string run in the page) to `agriUserData.v1`, reload, log in again. */
export async function inject(p, fnSrc, email = LOGINS.sahib) {
  const r = await p.evaluate((src) => {
    const d = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
    const out = new Function('d', src)(d);
    localStorage.setItem('agriUserData.v1', JSON.stringify(d));
    return out ?? null;
  }, fnSrc);
  await p.reload();
  await relogin(p, email);
  await defS(p);
  return r;
}

/** Tab `n` times from the element clicked first; each stop as tag + text / placeholder / aria-label, `in` = inside the view. */
export async function tabWalk(p, n = 14) {
  const out = [];
  for (let i = 0; i < n; i++) {
    await p.keyboard.press('Tab');
    out.push(await p.evaluate(() => {
      const a = document.activeElement;
      const v = window.__view?.();
      return `${v && v.contains(a) ? 'in' : 'out'} ${a.tagName.toLowerCase()} ${(a.innerText || a.placeholder || a.getAttribute('aria-label') || a.title || '').trim().slice(0, 40)}`;
    }));
  }
  return out;
}
