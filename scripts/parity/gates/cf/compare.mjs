// Gate CF1: side by side frame fields of the prototype and the app outputs (same tag, or a mapped tag).
// Usage: node scripts/parity/gates/cf/compare.mjs <proto.txt> <app.txt> [<app2.txt> ...]
import { readFileSync } from 'node:fs';

const frames = (file) => {
  const out = {};
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^(.+?) frame: (\{.*\})\s*$/);
    if (m) out[m[1]] = JSON.parse(m[2]);
  }
  return out;
};
const [protoFile, ...appFiles] = process.argv.slice(2);
const P = frames(protoFile);
const A = Object.assign({}, ...appFiles.map(frames));
const MAP = { REG: 'PARTY', LAKE: 'LAKE DELETE #0' };
const pick = (f) =>
  f && {
    overlay: f.overlay,
    card: f.card.split('@')[0],
    style: f.cardStyle.replace(/shadow (rgba\(0, 0, 0, 0\) 0px 0px 0px 0px, )+/, 'shadow '),
    children: f.children,
    header: f.header?.replace(/@[\d.,]+/, ''),
    tile: f.tile.replace(/@[\d.,]+/g, ''),
    title: f.title && `${f.title.font} h ${f.title.box.split('@')[0].split('x')[1]}`,
    body: f.body.map((b) => b.font).join(' | '),
    buttons: f.buttons.map((b) => `${b.text} ${b.box.split('@')[0]} ${b.bg} ${b.padding} ${b.radius}`).join(' | '),
    footer: f.footer?.replace(/^[\d.x]+@[\d.,]+ /, ''),
  };
for (const tag of Object.keys(P)) {
  const a = pick(A[MAP[tag] ?? tag]);
  const p = pick(P[tag]);
  console.log(`== ${tag}`);
  for (const k of Object.keys(p)) {
    const same = a && String(a[k]) === String(p[k]);
    console.log(`  ${same ? 'same' : 'DIFF'} ${k}: P ${p[k]}${same ? '' : `\n         A ${a ? a[k] : '-'}`}`);
  }
}
