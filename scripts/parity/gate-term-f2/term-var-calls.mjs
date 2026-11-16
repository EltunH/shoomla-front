// Gate term-f2: every i18n key whose az text holds a term variable ({{term}}, {{Term}}, {{TERM}}, {{term3}}, {{Term3}}):
// find its literal uses in src (not tests) and flag a call whose next 4 lines pass no term variables (it would render
// «{{term}}»). Dynamic keys (`${...}`) are listed by their stem for a manual read.
// Usage: node scripts/parity/gate-term-f2/term-var-calls.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const az = JSON.parse(readFileSync('src/shared/i18n/locales/az.json', 'utf8'));
const keys = [];
(function walk(o, p) {
  for (const [k, v] of Object.entries(o)) {
    const q = p ? `${p}.${k}` : k;
    if (typeof v === 'object') walk(v, q);
    else if (/\{\{(term|Term|TERM|term3|Term3)\}\}/.test(v)) keys.push(q.replace(/_(one|other)$/, ''));
  }
})(az, '');
const files = [];
(function list(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) list(path);
    else if (/\.tsx?$/.test(name) && !/\.test\./.test(name)) files.push(path);
  }
})('src');
const sources = files.filter((f) => !f.includes(`${join('src', 'test')}`) && !f.includes('mocks')).map((f) => [f, readFileSync(f, 'utf8').split('\n')]);
const unique = [...new Set(keys)];
let used = 0;
for (const key of unique) {
  const segs = key.split('.');
  const hits = [];
  for (const [f, lines] of sources) {
    lines.forEach((line, i) => {
      if (line.includes(`'${key}'`) || line.includes(`\`${key}\``)) hits.push([f, i, lines]);
    });
  }
  if (!hits.length) {
    // Dynamic or helper-built key: report the stem for a manual read.
    const stem = segs.slice(0, -1).join('.');
    console.log(`NO LITERAL USE ${key} (stem ${stem})`);
    continue;
  }
  used += 1;
  for (const [f, i, lines] of hits) {
    const window = lines.slice(i, i + 5).join(' ');
    if (!/[tT]erms?\b|termVars|TERM|\.\.\.term|BASE_TERMS|vars/.test(window)) console.log(`NO TERM VARS ${key} at ${f}:${i + 1}: ${lines[i].trim().slice(0, 120)}`);
  }
}
console.log(`keys ${unique.length}, with a literal use ${used}`);
