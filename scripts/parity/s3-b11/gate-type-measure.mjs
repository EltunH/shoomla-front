// Gate S3 B11e2a (round 1): shared geometry probe of the tara type form, run in the page. Every label, field, text line
// and button of the top card with its box relative to the card, font, colours, padding and radius.
// Used by gate-type-proto.mjs and gate-type-app.mjs (import only, no CLI).
export const measure = (page, rootSel) =>
  page.evaluate((rootSel) => {
    const roots = [...document.querySelectorAll(rootSel)];
    const c = roots.at(-1);
    if (!c) return null;
    const cr = c.getBoundingClientRect();
    const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.x - cr.x)},${Math.round(r.y - cr.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    const font = (e) => {
      const s = getComputedStyle(e);
      return `${s.fontSize}/${s.fontWeight} ${s.color} lh ${s.lineHeight}`;
    };
    const frame = (e) => {
      const s = getComputedStyle(e);
      return `bg ${s.backgroundColor} bd ${s.borderTopWidth} ${s.borderTopColor} pad ${s.padding} rad ${s.borderRadius} cur ${s.cursor}`;
    };
    const cs = getComputedStyle(c);
    const out = {
      card: `${Math.round(cr.x)},${Math.round(cr.y)} ${Math.round(cr.width)}x${Math.round(cr.height)} pad ${cs.padding} bt ${cs.borderTopWidth} rad ${cs.borderRadius}`,
      labels: [...c.querySelectorAll('label')].filter(vis).map((l) => `${l.innerText.trim().replace(/\s+/g, ' ')} | ${box(l)} | ${font(l)}`),
      fields: [...c.querySelectorAll('input, select')].filter(vis).map((i) => `${i.tagName} ${i.type || ''} ph «${i.placeholder || ''}» val «${i.value}» | ${box(i)} | ${font(i)} | ${frame(i)}`),
      texts: [],
      buttons: [...c.querySelectorAll('button')].filter(vis).map((b) => `${(b.innerText.trim() || b.title || b.getAttribute('aria-label') || '').slice(0, 30)} | ${box(b)} | ${font(b)} | ${frame(b)} | dis ${b.disabled}`),
    };
    // Leaf text nodes: the title, the warning lines, the hint, the similar text.
    const walker = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent.trim();
      if (!t) continue;
      const e = n.parentElement;
      if (seen.has(e) || !vis(e) || /^(LABEL|BUTTON|OPTION|SELECT|SPAN)$/.test(e.tagName) && e.closest('label, button, select')) continue;
      if (e.closest('label') || e.closest('button') || e.closest('select')) continue;
      seen.add(e);
      out.texts.push(`${t.slice(0, 50)} | ${box(e)} | ${font(e)} | m ${getComputedStyle(e).margin}`);
    }
    const icon = c.querySelector('svg');
    if (icon) {
      const holder = icon.parentElement;
      out.icon = `${box(holder)} bg ${getComputedStyle(holder).backgroundColor} rad ${getComputedStyle(holder).borderRadius} svg ${Math.round(icon.getBoundingClientRect().width)} ${getComputedStyle(icon).color}`;
    }
    return out;
  }, rootSel);
