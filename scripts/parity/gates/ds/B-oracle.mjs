// Checker B: applies the 05.11 rules (change file C:133-138, C:193-215) to the tooltips the app printed and compares the
// bars / figures it printed; and checks `farmId=all` = the per-farm answers summed month by month.
// Usage: node scripts/parity/gates/ds/B-oracle.mjs <out file> <width>
import { readFileSync } from 'node:fs';

const [file, w] = process.argv.slice(2);
const mobile = Number(w) < 768;
const text = readFileSync(file, 'utf8');
const money = (s) => Number(s.replace(/[^\d,−-]/g, '').replace(',', '.').replace('−', '-'));
const ck = (v) => { const a = Math.abs(v), s0 = v < 0 ? '−' : ''; return a >= 1000 ? s0 + String(Math.round(a / 100) / 10).replace('.', ',') + 'k' : s0 + String(Math.round(a)); };
for (const line of text.split('\n')) {
  const m = /^(F .*?|B .*?) chart: (\{.*\})$/.exec(line);
  if (!m) continue;
  const d = JSON.parse(m[2]);
  if (d.error) { console.log(m[1], 'error', d.error); continue; }
  const curM = d.tips.filter((t) => t !== null).length;
  const agg = d.tips.map((t, i) => { const r = /: xərc (.+) · gəlir (.+)$/.exec(t ?? ''); return { m: i + 1, x: r ? money(r[1]) : 0, g: r ? money(r[2]) : 0 }; });
  const xmx = Math.max(1, ...agg.map((o) => o.x)), gmx = Math.max(1, ...agg.map((o) => o.g)), bmx = Math.max(xmx, gmx);
  const want = agg.map((o) => {
    const fut = o.m > curM;
    return `${fut || o.g <= 0.004 || (mobile && o.g < gmx) ? '' : ck(o.g)}/${fut || o.x <= 0.004 || (mobile && o.x < xmx) ? '' : ck(o.x)}/${fut ? 2 : o.g > 0.004 ? Math.max(2, Math.round((o.g / bmx) * 58)) : 0}/${fut ? 2 : Math.max(2, Math.round((o.x / bmx) * 58))}`;
  });
  const got = d.bars.split(' ');
  const diff = got.map((g, i) => (g === want[i] ? null : `${i + 1}: app ${g} want ${want[i]}`)).filter(Boolean);
  let cg = 0, cx = 0;
  agg.slice(0, curM).forEach((o) => { cg += o.g; cx += o.x; });
  const top = Math.max(cg, cx);
  const raw = Math.max(1, top) / 3, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((q) => raw / p <= q) * p;
  const ticks = top > 0 ? [0, 1, 2, 3].map((i) => `${i ? ck(i * step) : '0'}@${i === 0 ? '0%' : ''}`) : ['0@0%'];
  console.log(`${m[1]} | oracle diff ${JSON.stringify(diff)} | legend want ${ck(cg)}/${ck(cx)} got ${d.legend.map((l) => l.split('\n')[1].split(' ')[0]).join('/')} | ticks want ${ticks.map((t) => t.split('@')[0]).join(',')} got ${d.ticks.map((t) => t.split('@')[0]).join(',')} | labels700 ${d.labels.split(' | ').filter((l) => l.includes('/700')).map((l) => l.split(' ')[0])}`);
}
// sahib@ «Bütün bağlar» vs Quba + Şamaxı, month by month from the tooltips.
const tipsOf = (farm) => {
  const line = text.split('\n').find((l) => l.startsWith(`F sahib@shoomla.az ${farm} chart: `));
  if (!line) return null;
  return JSON.parse(line.slice(line.indexOf('{'))).tips.map((t) => { const r = /: xərc (.+) · gəlir (.+)$/.exec(t ?? ''); return r ? [money(r[1]), money(r[2])] : null; });
};
const [q, s, a] = ['Quba Bağı', 'Şamaxı Bağı', 'Bütün bağlar'].map(tipsOf);
if (q && s && a) console.log('Bütün = Quba + Şamaxı, months differing:', JSON.stringify(a.map((v, i) => (v && (Math.abs(v[0] - q[i][0] - s[i][0]) > 0.001 || Math.abs(v[1] - q[i][1] - s[i][1]) > 0.001) ? i + 1 : null)).filter(Boolean)));
