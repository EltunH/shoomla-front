// BX4: the frontend's pending backend work, read from the code and checked by a script, not by eye.
// 1. Prints every entry of src/mocks/contractDrift.ts (op, key, kind, BR ids).
// 2. Checks each against api/openapi.json: a `route` entry must be absent there, a key entry must be undeclared on an
//    operation that exists (else the entry is stale and the backend has already done it).
// 3. Lists the routes the MSW handlers serve that openapi.json does not declare and contractDrift does not name.
// 4. Given a document path, checks that every entry is covered: one section of the document (text between two
//    headings) names the method and path and, for a key entry, the key in backticks.
// Usage: node scripts/backend-doc/pending-coverage.mjs [docs/backend/FINAL-2026-12.md]
// Exit code 1 when an entry is stale or not covered.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const { contractDrift } = await import(
  pathToFileURL(join(root, 'src/mocks/contractDrift.ts')).href
);
const openapiText = readFileSync(join(root, 'api/openapi.json'), 'utf8');
const openapi = JSON.parse(openapiText);

const norm = (path) => path.replace(/\{[^}\s]*\}|:[A-Za-z]\w*/g, '{}');

// The contract guard matches these real routes to a templated openapi path, so contractDrift records them under the
// template (each note names the real route; checked below so a changed note fails loudly).
const aliases = {
  'GET /v1/parties/{id}': 'GET /v1/parties/export',
  'GET /v1/parcels/{id}': 'GET /v1/parcels/variety-finder',
  'GET /v1/plantings/{id}': 'GET /v1/plantings/parcel-summary',
};

const paths = new Map(); // normalized path -> raw openapi path
for (const raw of Object.keys(openapi.paths)) paths.set(norm(raw), raw);
const lineOf = (raw) =>
  openapiText.slice(0, openapiText.indexOf(`\n    "${raw}": {`)).split('\n').length + 1;

const deref = (node) => {
  let n = node;
  while (n && n.$ref)
    n = n.$ref
      .split('/')
      .slice(1)
      .reduce((o, k) => o[k], openapi);
  return n;
};
const propsOf = (schema, out = new Set()) => {
  const s = deref(schema);
  if (!s) return out;
  for (const k of Object.keys(s.properties ?? {})) out.add(k);
  for (const part of [...(s.allOf ?? []), ...(s.oneOf ?? []), ...(s.anyOf ?? [])])
    propsOf(part, out);
  return out;
};
const operation = (method, path) => {
  const raw = paths.get(norm(path));
  return raw
    ? { raw, op: openapi.paths[raw][method.toLowerCase()] }
    : { raw: undefined, op: undefined };
};

const rows = [];
let stale = 0;
for (const d of contractDrift) {
  const real = aliases[d.op] ?? d.op;
  if (aliases[d.op] && !d.note.includes(real.split(' ')[1].replace('/v1', ''))) {
    throw new Error(`alias ${d.op} -> ${real} is not named in its note: ${d.note}`);
  }
  const [method, path] = real.split(' ');
  const brs = [...new Set(d.note.match(/BR-\d+[a-z]?/g) ?? [])];
  const { raw, op } = operation(method, path);
  let openapiState;
  if (d.kind === 'route') {
    openapiState = op ? `STALE: declared at openapi.json:${lineOf(raw)}` : 'absent (as expected)';
  } else if (!op) {
    openapiState = `operation absent from openapi`;
  } else {
    const declared =
      d.kind === 'body'
        ? propsOf(op.requestBody?.content?.['application/json']?.schema)
        : new Set((op.parameters ?? []).map((p) => deref(p).name));
    const required = (op.parameters ?? []).some(
      (p) => deref(p).name === d.key && deref(p).required,
    );
    const isStale = d.kind === 'required' ? !required : declared.has(d.key);
    openapiState = `${isStale ? 'STALE: ' : ''}operation at openapi.json:${lineOf(raw)}, key ${d.key} ${
      d.kind === 'required'
        ? required
          ? 'required'
          : 'optional'
        : declared.has(d.key)
          ? 'declared'
          : 'undeclared'
    }`;
  }
  if (openapiState.startsWith('STALE')) stale += 1;
  rows.push({ d, method, path, brs, openapiState });
}

console.log(`# Pending items of src/mocks/contractDrift.ts: ${rows.length}`);
console.log(
  `# by kind: ${['route', 'body', 'query', 'required', 'limit']
    .map((k) => `${k} ${rows.filter((r) => r.d.kind === k).length}`)
    .join(', ')}`,
);
const byBr = new Map();
for (const r of rows)
  for (const br of r.brs.length ? r.brs : ['(no BR)']) byBr.set(br, (byBr.get(br) ?? 0) + 1);
console.log(
  `# by BR: ${[...byBr]
    .sort()
    .map(([b, n]) => `${b} ${n}`)
    .join(', ')}`,
);
console.log('');
for (const r of rows) {
  console.log(
    `${r.d.kind.padEnd(8)} ${r.method} ${r.path}${r.d.key ? ` [${r.d.key}]` : ''}  ${r.brs.join(' ') || '(no BR)'}`,
  );
  console.log(`         openapi: ${r.openapiState}`);
}
console.log('');
console.log(`# Stale entries (backend already has them): ${stale}`);

// 3. Mocked routes that openapi lacks and contractDrift does not name (the guard lets a literal path such as
// `/farms/rollup` through when openapi has a template `/farms/{id}`, so no drift is recorded for it). A mock segment
// that is a parameter (`:action`) or a code value (`${action}`) matches any segment.
const driftRoutes = rows
  .filter((r) => r.d.kind === 'route' || aliases[r.d.op])
  .map((r) => `${r.method} ${norm(r.path)}`);
const handlersDir = join(root, 'src/mocks/handlers');
const extras = []; // { method, path, file }
const dynamic = [];
for (const file of readdirSync(handlersDir).filter((f) => f.endsWith('.ts'))) {
  const text = readFileSync(join(handlersDir, file), 'utf8');
  const consts = {};
  for (const m of text.matchAll(/const (\w+) = `\$\{env\.apiBaseUrl\}(\/v1[^`]*)`/g))
    consts[m[1]] = m[2];
  for (const m of text.matchAll(/http\.(get|post|put|patch|delete)\(\s*`([^`]+)`/g)) {
    const path = m[2]
      .replace(/\$\{env\.apiBaseUrl\}/, '')
      .replace(/^\$\{(\w+)\}/, (_, c) => consts[c] ?? `?${c}`);
    const method = m[1].toUpperCase();
    const pattern = new RegExp(
      `^${method} ${norm(path.replace(/\$\{\w+\}/g, '{}'))
        .split('{}')
        .map((s) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&'))
        .join('[^/]+')}$`,
    );
    const inOpenapi = [...paths].some(
      ([n, raw]) => openapi.paths[raw][m[1]] && pattern.test(`${method} ${n}`),
    );
    if (inOpenapi || driftRoutes.some((r) => pattern.test(r))) continue;
    (path.includes('${') ? dynamic : extras).push({ method, path: norm(path), file });
  }
}
console.log(`# Mocked routes absent from openapi and not in contractDrift: ${extras.length}`);
for (const e of extras)
  console.log(`  ${`${e.method} ${e.path}`.padEnd(60)} src/mocks/handlers/${e.file}`);
console.log(`# Mocked routes with a code-built segment, not checked: ${dynamic.length}`);
for (const e of dynamic)
  console.log(`  ${`${e.method} ${e.path}`.padEnd(60)} src/mocks/handlers/${e.file}`);

// 4. Coverage of a document.
const docPath = process.argv[2];
if (docPath) {
  const doc = readFileSync(join(root, docPath), 'utf8');
  const sections = doc.split(/\n(?=#{2,6} )/).map((s) => norm(s));
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const missing = [];
  const items = [...rows.map((r) => ({ method: r.method, path: r.path, key: r.d.key })), ...extras];
  for (const r of items) {
    const opRe = new RegExp(`${r.method} ${esc(norm(r.path))}(?![\\w/{}-])`);
    const ok = sections.some((s) => opRe.test(s) && (!r.key || s.includes(`\`${r.key}\``)));
    if (!ok) missing.push(`${r.method} ${r.path}${r.key ? ` [${r.key}]` : ''}`);
  }
  console.log('');
  console.log(
    `# Coverage of ${docPath} (contractDrift entries + mocked routes above): ${items.length - missing.length} / ${items.length}`,
  );
  for (const m of missing) console.log(`  not covered: ${m}`);
  if (missing.length) process.exitCode = 1;
}
if (stale) process.exitCode = 1;
