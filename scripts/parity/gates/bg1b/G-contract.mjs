// Gate BG1b checker G: dump the openapi facts the BW8c inventory claims (parties, employees, cash permissions,
// opening balances, party import, users cash routes). Usage: node scripts/parity/gates/bg1b/G-contract.mjs > out/G-contract.txt
import { readFileSync } from 'node:fs';

const api = JSON.parse(readFileSync(new URL('../../../../api/openapi.json', import.meta.url), 'utf8'));
const schemas = api.components?.schemas ?? {};
const deref = (s) => (s && s.$ref ? schemas[s.$ref.split('/').at(-1)] : s);
const refName = (s) => (s && s.$ref ? s.$ref.split('/').at(-1) : null);

function describe(schema, depth = 0) {
  const s = deref(schema);
  if (!s) return 'none';
  if (s.allOf) return s.allOf.map((x) => describe(x, depth)).join(' & ');
  if (s.type === 'object' || s.properties) {
    const req = new Set(s.required ?? []);
    return `{${Object.entries(s.properties ?? {})
      .map(([k, v]) => {
        const d = deref(v);
        const bits = [];
        if (d?.type) bits.push(Array.isArray(d.type) ? d.type.join('|') : d.type);
        if (d?.enum) bits.push(`enum ${d.enum.join('/')}`);
        if (d?.nullable) bits.push('nullable');
        if (d?.maxLength != null) bits.push(`max ${d.maxLength}`);
        if (d?.minLength != null) bits.push(`min ${d.minLength}`);
        if (d?.minimum != null) bits.push(`>= ${d.minimum}`);
        if (refName(v)) bits.push(`ref ${refName(v)}`);
        if (d?.type === 'array' && d.items) bits.push(`items ${refName(d.items) ?? deref(d.items)?.type}`);
        return `${k}${req.has(k) ? '*' : '?'} ${bits.join(' ')}`;
      })
      .join('; ')}}`;
  }
  return JSON.stringify(s).slice(0, 200);
}

const want = /\/v1\/(parties|employees|users\/(\{id\}\/cash-permission|cash-persons)|finance\/opening-balances|imports\/parties|balances)/;
for (const [path, item] of Object.entries(api.paths)) {
  if (!want.test(path)) continue;
  for (const [method, op] of Object.entries(item)) {
    if (!op || typeof op !== 'object' || !op.responses) continue;
    console.log(`\n== ${method.toUpperCase()} ${path}`);
    if (op.description) console.log(`  desc: ${op.description.replace(/\s+/g, ' ').slice(0, 300)}`);
    for (const p of op.parameters ?? []) {
      const s = deref(p.schema) ?? {};
      const bits = [s.type, s.enum ? `enum ${s.enum.join('/')}` : '', s.minLength != null ? `min ${s.minLength}` : '', s.maxLength != null ? `max ${s.maxLength}` : '', s.maximum != null ? `maxv ${s.maximum}` : '', s.format ?? ''].filter(Boolean);
      console.log(`  ${p.in} ${p.name}${p.required ? '*' : '?'} ${bits.join(' ')}`);
    }
    const body = op.requestBody?.content?.['application/json']?.schema;
    if (body) console.log(`  body ${refName(body) ?? ''}: ${describe(body)}`);
    for (const [code, r] of Object.entries(op.responses)) {
      const sch = r.content?.['application/json']?.schema;
      if (!sch) { console.log(`  ${code}: ${(r.description ?? '').slice(0, 120)}`); continue; }
      const name = refName(sch);
      const d = deref(sch);
      if (d?.allOf || (d?.properties?.data)) {
        console.log(`  ${code}: ${name ?? ''} ${describe(sch).slice(0, 400)}`);
      } else console.log(`  ${code}: ${name ?? ''}`);
    }
  }
}

for (const n of ['PartyResponseDTO', 'CreatePartyRequestDTO', 'UpdatePartyRequestDTO', 'EmployeeResponseDTO', 'CreateEmployeeRequestDTO', 'UpdateEmployeeRequestDTO', 'SetCashPermissionRequestDTO', 'UserCashPermissionResponseDTO', 'OpeningBalanceResponseDTO', 'CreateOpeningBalanceRequestDTO', 'VoidFinanceRequestDTO', 'ImportResultDTO', 'ImportPartiesRequestDTO', 'ImportRequestDTO']) {
  if (schemas[n]) console.log(`\n## ${n}: ${describe({ $ref: `#/components/schemas/${n}` })}`);
  else console.log(`\n## ${n}: (absent)`);
}
console.log('\n## schema names matching Import|Opening|Cash|Party|Employee:', Object.keys(schemas).filter((k) => /Import|Opening|Cash|Party|Employee/.test(k)).join(', '));
