// Per file: check every row against the prototype rule (P:12180, P:12210, P:1664-1665):
//   no sort table && cost > 0  -> chip «yığım yoxdur», note «Xərc yığılır» (first, mt 0)
//   otherwise sortless kg      -> chip «sortsuz yığım»
//   «Diqqət» note iff sortless kg; «Xərc yığılır» note iff pool-only.
// Cost "0 ₼" (rounded) is treated as unknown (> 0 possible) and listed separately.
import { readFileSync, readdirSync } from 'node:fs';
const dir = process.argv[2];
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
for (const f of readdirSync(dir).filter((f) => /^(app|proto)-/.test(f) && (!only || only.test(f))).sort()) {
  const states = {};
  const bad = [];
  let n = 0;
  for (const line of readFileSync(`${dir}/${f}`, 'utf8').split('\n')) {
    const m = line.match(/^row \d+: (.*)$/);
    if (!m) continue;
    n++;
    const r = JSON.parse(m[1]);
    const name = r.cells[0];
    const cost = r.cells[3];
    const table = r.detail?.table;
    const notes = (r.detail?.notes ?? []).map((x) => x.t);
    const hasX = notes.some((t) => t.startsWith('Xərc yığılır'));
    const hasD = notes.some((t) => t.startsWith('Diqqət'));
    const chip = r.chip?.t ?? '';
    const zeroShown = /^0([,.]0+)?\s*₼$/u.test(cost.replace(/[  ]/g, ' '));
    const key = `${table ? 'sorts' : 'nosorts'}/${zeroShown ? 'cost0shown' : 'cost>0'}/${hasD ? 'sortless' : 'nosortless'}`;
    states[key] = (states[key] ?? 0) + 1;
    if (zeroShown && !table) { states[`  (${name}: chip «${chip}», notes ${notes.map((t) => t.slice(0, 6)).join('+') || '-'})`] = 1; continue; }
    const poolOnly = !table && !zeroShown;
    const want = poolOnly ? 'yığım yoxdur' : hasD ? 'sortsuz yığım' : '';
    if (chip !== want) bad.push(`${name}: chip «${chip}» want «${want}»`);
    if (hasX !== poolOnly) bad.push(`${name}: Xərc note ${hasX} want ${poolOnly}`);
    if (hasX && notes[0] !== notes.find((t) => t.startsWith('Xərc'))) bad.push(`${name}: Xərc note not first`);
  }
  console.log(`== ${f}: ${n} rows, ${bad.length} rule breaks ${JSON.stringify(states)}`);
  for (const b of bad) console.log('   ' + b);
}
