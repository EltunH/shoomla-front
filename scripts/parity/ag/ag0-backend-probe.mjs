// Group AG step AG0: what the local real backend answers on the agronomy routes (docs/process/REAL_BACKEND.md), for
// the map `wiki/prototype/Agronomy Logic.md`. Logs in ONCE per role (the API throttles logins) and reuses the token.
// Routes (backend `src/modules/agronomy/controllers/agro-task.controller.ts`): GET /v1/agro-tasks?farmId=&status=
// &priority=&page=&limit=, POST /v1/agro-tasks, POST /v1/agro-tasks/{id}/done. A few writes on the demo orchard:
// two recommendations (Aqronom, Sahib), one «Görülüb» by the Menecer (then the same again: 409).
// Usage: node scripts/parity/ag/ag0-backend-probe.mjs [apiUrl] > scripts/parity/ag/out/ag0-backend.txt
import { randomUUID } from 'node:crypto';

const API = process.argv[2] ?? 'http://localhost:5000';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

async function call(method, path, token, body) {
  const response = await fetch(`${API}/v1${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = await response.json().catch(() => null);
  return { status: response.status, json };
}

/** Status, meta, row count and the first row; an error body as it came. */
const brief = (a) => {
  const rows = Array.isArray(a.json?.data) ? a.json.data : null;
  if (a.status >= 300) return { status: a.status, body: a.json };
  if (!rows) return { status: a.status, data: a.json?.data };
  return { status: a.status, meta: a.json?.meta, n: rows.length, statuses: [...new Set(rows.map((r) => r.status))], first: rows[0] ?? null };
};

async function login(email) {
  const answer = await call('POST', '/auth/login', null, { email, password: 'demo1234' });
  const token = answer.json?.data?.accessToken;
  if (!token) show(`${email} login`, { status: answer.status, body: answer.json });
  return token;
}

const tokens = {};
for (const role of ['sahib', 'aqronom', 'menecer', 'baxis', 'muhasib', 'operator']) tokens[role] = await login(`${role}@shoomla.az`);

const me = await call('GET', '/auth/me', tokens.sahib);
const farms = me.json?.data?.farms ?? [];
show('sahib me farms', farms);
const farmId = farms[0]?.id;
const otherFarmId = farms[1]?.id;
const q = (extra = '') => `/agro-tasks?farmId=${farmId}${extra}`;

// Reads per role.
for (const role of ['sahib', 'aqronom', 'menecer', 'baxis', 'muhasib', 'operator']) {
  if (tokens[role]) show(`${role} GET list`, brief(await call('GET', q(), tokens[role])));
}
show('aqronom me', { role: (await call('GET', '/auth/me', tokens.aqronom)).json?.data?.role, farms: (await call('GET', '/auth/me', tokens.aqronom)).json?.data?.farms });

// Query validation.
show('sahib GET no farmId', brief(await call('GET', '/agro-tasks', tokens.sahib)));
show('sahib GET farmId not uuid', brief(await call('GET', '/agro-tasks?farmId=abc', tokens.sahib)));
show('sahib GET status=OPEN', brief(await call('GET', q('&status=OPEN'), tokens.sahib)));
show('sahib GET status=açıq (bad)', brief(await call('GET', q('&status=a%C3%A7%C4%B1q'), tokens.sahib)));
show('sahib GET priority=URGENT', brief(await call('GET', q('&priority=URGENT'), tokens.sahib)));
show('sahib GET limit=101', brief(await call('GET', q('&limit=101'), tokens.sahib)));
show('sahib GET q=x (unknown param)', brief(await call('GET', q('&q=x'), tokens.sahib)));

// The parcels the Aqronom may pick (backend vault 3.11.8: LandSubject.PARCEL_LIST READ).
const parcels = await call('GET', `/parcels?farmId=${farmId}&limit=5`, tokens.aqronom);
show('aqronom GET parcels', { status: parcels.status, n: Array.isArray(parcels.json?.data) ? parcels.json.data.length : null, first: Array.isArray(parcels.json?.data) ? parcels.json.data[0] : parcels.json });
const parcelId = Array.isArray(parcels.json?.data) ? parcels.json.data[0]?.id : undefined;

// Writes: validation first (no row), then two rows.
show('aqronom POST text 4 chars', brief(await call('POST', '/agro-tasks', tokens.aqronom, { clientUuid: randomUUID(), farmId, text: '  abcd  ' })));
show('aqronom POST bad priority', brief(await call('POST', '/agro-tasks', tokens.aqronom, { clientUuid: randomUUID(), farmId, text: 'AG0 probe', priority: 'vacib' })));
show('aqronom POST unknown parcel', brief(await call('POST', '/agro-tasks', tokens.aqronom, { clientUuid: randomUUID(), farmId, parcelId: randomUUID(), text: 'AG0 probe' })));
show('aqronom POST structured fields (target, mats)', brief(await call('POST', '/agro-tasks', tokens.aqronom, { clientUuid: randomUUID(), farmId, text: 'AG0 probe fields', target: 'Unlu şeh', mats: [{ name: 'x', dose: 1, unit: 'L/ha' }], due: '2026-12-10' })));
show('menecer POST (403 expected)', brief(await call('POST', '/agro-tasks', tokens.menecer, { clientUuid: randomUUID(), farmId, text: 'AG0 probe menecer' })));
show('baxis POST (403 expected)', brief(await call('POST', '/agro-tasks', tokens.baxis, { clientUuid: randomUUID(), farmId, text: 'AG0 probe baxis' })));
const key = randomUUID();
const made = await call('POST', '/agro-tasks', tokens.aqronom, { clientUuid: key, farmId, parcelId, text: '  AG0 probe: Unlu şeh, 3-cü kvartal  ', priority: 'IMPORTANT' });
show('aqronom POST ok', brief(made));
show('aqronom POST same clientUuid again', brief(await call('POST', '/agro-tasks', tokens.aqronom, { clientUuid: key, farmId, parcelId, text: '  AG0 probe: Unlu şeh, 3-cü kvartal  ', priority: 'IMPORTANT' })));
show('sahib POST ok (no parcel, no priority)', brief(await call('POST', '/agro-tasks', tokens.sahib, { clientUuid: randomUUID(), farmId, text: 'AG0 probe sahib whole farm' })));
const id = made.json?.data?.id;

// «Görülüb».
if (id) {
  show('aqronom done (403 expected)', brief(await call('POST', `/agro-tasks/${id}/done`, tokens.aqronom, { farmId })));
  show('menecer done other farm (404 expected)', otherFarmId ? brief(await call('POST', `/agro-tasks/${id}/done`, tokens.menecer, { farmId: otherFarmId })) : 'no second farm');
  show('menecer done note 201 chars', brief(await call('POST', `/agro-tasks/${id}/done`, tokens.menecer, { farmId, doneNote: 'x'.repeat(201) })));
  show('menecer done ok', brief(await call('POST', `/agro-tasks/${id}/done`, tokens.menecer, { farmId, doneNote: '  Sİ-0042 ilə görüldü  ' })));
  show('menecer done again (409 expected)', brief(await call('POST', `/agro-tasks/${id}/done`, tokens.menecer, { farmId })));
}
show('sahib GET after writes', brief(await call('GET', q('&limit=3'), tokens.sahib)));
show('sahib GET status=OPEN total after writes', (await call('GET', q('&status=OPEN&limit=1'), tokens.sahib)).json?.meta);
const audit = await call('GET', '/audit?module=agronomy&limit=3', tokens.sahib);
show('sahib audit agronomy rows', { status: audit.status, rows: Array.isArray(audit.json?.data) ? audit.json.data.map((r) => ({ operation: r.operation, diff: r.diff, actorRole: r.actorRole })) : audit.json });
