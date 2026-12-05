// AV part A (live measurement of «not verified» audit rows): shared helpers. Logs go to the console and to
// `scripts/parity/av/out/a-<id>.txt` (written by `save`). Read only: nothing is saved on either side.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from '../gates/bg5/lock.mjs';
import { openApp } from '../proto.mjs';
import { openAs, LOGINS } from '../s3-lf/lf-lib.mjs';
import { openFin, finTab } from '../fin-a/lib.mjs';

export { launch, openApp, openAs, LOGINS, openFin, finTab };
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
const lines = [];
export const show = (tag, v) => {
  const s = `${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`;
  lines.push(s);
  console.log(s);
};
export const wait = (p, ms = 400) => p.waitForTimeout(ms);
export const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
export function save(id) {
  mkdirSync(OUT, { recursive: true });
  // AV_OUT names a build run's file (e.g. `av1-before`), so the part A measurement files stay as measured.
  writeFileSync(join(OUT, `${process.env.AV_OUT ?? 'a'}-${id}.txt`), `${lines.join('\n')}\n`);
}

/** In-page: box + computed style of an element. */
export const styleOf = (el) => {
  const r = el.getBoundingClientRect();
  const c = getComputedStyle(el);
  const px = (n) => Math.round(n * 10) / 10;
  return {
    tag: el.tagName.toLowerCase(),
    text: (el.textContent || el.getAttribute('placeholder') || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 60),
    box: `${px(r.width)}x${px(r.height)}@${px(r.left)},${px(r.top)}`,
    font: `${c.fontSize}/${c.fontWeight} ${c.color}`,
    pad: c.padding,
    radius: c.borderRadius,
    border: `${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor}`,
    bg: c.backgroundColor,
    pos: c.position,
  };
};
/** Evaluate `styleOf` on the outermost visible element whose own text is exactly `text` (scoped by css). */
export const probeText = (p, texts, scope = 'body') =>
  p.evaluate(
    ({ texts, scope, src }) => {
      const styleOf = new Function(`return (${src})`)();
      const root = document.querySelector(scope) ?? document.body;
      const vis = (e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      return texts.map((t) => {
        const hits = [...root.querySelectorAll('*')].filter((e) => vis(e) && e.textContent.trim() === t);
        if (!hits.length) return { text: t, found: false };
        // outermost element whose text is exactly t
        let el = hits.find((e) => !(e.parentElement && e.parentElement.textContent.trim() === t)) ?? hits[0];
        return styleOf(el);
      });
    },
    { texts, scope, src: styleOf.toString() },
  );
