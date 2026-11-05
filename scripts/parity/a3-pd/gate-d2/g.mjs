// A3-PD D2 gate round 1: shared probes for the «Canlı hesablama» box (both sides).
import { drawerOf } from '../h.mjs';

/** Figures, stock line and status chip of the calc box, as text. */
export const calcText = (p, side) =>
  drawerOf(p, side).evaluate((root) => {
    const heads = [...root.querySelectorAll('div, p, h3')].filter((e) => e.innerText?.trim().startsWith('Canlı hesablama'));
    const head = heads.find((e) => e.querySelector(':scope > svg')) ?? heads.at(-1);
    if (!head) return null;
    const box = head.parentElement;
    const cells = [...box.querySelectorAll('div, dt')]
      .filter((e) => /^(Seçilən cərgə|Ağac|Sahə)$/.test(e.innerText?.trim()))
      .map((label) => label.nextElementSibling?.innerText.trim());
    const stockLabel = [...box.querySelectorAll('span')].find((e) => /^Anbarda ting/.test(e.innerText?.trim()));
    const status = [...box.querySelectorAll('span')].find(
      (e) => e.children.length === 0 && /Anbardan çıxış yoxdur|Anbarda kifayət edir|Çatmır/.test(e.innerText),
    );
    return `${cells.join(' / ')} | ${stockLabel ? stockLabel.innerText.trim() + '=' + stockLabel.nextElementSibling?.innerText.trim() : 'no stock'} | ${status?.innerText.trim() ?? 'no status'}`;
  });

/** Sample calcText every `step` ms for `ms`, return the distinct states with the first time seen. */
export async function sample(p, side, ms = 1600, step = 40) {
  const seen = [];
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await calcText(p, side);
    if (seen.at(-1)?.s !== s) seen.push({ t: Date.now() - t0, s });
    await p.waitForTimeout(step);
  }
  return seen;
}

export const typeRange = async (p, side, from, to, tpr) => {
  const d = drawerOf(p, side);
  await d.getByPlaceholder('başlanğıc').first().fill(from);
  await d.getByPlaceholder('son').first().fill(to);
  if (tpr !== undefined) await d.locator('[title^="Hər cərgədə ağac sayı"]').first().fill(tpr);
};

export const card = (p, side, name) =>
  drawerOf(p, side).getByRole('button', { name: new RegExp(`^${name}`) }).first();
