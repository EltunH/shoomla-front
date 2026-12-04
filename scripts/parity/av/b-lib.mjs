// AV part B (live pass over «not verified» audit rows, finance): shared probes for b-proto.mjs and b-app.mjs.
// Read only: nothing is saved on either side. Prototype with the owner data (SHOOMLA_OWNER_DATA), app on the mock (5173).
export { openFin, finTab, finFarm, LOGINS } from '../fin-a/lib.mjs';
export { openApp } from '../proto.mjs';
export { launch } from '../gates/bg5/lock.mjs';

export const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
export const wait = (p, ms = 500) => p.waitForTimeout(ms);
export const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};

/** Top-most card: the app's [role=dialog] or the prototype's last visible `.agri-modal-card`. */
export const card = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.getBoundingClientRect().width > 0;
    const c =
      [...document.querySelectorAll('[role="dialog"]')].filter(vis).at(-1) ??
      [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    if (!c) return null;
    const r = c.getBoundingClientRect();
    const cs = getComputedStyle(c);
    const bx = (e) => {
      const b = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      return `${Math.round(b.width * 10) / 10}x${Math.round(b.height * 10) / 10} ${s.fontSize}/${s.fontWeight} pad ${s.padding}`;
    };
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      padding: cs.padding,
      maxHeight: cs.maxHeight,
      maxPx: Math.round(parseFloat(cs.maxHeight)) || cs.maxHeight,
      overflowY: cs.overflowY,
      text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 60),
      buttons: [...c.querySelectorAll('button')].filter(vis).map((b) => `«${(b.innerText.trim() || b.getAttribute('aria-label') || b.title).slice(0, 40)}» ${bx(b)}`),
    };
  });

/** Elements whose own text matches `src` (regex source): tag, text, box, styles. */
export const styleOf = (p, src, props = ['fontSize', 'fontWeight', 'color', 'padding']) =>
  p.evaluate(
    ({ src, props }) => {
      const re = new RegExp(src);
      return [...document.querySelectorAll('body *')]
        .filter((e) => e.getBoundingClientRect().width > 0 && re.test((e.innerText || '').trim()) && ![...e.children].some((c) => re.test((c.innerText || '').trim())))
        .slice(0, 6)
        .map((e) => {
          const c = getComputedStyle(e);
          const r = e.getBoundingClientRect();
          return [e.tagName, (e.innerText || '').trim().slice(0, 80), `${Math.round(r.width * 10) / 10}x${Math.round(r.height * 10) / 10}`, ...props.map((k) => c[k])];
        });
    },
    { src, props },
  );

/** Options of every visible select inside the top card / drawer (or the page). */
export const selects = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('select')]
      .filter((s) => s.getBoundingClientRect().width > 0)
      .map((s) => `[${s.getAttribute('aria-label') || s.previousElementSibling?.innerText || ''}] ${s.value} | ${[...s.options].map((o) => o.text).join(' / ')}`.slice(0, 900)),
  );

/** Visible text lines of the page. */
export const lines = (p, n = 80) =>
  p.evaluate((n) => document.body.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n), n);
