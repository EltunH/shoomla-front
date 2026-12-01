// Gate BG1b checker G: raw property schemas of a few DTOs (nullable / maxLength hidden behind oneOf / anyOf), and
// the full description of a few operations. Usage: node scripts/parity/gates/bg1b/G-contract2.mjs > out/G-contract2.txt
import { readFileSync } from 'node:fs';

const api = JSON.parse(readFileSync(new URL('../../../../api/openapi.json', import.meta.url), 'utf8'));
const s = api.components.schemas;
for (const [n, keys] of [
  ['CreatePartyRequestDTO', ['legalForm', 'category', 'phone', 'address', 'taxId', 'note']],
  ['UpdatePartyRequestDTO', ['category', 'note', 'address']],
  ['CreateEmployeeRequestDTO', ['payMode', 'gender', 'hiredOn', 'payday']],
  ['UpdateEmployeeRequestDTO', ['surname', 'salary', 'leftOn', 'payday', 'hiredOn']],
  ['EmployeeResponseDTO', ['salary', 'dayRate', 'hourRate', 'payModeSince', 'leftOn']],
  ['OpeningBalanceResponseDTO', ['direction', 'status', 'note', 'voidReason']],
  ['ImportSkipDTO', null],
  ['PartyImportRequestDTO', null],
]) {
  const sch = s[n];
  if (!sch) { console.log(`${n}: absent`); continue; }
  if (!keys) { console.log(`${n}: ${JSON.stringify(sch)}`); continue; }
  for (const k of keys) console.log(`${n}.${k}: ${JSON.stringify(sch.properties?.[k])}`);
}
for (const n of ['OpeningDirection', 'PartyType', 'EmployeePayMode', 'CashDirection']) console.log(`${n}: ${JSON.stringify(s[n])}`);
for (const [p, m] of [['/v1/parties', 'get'], ['/v1/parties/{id}', 'delete'], ['/v1/employees/{id}', 'delete'], ['/v1/employees/{id}/cash-permission', 'put'], ['/v1/users/{id}/cash-permission', 'put'], ['/v1/imports/parties', 'post'], ['/v1/finance/opening-balances', 'post']]) {
  console.log(`\n== ${m.toUpperCase()} ${p}\n${api.paths[p][m].description}`);
}
console.log('\nparty export route in openapi:', Object.keys(api.paths).filter((x) => /parties\/(export|\{id\}\/(summary|delete-impact))|employees\/\{id\}\/delete-impact|cash-permissions$/.test(x)));
