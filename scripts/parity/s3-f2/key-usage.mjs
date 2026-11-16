// S3 F2 inventory helper: every az.json key with a literal «kvartal» / «seksiya» text and where src/ uses it.
// Full key match first; else the last two key segments (plural / dynamic keys). Usage: node scripts/parity/s3-f2/key-usage.mjs [prefix]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const az = JSON.parse(readFileSync('src/shared/i18n/locales/az.json', 'utf8'));
const prefix = process.argv[2] ?? '';
const keys = [];
const walk = (o, p) => { for (const [k, v] of Object.entries(o)) { const key = p ? `${p}.${k}` : k; if (typeof v === 'string') { if (/kvartal|seksiya/i.test(v) && key.startsWith(prefix)) keys.push(key); } else walk(v, key); } };
walk(az, '');
const files = [];
const scan = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) scan(p); else if (/\.(tsx?|mjs)$/.test(f) && !/\.test\./.test(f)) files.push(p); } };
scan('src');
const text = files.map((f) => [f, readFileSync(f, 'utf8').split('\n')]);
for (const key of keys) {
  const base = key.replace(/_(one|other)$/, '');
  const short = base.split('.').slice(-2).join('.');
  const hits = [];
  for (const [f, lines] of text) lines.forEach((l, i) => { if (l.includes(base) || l.includes(`'${short}`) || l.includes(`\`${short}`) || l.includes(`.${short}`)) hits.push(`${f.split(String.fromCharCode(92)).join('/')}:${i + 1}`); });
  console.log(`${key}\t${hits.slice(0, 4).join(' ') || 'NO-USE'}`);
}
