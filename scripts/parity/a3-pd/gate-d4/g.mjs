// A3-PD D4 gate round 1: shared probes for the pre-save banners (both sides).
import { drawerOf } from '../h.mjs';

export const d = (p, side) => drawerOf(p, side);

/** Every banner between the strip and «Əkim tarixi»: tone, icon, text, bold leaves; `full` adds box metrics. */
export const banners = (p, side, full = false) =>
  d(p, side).evaluate((root, full) => {
    const vis = (e) => e && e.offsetParent !== null;
    const boxes = [...root.querySelectorAll('div')].filter((e) => {
      if (!vis(e)) return false;
      const c = getComputedStyle(e);
      return /^(rgb\(255, 251, 235\)|rgb\(254, 242, 242\)|rgb\(240, 253, 244\)|rgb\(239, 246, 255\))$/.test(c.backgroundColor) && c.borderTopWidth !== '0px' && e.querySelector(':scope > svg');
    });
    return boxes.map((b) => {
      const svg = b.querySelector(':scope > svg');
      const icon = svg.getAttribute('class')?.match(/lucide-([\w-]+)/)?.[1] ?? svg.getAttribute('data-lucide');
      const out = { icon, text: b.innerText.replace(/\s+/g, ' ').trim() };
      if (full) {
        const r = b.getBoundingClientRect();
        const s = svg.getBoundingClientRect();
        const c = getComputedStyle(b);
        const bolds = [...b.querySelectorAll('b, strong, div, p, span')].filter((x) => Number(getComputedStyle(x).fontWeight) >= 700 && ![...x.children].some((k) => Number(getComputedStyle(k).fontWeight) >= 700));
        out.box = `x${Math.round(r.x)} w${Math.round(r.width)} h${Math.round(r.height)} gap${c.columnGap} r${c.borderTopLeftRadius} p${c.paddingTop}/${c.paddingLeft} border${c.borderTopWidth} ${c.borderTopColor} bg ${c.backgroundColor}`;
        out.svg = `${Math.round(s.width)}x${Math.round(s.height)} dy${Math.round((s.y - r.y) * 10) / 10} ${getComputedStyle(svg).color}`;
        const leaf = [...b.querySelectorAll('div, p, span')].find((x) => x.innerText.trim() && !x.querySelector('div, p'));
        if (leaf) {
          const lc = getComputedStyle(leaf);
          out.font = `${lc.fontSize}/${lc.lineHeight} ${lc.color} w${lc.fontWeight}`;
        }
        out.bold = bolds.map((x) => x.innerText.trim().slice(0, 40));
        // the order position relative to «Əkim tarixi»
        const date = [...root.querySelectorAll('label')].find((l) => l.innerText.trim().startsWith('Əkim tarixi'));
        out.aboveDate = date ? !!(b.compareDocumentPosition(date) & Node.DOCUMENT_POSITION_FOLLOWING) : null;
      }
      return out;
    });
  }, full);

/** Fill range i (undefined = leave the field). */
export async function fill(p, side, i, from, to, tpr) {
  const root = d(p, side);
  if (from !== undefined) await root.getByPlaceholder('başlanğıc').nth(i).fill(from);
  if (to !== undefined) await root.getByPlaceholder('son').nth(i).fill(to);
  if (tpr !== undefined) await root.locator('[title^="Hər cərgədə ağac sayı"]').nth(i).fill(tpr);
  await p.waitForTimeout(900);
}

export const scope = async (p, side, index) => {
  await d(p, side).locator('select').filter({ hasText: 'Bütün cərgə boyu' }).selectOption({ index });
  await p.waitForTimeout(900);
};

export const addRange = async (p, side) => {
  await d(p, side).getByRole('button', { name: /İnterval əlavə et/ }).click();
  await p.waitForTimeout(300);
};

/** Pick an option of the range picker of range-line `k`. */
export async function pickRange(p, side, k, label) {
  await d(p, side).getByPlaceholder('sort axtar…').nth(k + 1).click();
  await p.waitForTimeout(300);
  const opt =
    side === 'app'
      ? p.getByRole('option', { name: label, exact: true })
      : p.locator('[data-selbox] > div > div').getByText(label, { exact: true });
  await opt.first().click();
  await p.waitForTimeout(700);
}

export const short = (list) => list.map((b) => `[${b.icon}] ${b.text}`);
export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
