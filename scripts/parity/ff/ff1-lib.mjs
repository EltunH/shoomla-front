// FF1 own live run: in-page measures shared by the prototype and the app scripts, so the lines compare one to one.
// Nothing here writes a repo file.

/**
 * The payables row whose name (the name element's first text node) equals `name`, optionally with a sub line matching
 * `subRe`: row box / padding / border, the name, the sub line, its first chip, the amount, the row's buttons and its
 * position among the sibling rows. Run with `page.evaluate(rowMeasure, { name, subRe })`.
 */
export const rowMeasure = ({ name, subRe }) => {
  const root = document.querySelector('main') ?? document.body;
  // The element's own text: its text nodes, plus the prototype's interpolation span (`span.sc-interp`).
  const ownText = (el) =>
    [...el.childNodes]
      .filter((n) => n.nodeType === 3 || n.classList?.contains('sc-interp'))
      .map((n) => n.textContent)
      .join('')
      .trim();
  const st = (el) => {
    if (!el) return null;
    const c = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return `${Math.round(r.width)}x${Math.round(r.height)} fs ${c.fontSize} fw ${c.fontWeight} col ${c.color} lh ${c.lineHeight} mt ${c.marginTop}`;
  };
  const candidates = [...root.querySelectorAll('div')].filter((el) => {
    const own = ownText(el);
    if (own !== name) return false;
    const row = el.parentElement?.parentElement;
    if (!row || !/₼/.test(row.innerText)) return false;
    const sub = el.nextElementSibling;
    if (!sub) return false;
    return subRe ? new RegExp(subRe).test(sub.innerText) : true;
  });
  const nameEl = candidates.at(-1);
  if (!nameEl) return { found: false, candidates: 0 };
  const row = nameEl.parentElement.parentElement;
  const sub = nameEl.nextElementSibling;
  const chip = sub.firstElementChild;
  const amount = row.children[1];
  const rc = getComputedStyle(row);
  const rr = row.getBoundingClientRect();
  const cc = chip ? getComputedStyle(chip) : null;
  const siblings = [...row.parentElement.children].filter((el) => /₼/.test(el.innerText));
  return {
    found: true,
    candidates: candidates.length,
    row: `${Math.round(rr.width)}x${Math.round(rr.height)} pad ${rc.padding} gap ${rc.gap} bt ${rc.borderTopWidth} ${rc.borderTopStyle} ${rc.borderTopColor} align ${rc.alignItems}`,
    name: `${name} | ${st(nameEl)}`,
    sub: `${sub.innerText.replace(/\n/g, ' | ')} | ${st(sub)} gap ${getComputedStyle(sub).gap}`,
    chip: chip
      ? `${chip.innerText.trim()} | fs ${cc.fontSize} fw ${cc.fontWeight} col ${cc.color} bg ${cc.backgroundColor} bd ${cc.borderTopWidth} ${cc.borderTopColor} r ${cc.borderTopLeftRadius} pad ${cc.padding}`
      : null,
    amount: amount ? `${amount.innerText.trim()} | ${st(amount)}` : null,
    buttons: [...row.querySelectorAll('button')].map((b) => b.innerText.trim() || b.title),
    position: `${siblings.indexOf(row) + 1} of ${siblings.length}`,
  };
};

/** The smallest element whose text holds `label` and an amount (the section card): its text. */
export const cardText = (label) => {
  const root = document.querySelector('main') ?? document.body;
  const hits = [...root.querySelectorAll('button, div, a')].filter(
    (el) => el.innerText?.includes(label) && /₼|—/.test(el.innerText.replace(label, '')) && el.innerText.length < 160,
  );
  hits.sort((a, b) => a.innerText.length - b.innerText.length);
  return hits[0]?.innerText.replace(/\s+/g, ' ').trim() ?? 'none';
};

/** Every row (name + sub + amount) of the payables list, in order: `page.evaluate(rowList, anchorName)`. */
export const rowList = (anchor) => {
  const root = document.querySelector('main') ?? document.body;
  const ownText = (el) =>
    [...el.childNodes]
      .filter((n) => n.nodeType === 3 || n.classList?.contains('sc-interp'))
      .map((n) => n.textContent)
      .join('')
      .trim();
  const nameEl = [...root.querySelectorAll('div')].find(
    (el) =>
      ownText(el) === anchor &&
      /₼/.test(el.parentElement?.parentElement?.innerText ?? ''),
  );
  if (!nameEl) return 'anchor not found';
  return [...nameEl.parentElement.parentElement.parentElement.children]
    .filter((el) => /₼/.test(el.innerText))
    .map((el) => el.innerText.replace(/\n/g, ' | '));
};
