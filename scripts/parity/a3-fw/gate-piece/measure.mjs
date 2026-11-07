// Gate FW-04 helpers: read the «İŞƏ GÖRƏ ÖDƏNİŞ» block and the detail card with computed styles, on either side.
export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

/** The open detail card (prototype `.agri-modal-card` with «Bağla», app role=dialog): box, padding, children. */
export const readCard = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const card =
      [...document.querySelectorAll('[role="dialog"]')].filter(vis).at(-1) ??
      [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    if (!card) return null;
    const r = card.getBoundingClientRect();
    const c = getComputedStyle(card);
    const kids = [...card.children].filter(vis);
    const head = kids[0];
    const hb = head?.getBoundingClientRect();
    return {
      w: Math.round(r.width),
      h: Math.round(r.height),
      x: Math.round(r.x),
      pad: `${c.paddingTop} ${c.paddingRight} ${c.paddingBottom} ${c.paddingLeft}`,
      border: `${c.borderTopWidth} ${c.borderBottomWidth}`,
      radius: c.borderRadius,
      maxH: c.maxHeight,
      headBottom: hb ? Math.round(hb.bottom) : null,
      scrollW: card.scrollWidth,
      clientW: card.clientWidth,
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    };
  });

/** The piece block: header, box, every cell (k / v / sub with styles), split rows, total bar, finance line. */
export const readBlock = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const head = [...document.querySelectorAll('*')].find(
      (e) => vis(e) && e.children.length === 0 && e.innerText?.trim() === 'İŞƏ GÖRƏ ÖDƏNİŞ' && !e.closest('form'),
    );
    if (!head) return null;
    const box = head.nextElementSibling;
    const st = (e, props) => {
      if (!e) return null;
      const c = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      for (const k of props) o[k] = c[k];
      return o;
    };
    const T = ['fontSize', 'fontWeight', 'color'];
    const grid = box.firstElementChild;
    const cells = [...grid.children].filter(vis).map((cell) => {
      const parts = [...cell.children].filter(vis);
      return {
        box: st(cell, ['paddingTop', 'paddingLeft', 'boxShadow', 'backgroundColor']),
        parts: parts.map((e) => ({ t: e.innerText.trim().replace(/ /g, '⍽'), ...st(e, T) })),
      };
    });
    const middle = [...box.children].slice(1, -1).filter(vis);
    const split = middle[0]
      ? {
          wrap: st(middle[0], ['paddingTop', 'paddingLeft', 'paddingBottom', 'borderTopColor']),
          label: st(middle[0].firstElementChild, [...T, 'marginBottom']),
          rows: [...middle[0].children].slice(1).map((row) => ({
            row: st(row, ['paddingTop', 'borderTopColor', 'gap', 'flexWrap']),
            parts: [...row.children].map((e) => ({ t: e.innerText.trim().replace(/ /g, '⍽'), ...st(e, [...T, 'minWidth', 'textAlign']) })),
          })),
        }
      : null;
    const bar = box.lastElementChild;
    const barText = bar.firstElementChild;
    const fin = box.nextElementSibling;
    return {
      head: { t: head.innerText.trim(), ...st(head, [...T, 'letterSpacing', 'marginTop', 'marginBottom']) },
      box: st(box, ['borderTopColor', 'borderTopWidth', 'borderRadius', 'backgroundColor']),
      grid: st(grid, ['gridTemplateColumns', 'gap']),
      cells,
      split,
      bar: {
        ...st(bar, ['backgroundColor', 'borderTopColor', 'paddingTop', 'paddingLeft', 'flexWrap']),
        label: barText ? { t: barText.firstElementChild?.innerText.trim(), ...st(barText.firstElementChild, T) } : null,
        formula: barText ? { t: barText.lastElementChild?.innerText.trim().replace(/ /g, '⍽'), ...st(barText.lastElementChild, T) } : null,
        total: { t: bar.lastElementChild.innerText.trim().replace(/ /g, '⍽'), ...st(bar.lastElementChild, T) },
      },
      fin: fin && vis(fin) && /verildi|veriləcək/.test(fin.innerText) ? { t: fin.innerText.trim(), ...st(fin, [...T, 'marginTop']) } : null,
      next: fin && vis(fin) ? fin.innerText.trim().slice(0, 40) : null,
    };
  });

/** Compact view: header + each cell «k | v | sub», split «name | qty | amount», bar. */
export const brief = (b) =>
  b && {
    cells: b.cells.map((c) => c.parts.map((x) => x.t).join(' | ')),
    split: b.split?.rows.map((r) => r.parts.map((x) => x.t).join(' | ')) ?? null,
    bar: `${b.bar.label?.t} | ${b.bar.formula?.t} | ${b.bar.total.t}`,
    fin: b.fin?.t ?? null,
    boxW: b.box.w,
    gridCols: b.grid.gridTemplateColumns,
  };
