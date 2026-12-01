// Gate BG3 checker C: prints the openapi request shapes (query params, body keys, required) of the plantings and
// seasons operations the BW8f inventory names, so the wire captured by C-app-*.mjs can be compared against them.
// Usage: node scripts/parity/gates/bg3/C/C-openapi.mjs > scripts/parity/gates/bg3/C/out/C-openapi.txt
import { readFileSync } from 'node:fs';

const api = JSON.parse(readFileSync(new URL('../../../../../api/openapi.json', import.meta.url), 'utf8'));
const ref = (r) => r.split('/').slice(1).reduce((o, k) => o[k], api);
const resolve = (s) => (s?.$ref ? resolve(ref(s.$ref)) : s);
const describe = (schema) => {
  const s = resolve(schema);
  if (!s?.properties) return JSON.stringify(s);
  const req = new Set(s.required ?? []);
  return Object.entries(s.properties)
    .map(([k, v]) => {
      const p = resolve(v);
      const nullable = p.nullable || (p.type === 'array' ? '' : (p.oneOf ?? p.anyOf ?? []).some((x) => x.type === 'null'));
      const items = p.type === 'array' && p.items ? `[${describe(p.items)}]` : '';
      return `${k}${req.has(k) ? '*' : '?'}${nullable ? ' nullable' : ''}${items}`;
    })
    .join(', ');
};
for (const [path, ops] of Object.entries(api.paths)) {
  if (!/\/v1\/(plantings|seasons)/.test(path)) continue;
  for (const [method, op] of Object.entries(ops)) {
    const query = (op.parameters ?? []).filter((p) => p.in === 'query').map((p) => `${p.name}${p.required ? '*' : ''}`);
    const body = op.requestBody?.content?.['application/json']?.schema;
    const ok = Object.entries(op.responses ?? {}).map(([code, r]) => {
      const s = r.content?.['application/json']?.schema;
      return `${code}${s?.$ref ? ' ' + s.$ref.split('/').pop() : ''}`;
    });
    console.log(`${method.toUpperCase()} ${path}\n  query: ${query.join(', ')}\n  body: ${body ? describe(body) : '-'}\n  answers: ${ok.join('; ')}`);
  }
}
