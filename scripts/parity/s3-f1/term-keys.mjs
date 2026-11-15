// Lists every az.json key whose text carries a literal «kvartal» / «seksiya» word, with the en text.
// Usage: node scripts/parity/s3-f1/term-keys.mjs [prefix]
import { readFileSync } from 'node:fs';
const az = JSON.parse(readFileSync('src/shared/i18n/locales/az.json', 'utf8'));
const en = JSON.parse(readFileSync('src/shared/i18n/locales/en.json', 'utf8'));
const prefix = process.argv[2] ?? '';
const get = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const out = [];
const walk = (o, p) => {
  for (const [k, v] of Object.entries(o)) {
    const key = p ? `${p}.${k}` : k;
    if (typeof v === 'string') {
      if (/kvartal|seksiya/i.test(v) && key.startsWith(prefix)) out.push({ key, az: v, en: get(en, key), term: /\{\{term\}\}|\{\{Term\}\}/.test(v) });
    } else walk(v, key);
  }
};
walk(az, '');
const byNs = {};
for (const r of out) { const ns = r.key.split('.').slice(0, 2).join('.'); byNs[ns] = (byNs[ns] ?? 0) + 1; }
console.log(JSON.stringify(byNs, null, 1));
for (const r of out) console.log(`${r.key}\t${r.az}\t|| ${r.en}`);
