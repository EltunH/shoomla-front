// Gate CF1 round 1 (checker): shared runner. Measures a confirm with the probe of `scripts/parity/cf/cf-lib.mjs`
// (read, not changed), plus the body parts' boxes; then Escape, and (re-opened when Escape closed it) an outside click,
// each with the focus after close; a confirm that stays open is closed by its cancel button. Never clicks a confirm.
import { measure, show, wait, step } from '../../cf/cf-lib.mjs';

export { show, wait, step };
export const btn = (p, re) => p.locator('button:visible').filter({ hasText: re });
export const dialog = (p) => p.locator('[role="dialog"]').last();
const CANCEL = /^(İmtina|Ləğv et|Geri|Bağla|Cancel)$/;

export const top = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    return d ? (d.querySelector('h2')?.innerText ?? d.innerText.split('\n')[0]).trim().slice(0, 60) : false;
  });
export const act = (p) =>
  p.evaluate(() => {
    const a = document.activeElement;
    return !a || a === document.body
      ? 'body'
      : `${a.tagName} «${(a.innerText || a.getAttribute('aria-label') || a.title || '').trim().slice(0, 40)}»`;
  });
/** Boxes of every direct child of the confirm's body and their children (to explain a height). */
const parts = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    if (!d) return null;
    const r = (e) => {
      const b = e.getBoundingClientRect();
      const lh = e.tagName === 'TEXTAREA' ? ` lh ${getComputedStyle(e).lineHeight} rows ${e.rows}` : '';
      return `${e.tagName.toLowerCase()}${lh} ${Math.round(b.width * 10) / 10}x${Math.round(b.height * 10) / 10}@${Math.round(b.top * 10) / 10} «${(e.innerText || e.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 40)}»`;
    };
    return [...d.children].map((k) => ({ part: r(k), kids: [...k.querySelectorAll(':scope > * > *, :scope > *')].slice(0, 8).map(r) }));
  });

/**
 * `open(p)` opens the confirm; `again(p)` re-opens it after a close (default `open`). Logs frame, Escape, outside
 * click and focus. `opts.parts` also logs the body parts.
 */
export async function gate(p, tag, open, again = open, opts = {}) {
  await open(p);
  await dialog(p).waitFor({ timeout: 6000 });
  await wait(p, 600);
  const title = await top(p);
  show(`${tag} frame`, await measure(p));
  if (opts.parts) show(`${tag} parts`, await parts(p));
  await p.keyboard.press('Escape');
  await wait(p, 500);
  const escOpen = (await top(p)) === title;
  show(`${tag} Escape`, escOpen ? 'stays open' : `closes; focus ${await act(p)}; top now ${await top(p)}`);
  if (!escOpen) {
    await again(p);
    await dialog(p).waitFor({ timeout: 6000 });
    await wait(p, 500);
    if ((await top(p)) !== title) return show(`${tag} reopen`, `FAILED, top ${await top(p)}`);
  }
  await p.mouse.click(4, 4);
  await wait(p, 500);
  const outOpen = (await top(p)) === title;
  show(`${tag} outside click`, outOpen ? 'stays open' : `closes; focus ${await act(p)}; top now ${await top(p)}`);
  if (!outOpen) return;
  const b = dialog(p).locator('button').filter({ hasText: CANCEL });
  const name = (await b.count()) ? await b.first().innerText() : null;
  if (name) await b.first().click();
  await wait(p, 500);
  show(`${tag} cancel`, { button: name, topAfter: await top(p), focus: await act(p) });
}
