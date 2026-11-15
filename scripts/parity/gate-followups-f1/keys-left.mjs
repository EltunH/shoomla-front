// Gate followups-f1: list az.json keys that still carry a literal kvartal / seksiya word, by module prefix.
import { readFileSync } from 'node:fs';
const az = JSON.parse(readFileSync('src/shared/i18n/locales/az.json', 'utf8'));
const en = JSON.parse(readFileSync('src/shared/i18n/locales/en.json', 'utf8'));
const flat = (o, p = '', out = {}) => { for (const [k, v] of Object.entries(o)) { const key = p ? `${p}.${k}` : k; if (v && typeof v === 'object') flat(v, key, out); else out[key] = v; } return out; };
const A = flat(az), E = flat(en);
const re = /kvartal|seksiya/i;
const pre = process.argv.slice(2);
for (const [k, v] of Object.entries(A)) if (re.test(String(v)) && (!pre.length || pre.some((p) => k.startsWith(p)))) console.log(`${k}\t${v}\t|| en: ${E[k]}`);
// term vars present in az but not in en (or reverse)
const vars = (s) => [...String(s ?? '').matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort().join(',');
for (const k of Object.keys(A)) if (/\{\{(Term|term)/.test(String(A[k])) || /\{\{(Term|term)/.test(String(E[k] ?? ''))) { const a = new Set(vars(A[k]).split(',').map((x) => x.toLowerCase())); const e = new Set(vars(E[k]).split(',').map((x) => x.toLowerCase())); const d = [...a].filter((x) => !e.has(x)).concat([...e].filter((x) => !a.has(x))); if (d.length) console.log(`VARDIFF ${k}: az ${vars(A[k])} | en ${vars(E[k])}`); }
