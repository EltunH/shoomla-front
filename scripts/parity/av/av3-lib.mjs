// AV3 probes shared by av3-proto.mjs and av3-app.mjs (run inside the page with `page.evaluate`).

/** «Sezonları idarə et»: the control, its icon and text boxes, the gap (Y-11). */
export const seasonParts = () => {
  const el = [...document.querySelectorAll('a, button')].find(
    (e) => e.innerText.trim() === 'Sezonları idarə et' && e.getBoundingClientRect().width > 0,
  );
  if (!el) return null;
  const box = (e) => {
    const b = e.getBoundingClientRect();
    return `${Math.round(b.x * 10) / 10},${Math.round(b.y * 10) / 10} ${Math.round(b.width * 10) / 10}x${Math.round(b.height * 10) / 10}`;
  };
  const icon = el.querySelector('svg, i');
  const range = document.createRange();
  const text = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
  if (text) range.selectNodeContents(text);
  const s = getComputedStyle(el);
  return {
    el: `${el.tagName} ${box(el)} gap ${s.columnGap} lh ${s.lineHeight} radius ${s.borderRadius} border ${s.borderColor}`,
    icon: icon ? `${box(icon)} ${getComputedStyle(icon).color}` : null,
    text: text ? box(range) : null,
  };
};
