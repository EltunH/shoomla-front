// Gate FW-04: condense proto.mjs / app.mjs output (block lines to positions) from stdin.
let s = '';
process.stdin.on('data', (d) => (s += d)).on('end', () => {
  for (const l of s.split('\n')) {
    if (!l) continue;
    if (l.includes(' block:')) {
      const o = JSON.parse(l.slice(l.indexOf('{')));
      console.log(l.slice(0, l.indexOf(':')), JSON.stringify({ head: o.head.y, box: [o.box.w, o.box.h], cells: o.grid.gridTemplateColumns, cell0: o.cell0.parts.map((p) => [p.y, p.h]), bar: { h: o.bar.h, lab: [o.bar.label.y, o.bar.label.w], form: [o.bar.formula.y], tot: [o.bar.total.x, o.bar.total.y, o.bar.total.w, o.bar.total.h] }, split: o.split && { label: [o.split.label.y, o.split.label.marginBottom], rows: o.split.rows.map((r) => r.parts.map((p) => [p.x, p.y, p.w])) }, fin: o.fin && [o.fin.y, o.fin.h] }));
    } else if (!l.includes(' text:')) console.log(l);
  }
});
