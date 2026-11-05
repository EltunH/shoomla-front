// A3-PD D3 gate round 1: shared probes for the «Cərgələr» block and the strip (both sides).
import { drawerOf } from '../h.mjs';

export const d = (p, side) => drawerOf(p, side);

/** Fill range i (undefined = leave the field). */
export async function fill(p, side, i, from, to, tpr) {
  const root = d(p, side);
  if (from !== undefined) await root.getByPlaceholder('başlanğıc').nth(i).fill(from);
  if (to !== undefined) await root.getByPlaceholder('son').nth(i).fill(to);
  if (tpr !== undefined) await root.locator('[title^="Hər cərgədə ağac sayı"]').nth(i).fill(tpr);
  await p.waitForTimeout(800);
}

export const clickBtn = async (p, side, re, nth = 0) => {
  await d(p, side).getByRole('button', { name: re }).nth(nth).click();
  await p.waitForTimeout(400);
};

/** Pick an option of the range picker of range-line `k` (0-based among the visible range pickers). */
export async function pickRange(p, side, k, label) {
  // The base sort picker is the first «sort axtar…»; range pickers follow.
  await d(p, side).getByPlaceholder('sort axtar…').nth(k + 1).click();
  await p.waitForTimeout(300);
  const opt =
    side === 'app'
      ? p.getByRole('option', { name: label, exact: true })
      : p.locator('[data-selbox] > div > div').getByText(label, { exact: true });
  await opt.first().click();
  await p.waitForTimeout(500);
}

/** Compact state: per line values, placeholders, warn, toggle, diff values; strip; errors; save button. */
export const state = (p, side) =>
  d(p, side).evaluate((root) => {
    const vis = (e) => e && e.offsetParent !== null;
    const froms = [...root.querySelectorAll('input')].filter((i) => vis(i) && i.placeholder === 'başlanğıc');
    const lines = froms.map((from) => {
      const line = from.parentElement;
      const block = line.parentElement;
      const ins = [...line.querySelectorAll('input')];
      const [, to, tpr] = ins;
      const bad = (i) => (getComputedStyle(i).borderTopColor === 'rgb(252, 165, 165)' ? '!' : '');
      const warn = [...block.querySelectorAll('span, p')].filter((s) => vis(s) && s.children.length === 0 && s.innerText.trim()).map((s) => s.innerText.trim()).filter((t) => !/fərqləndir/.test(t));
      const toggle = [...block.querySelectorAll('button')].find((b) => vis(b) && /fərqləndir/.test(b.innerText));
      const diff = [...block.querySelectorAll('input')].filter((i) => vis(i) && !ins.includes(i)).map((i) => `${i.placeholder || i.type}=${i.value}`);
      const amber = getComputedStyle(tpr).borderTopColor === 'rgb(245, 158, 11)' ? 'amber' : '';
      return `${from.value}${bad(from)}–${to.value}${bad(to)}·${tpr.value}[${tpr.placeholder}${amber ? ' amber' : ''}] trash=${[...line.querySelectorAll('button')].filter(vis).length} ${toggle ? toggle.innerText.trim() : ''} ${diff.join(',')} ${warn.length ? 'MSG:' + warn.join(' / ') : ''}`.trim();
    });
    const axis = [...root.querySelectorAll('div, p')].findLast((x) => vis(x) && /^cərgə 1\s*cərgə \d+$/.test(x.innerText.trim()));
    const bar = axis?.previousElementSibling;
    const hex = (c) => '#' + c.match(/\d+/g).slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join('');
    const segs = bar ? [...bar.children].map((s) => `${(s.title || '').replace('cərgə ', '')} ${hex(getComputedStyle(s).backgroundColor)}`) : null;
    const save = [...document.querySelectorAll('button')].find((x) => vis(x) && /^(Əkməni yarat|Yadda saxla)$/.test(x.innerText.trim()));
    const alerts = [...root.querySelectorAll('[role=alert], div')].filter((x) => vis(x) && /^(Cərgə .*|.*ziddiyyətli.*)$/s.test(x.innerText.trim()) && x.children.length <= 3).map((x) => x.innerText.trim().slice(0, 140));
    return { label: [...root.querySelectorAll('label, legend')].find((l) => vis(l) && l.innerText.trim().startsWith('Cərgələr'))?.innerText.trim(), lines, segs: segs?.join(' | '), axis: axis?.innerText.replace(/\s+/g, ' '), save: save ? `${save.innerText.trim()} ${getComputedStyle(save).backgroundColor} dis=${save.disabled}` : null, alerts: [...new Set(alerts)] };
  });

export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
