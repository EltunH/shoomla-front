// Group TX step TX0: what the local real backend answers on the machinery / fuel routes (docs/process/REAL_BACKEND.md),
// for the map `wiki/prototype/Machinery Logic.md`. Logs in ONCE per role (the API throttles logins) and reuses the token.
// Routes (backend `src/modules/machinery/controllers/*.ts`, `src/common/constant/routes.constant.ts:63-67`):
// GET /v1/machines?farmId=&machineClass=, GET /v1/machines/options, GET /v1/machines/{id}?farmId=, POST /v1/machines,
// PATCH /v1/machines/{id}, DELETE /v1/machines/{id}?farmId=&reason=, GET|POST /v1/machines/{id}/services,
// GET|POST /v1/machine-types, GET|POST /v1/fuel-tanks, GET /v1/fuel-tanks/options, PATCH|DELETE /v1/fuel-tanks/{id},
// GET /v1/fuel-moves?farmId=&tankId=&kind=&machineId=&partyId=&from=&to=, GET /v1/fuel-moves/{id}?farmId=,
// POST /v1/fuel-moves/{purchases|issues|counts|returns}, POST /v1/fuel-moves/{id}/void, GET /v1/fuel/external-debts.
// Writes on the demo orchard: one machine, one service line, one tank, one retro purchase (no cash moves), one machine
// issue, one count with a reason; with a party, one external issue and one return. Every other write is a refusal.
// Usage: node scripts/parity/tx/tx0-backend-probe.mjs [apiUrl] > scripts/parity/tx/out/tx0-backend.txt
import { randomUUID } from 'node:crypto';

const API = process.argv[2] ?? 'http://localhost:5000';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const ROLES = ['sahib', 'menecer', 'muhasib', 'aqronom', 'operator', 'baxis'];
const today = new Date(Date.now() + 4 * 3600 * 1000).toISOString().slice(0, 10); // Asia/Baku day

async function call(method, path, token, body) {
  const response = await fetch(`${API}/v1${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = await response.json().catch(() => null);
  return { status: response.status, json };
}

/** An error body without its noise. */
const err = (j) => (j?.error ? { code: j.error.code, rule: j.error.rule, message: j.error.message, details: j.error.details } : j);

/** Status, meta, row count and the first row; an error body trimmed. */
const brief = (a) => {
  const rows = Array.isArray(a.json?.data) ? a.json.data : null;
  if (a.status >= 300) return { status: a.status, body: err(a.json) };
  if (!rows) return { status: a.status, data: a.json?.data };
  return { status: a.status, total: a.json?.meta?.total ?? a.json?.meta, n: rows.length, first: rows[0] ?? null };
};
/** Status only plus the error code, for the per-role grid. */
const code = (a) => (a.status >= 300 ? `${a.status} ${err(a.json)?.code ?? ''}` : `${a.status} n=${Array.isArray(a.json?.data) ? a.json.data.length : 'obj'}`);

async function login(email) {
  const answer = await call('POST', '/auth/login', null, { email, password: 'demo1234' });
  const token = answer.json?.data?.accessToken;
  if (!token) show(`${email} login`, { status: answer.status, body: answer.json });
  return token;
}

const tokens = {};
for (const role of ROLES) tokens[role] = await login(`${role}@shoomla.az`);
const S = tokens.sahib;
const M = tokens.menecer;

const me = await call('GET', '/auth/me', S);
const farmId = me.json?.data?.farms?.[0]?.id;
show('farm', { farmId, today });

// 1. Reads per role (the grid).
const reads = {
  machines: `/machines?farmId=${farmId}`,
  machinesSP: `/machines?farmId=${farmId}&machineClass=SELF_PROPELLED`,
  machinesIMP: `/machines?farmId=${farmId}&machineClass=IMPLEMENT`,
  machineOptions: `/machines/options?farmId=${farmId}`,
  machineTypes: `/machine-types?farmId=${farmId}`,
  fuelTanks: `/fuel-tanks?farmId=${farmId}`,
  fuelTankOptions: `/fuel-tanks/options?farmId=${farmId}`,
  fuelMoves: `/fuel-moves?farmId=${farmId}`,
  externalDebts: `/fuel/external-debts?farmId=${farmId}`,
};
for (const role of ROLES) {
  if (!tokens[role]) continue;
  const row = {};
  for (const [name, path] of Object.entries(reads)) row[name] = code(await call('GET', path, tokens[role]));
  show(`${role} reads`, row);
}
const types = await call('GET', `/machine-types?farmId=${farmId}&limit=100`, S);
show('sahib machine-types', { status: types.status, total: types.json?.meta?.total, rows: (types.json?.data ?? []).map((t) => `${t.machineClass}:${t.systemKey ?? '-'}:${t.name}`) });
show('sahib machine-types IMPLEMENT', code(await call('GET', `/machine-types?farmId=${farmId}&machineClass=IMPLEMENT`, S)));
show('sahib machines (before writes)', brief(await call('GET', reads.machines, S)));
show('sahib fuel-tanks (before writes)', brief(await call('GET', reads.fuelTanks, S)));
show('sahib fuel-moves (before writes)', brief(await call('GET', reads.fuelMoves, S)));

// 2. Query validation.
show('GET machines no farmId', brief(await call('GET', '/machines', S)));
show('GET machines farmId=abc', brief(await call('GET', '/machines?farmId=abc', S)));
show('GET machines machineClass=TRACTOR', brief(await call('GET', `${reads.machines}&machineClass=TRACTOR`, S)));
show('GET machines limit=101', brief(await call('GET', `${reads.machines}&limit=101`, S)));
show('GET fuel-moves kind=SALE', brief(await call('GET', `${reads.fuelMoves}&kind=SALE`, S)));
show('GET fuel-moves from=2026-13-01', brief(await call('GET', `${reads.fuelMoves}&from=2026-13-01`, S)));
show('GET machines/{random}', brief(await call('GET', `/machines/${randomUUID()}?farmId=${farmId}`, S)));

// 3. Machine writes.
const spType = (types.json?.data ?? []).find((t) => t.machineClass === 'SELF_PROPELLED');
const impType = (types.json?.data ?? []).find((t) => t.machineClass === 'IMPLEMENT');
const employees = await call('GET', `/employees?farmId=${farmId}&limit=50`, S);
const emps = Array.isArray(employees.json?.data) ? employees.json.data : [];
show('employees', { status: employees.status, n: emps.length, drivers: emps.filter((e) => e.isDriver).map((e) => e.id) });
const machineBody = (extra = {}) => ({ clientUuid: randomUUID(), farmId, name: 'TX0 MTZ-82', machineClass: 'SELF_PROPELLED', typeId: spType?.id, buyPrice: 4500000, buyYear: 2022, lifeYears: 10, baseHoursMilli: 1000000, nextServiceMilli: 1200000, fuelNormMilli: 8000, inspectionDueOn: '2026-12-10', ...extra });
show('POST machine name 1 char (no 422 expected: name only non-empty)', 'not sent: it would write');
show('POST machine buyPrice 0', brief(await call('POST', '/machines', S, machineBody({ buyPrice: 0 }))));
show('POST machine buyYear 2099', brief(await call('POST', '/machines', S, machineBody({ buyYear: 2099 }))));
show('POST machine lifeYears 0', brief(await call('POST', '/machines', S, machineBody({ lifeYears: 0 }))));
show('POST machine name blank', brief(await call('POST', '/machines', S, machineBody({ name: '   ' }))));
show('POST machine IMPLEMENT with hours', brief(await call('POST', '/machines', S, machineBody({ machineClass: 'IMPLEMENT', typeId: impType?.id, baseHoursMilli: 5000 }))));
show('POST machine SP with IMPLEMENT type', brief(await call('POST', '/machines', S, machineBody({ typeId: impType?.id }))));
show('POST machine driver not an employee', brief(await call('POST', '/machines', S, machineBody({ driverId: randomUUID() }))));
show('POST machine operator (403)', brief(await call('POST', '/machines', tokens.operator, machineBody())));
show('POST machine muhasib (403)', brief(await call('POST', '/machines', tokens.muhasib, machineBody())));
show('POST machine-type blank name', brief(await call('POST', '/machine-types', S, { clientUuid: randomUUID(), farmId, machineClass: 'SELF_PROPELLED', name: ' ' })));
show('POST machine-type baxis (403)', brief(await call('POST', '/machine-types', tokens.baxis, { clientUuid: randomUUID(), farmId, machineClass: 'SELF_PROPELLED', name: 'TX0 növ' })));
const made = await call('POST', '/machines', M, machineBody());
show('menecer POST machine ok', brief(made));
const machine = made.json?.data;
const machineId = machine?.id;

if (machineId) {
  const detail = await call('GET', `/machines/${machineId}?farmId=${farmId}`, S);
  show('sahib GET machine detail', brief(detail));
  show('baxis GET machine detail', code(await call('GET', `/machines/${machineId}?farmId=${farmId}`, tokens.baxis)));
  show('muhasib GET machine detail figures', (await call('GET', `/machines/${machineId}?farmId=${farmId}`, tokens.muhasib)).json?.data?.figures ?? null);
  show('operator GET machine detail (403)', code(await call('GET', `/machines/${machineId}?farmId=${farmId}`, tokens.operator)));
  show('PATCH machine stale updatedAt', brief(await call('PATCH', `/machines/${machineId}`, M, { farmId, updatedAt: '2020-01-01T00:00:00.000Z', fuelNormMilli: 9000 })));
  show('PATCH machine class change', brief(await call('PATCH', `/machines/${machineId}`, M, { farmId, updatedAt: machine.updatedAt, machineClass: 'IMPLEMENT' })));
  show('DELETE machine menecer (403)', brief(await call('DELETE', `/machines/${machineId}?farmId=${farmId}&reason=Sat%C4%B1l%C4%B1b`, M)));
  show('DELETE machine reason 2 chars', brief(await call('DELETE', `/machines/${machineId}?farmId=${farmId}&reason=ab`, S)));
  // Service lines.
  const svc = (extra = {}) => ({ clientUuid: randomUUID(), farmId, serviceOn: today, atHoursMilli: 1000000, note: 'TX0 yağ və filtr', nextServiceMilli: 1250000, ...extra });
  show('POST service next <= counter', brief(await call('POST', `/machines/${machineId}/services`, M, svc({ nextServiceMilli: 1000000 }))));
  show('POST service atHours 0', brief(await call('POST', `/machines/${machineId}/services`, M, svc({ atHoursMilli: 0 }))));
  show('POST service note 2 chars', brief(await call('POST', `/machines/${machineId}/services`, M, svc({ note: 'ab' }))));
  show('POST service future day', brief(await call('POST', `/machines/${machineId}/services`, M, svc({ serviceOn: '2099-01-01' }))));
  show('POST service operator (403)', brief(await call('POST', `/machines/${machineId}/services`, tokens.operator, svc())));
  show('menecer POST service ok', brief(await call('POST', `/machines/${machineId}/services`, M, svc())));
  show('GET services', brief(await call('GET', `/machines/${machineId}/services?farmId=${farmId}`, S)));
  show('GET machine nextServiceMilli after service', (await call('GET', `/machines/${machineId}?farmId=${farmId}`, S)).json?.data?.nextServiceMilli);
}

// 4. Tanks.
const tank = await call('POST', '/fuel-tanks', M, { clientUuid: randomUUID(), farmId, name: `TX0 çən ${today}`, capacityMilli: 5000000, minMilli: 1000000 });
show('menecer POST tank ok', brief(tank));
const tankId = tank.json?.data?.id;
show('POST tank same name', brief(await call('POST', '/fuel-tanks', M, { clientUuid: randomUUID(), farmId, name: `TX0 çən ${today}` })));
show('POST tank capacity 0', brief(await call('POST', '/fuel-tanks', M, { clientUuid: randomUUID(), farmId, name: 'TX0 x', capacityMilli: 0 })));
show('POST tank muhasib (403)', brief(await call('POST', '/fuel-tanks', tokens.muhasib, { clientUuid: randomUUID(), farmId, name: 'TX0 y' })));

if (tankId) {
  // Purchase.
  const buy = (extra = {}) => ({ clientUuid: randomUUID(), farmId, tankId, businessDate: today, litresMilli: 100000, unitPrice: 115, ...extra });
  show('POST purchase no payMethod (not retro)', brief(await call('POST', '/fuel-moves/purchases', M, buy())));
  show('POST purchase unitPrice 0', brief(await call('POST', '/fuel-moves/purchases', M, buy({ retro: true, unitPrice: 0 }))));
  show('POST purchase future', brief(await call('POST', '/fuel-moves/purchases', M, buy({ retro: true, businessDate: '2099-01-01' }))));
  show('POST purchase baxis (403)', brief(await call('POST', '/fuel-moves/purchases', tokens.baxis, buy({ retro: true }))));
  const bought = await call('POST', '/fuel-moves/purchases', M, buy({ retro: true }));
  show('menecer POST purchase retro ok', brief(bought));
  const purchaseId = bought.json?.data?.id;
  // Issue.
  const give = (extra = {}) => ({ clientUuid: randomUUID(), farmId, tankId, businessDate: today, litresMilli: 10000, target: 'MACHINE', machineId, ...extra });
  show('POST issue over balance', brief(await call('POST', '/fuel-moves/issues', M, give({ litresMilli: 999000 }))));
  show('POST issue MACHINE without machineId', brief(await call('POST', '/fuel-moves/issues', M, give({ machineId: undefined }))));
  show('POST issue OBJECT name 1 char', brief(await call('POST', '/fuel-moves/issues', M, give({ target: 'OBJECT', machineId: undefined, objectName: 'G' }))));
  show('POST issue operator (403)', brief(await call('POST', '/fuel-moves/issues', tokens.operator, give())));
  const issued = machineId ? await call('POST', '/fuel-moves/issues', M, give()) : { status: 0, json: null };
  show('menecer POST issue MACHINE ok', brief(issued));
  if (issued.json?.data?.id) show('GET issue detail (takes)', brief(await call('GET', `/fuel-moves/${issued.json.data.id}?farmId=${farmId}`, S)));
  // Void.
  if (purchaseId) {
    show('void purchase menecer (403)', brief(await call('POST', `/fuel-moves/${purchaseId}/void`, M, { farmId, reason: 'TX0 səhv' })));
    show('void purchase after take (423)', brief(await call('POST', `/fuel-moves/${purchaseId}/void`, S, { farmId, reason: 'TX0 səhv' })));
  }
  if (issued.json?.data?.id) show('void issue (422)', brief(await call('POST', `/fuel-moves/${issued.json.data.id}/void`, S, { farmId, reason: 'TX0 səhv' })));
  // Count.
  const left = (await call('GET', reads.fuelTanks, S)).json?.data?.find((t) => t.id === tankId);
  show('tank after purchase + issue', left);
  const cnt = (extra = {}) => ({ clientUuid: randomUUID(), farmId, tankId, businessDate: today, expectedMilli: left?.leftMilli ?? 0, countedMilli: (left?.leftMilli ?? 0) - 2000, ...extra });
  show('POST count stale expected', brief(await call('POST', '/fuel-moves/counts', M, cnt({ expectedMilli: 1 }))));
  show('POST count differs, no reason', brief(await call('POST', '/fuel-moves/counts', M, cnt())));
  show('POST count negative', brief(await call('POST', '/fuel-moves/counts', M, cnt({ countedMilli: -1, reason: 'TX0 buxarlanma' }))));
  show('menecer POST count ok (2 L short)', brief(await call('POST', '/fuel-moves/counts', M, cnt({ reason: 'TX0 buxarlanma' }))));
  show('POST purchase before the count (cutoff)', brief(await call('POST', '/fuel-moves/purchases', M, buy({ retro: true, businessDate: '2026-01-01' }))));
  show('DELETE tank with moves', brief(await call('DELETE', `/fuel-tanks/${tankId}?farmId=${farmId}&reason=TX0%20test`, S)));
  // External issue and return.
  const parties = await call('GET', `/parties?farmId=${farmId}&limit=5`, S);
  const party = Array.isArray(parties.json?.data) ? parties.json.data.find((p) => p.isActive !== false) : null;
  show('party for EXTERNAL', party ? { id: party.id, name: party.name, type: party.type } : { status: parties.status, body: err(parties.json) });
  if (party) {
    show('POST issue EXTERNAL ok', brief(await call('POST', '/fuel-moves/issues', M, give({ target: 'EXTERNAL', machineId: undefined, partyId: party.id, litresMilli: 5000 }))));
    show('GET external-debts', brief(await call('GET', reads.externalDebts, S)));
    show('POST return over debt', brief(await call('POST', '/fuel-moves/returns', M, { clientUuid: randomUUID(), farmId, tankId, partyId: party.id, businessDate: today, litresMilli: 999000 })));
    show('POST return ok (2 L)', brief(await call('POST', '/fuel-moves/returns', M, { clientUuid: randomUUID(), farmId, tankId, partyId: party.id, businessDate: today, litresMilli: 2000 })));
  }
  show('GET fuel-moves tankId (journal)', (await call('GET', `${reads.fuelMoves}&tankId=${tankId}`, S)).json?.data?.map((m) => `${m.docNo} ${m.kind} ${m.target ?? ''} L=${m.litresMilli} taken=${m.takenMilli}/${m.takenValue} batch=${m.batchMilli}/${m.batchCost} ${m.status}`));
  show('GET fuel-moves machineId', code(await call('GET', `${reads.fuelMoves}&machineId=${machineId}`, S)));
  show('tank at the end', (await call('GET', reads.fuelTanks, S)).json?.data?.find((t) => t.id === tankId));
}
if (machineId) show('machine figures at the end', (await call('GET', `/machines/${machineId}?farmId=${farmId}`, S)).json?.data?.figures);
const alerts = await call('GET', `/alerts?farmId=${farmId}&limit=50`, S);
show('alerts machinery codes', { status: alerts.status, codes: Array.isArray(alerts.json?.data) ? alerts.json.data.map((a) => a.code).filter((c) => /machine|fuel/.test(c ?? '')) : err(alerts.json) });
show('ids written', { machineId, tankId });
