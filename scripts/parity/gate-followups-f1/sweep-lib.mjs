// Gate followups-f1 helpers: dump every visible text, placeholder, aria-label and option that carries a land word
// (kvartal / seksiya / parsel / blok / the free text given) with its box, so a screen can be read for literal words.
import { chromium, openApp, APP_URL } from '../proto.mjs';

export { chromium, openApp, APP_URL };
export const WORDS = 'kvartal|seksiya|parsel|blok|quarter|section';

/** Lines «text | WxH» for every visible own-text node, placeholder, aria-label, title and option matching `words`. */
export function sweep(p, root = 'body', words = WORDS) {
  return p.evaluate(
    ([root, words]) => {
      const re = new RegExp(words, 'i');
      const out = [];
      const seen = new Set();
      const box = (e) => {
        const r = e.getBoundingClientRect();
        return `${Math.round(r.width)}x${Math.round(r.height)}`;
      };
      const add = (kind, text, e) => {
        const t = String(text).replace(/\s+/g, ' ').trim();
        const key = `${kind}|${t}`;
        if (!t || !re.test(t) || seen.has(key)) return;
        seen.add(key);
        out.push(`${kind}: ${t.slice(0, 200)} | ${box(e)}`);
      };
      for (const scope of document.querySelectorAll(root)) {
        for (const e of scope.querySelectorAll('*')) {
          const visible = e.offsetParent !== null || getComputedStyle(e).position === 'fixed';
          if (e.tagName === 'OPTION') {
            add('option', e.textContent, e.parentElement);
            continue;
          }
          if (!visible) continue;
          const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('');
          if (re.test(own)) add('text', e.textContent, e);
          if (e.getAttribute('placeholder')) add('placeholder', e.getAttribute('placeholder'), e);
          if (e.getAttribute('aria-label')) add('aria', e.getAttribute('aria-label'), e);
          if (e.getAttribute('title')) add('title', e.getAttribute('title'), e);
        }
      }
      return out;
    },
    [root, words],
  );
}

export const overflow = (p) =>
  p.evaluate(() => `${document.documentElement.scrollWidth}/${innerWidth}`);

/** Pick an orchard in the header switcher by its visible name («Bütün bağlar» too). */
export async function pickFarm(p, name) {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(1300);
  // Round 1 fix re-run: under load the reads came after the fixed wait and the dump was empty.
  await p.waitForLoadState('networkidle').catch(() => {});
}

export const log = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v, null, 0)}`);
export const dump = async (p, tag, root) => {
  log(`== ${tag} (overflow ${await overflow(p)})`, '');
  for (const line of await sweep(p, root)) console.log(`  ${line}`);
};
