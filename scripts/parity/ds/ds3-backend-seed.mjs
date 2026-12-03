// Group DS slice DS3: give the debt and year cards something to show on the local real backend
// (docs/process/REAL_BACKEND.md). As the seeded Owner on «Demo Bağı», on top of ds1-backend-seed.mjs: one supplier
// party «DS3 Təchizatçı», an EXPENSE of 800 ₼ OWED to it (payable.parties, expense) and a CAPEX of 450 ₼ PAID
// (capexAllYears), both dated today. R-26: «Tapşıran» is the DS1 staff row (same clientUuid, so the backend returns
// it), «Ödəyən» a cash person. Fixed clientUuids make a second run a no-op. One login only (the API throttles).
// Prints the summary before and after. Usage: node scripts/parity/ds/ds3-backend-seed.mjs [apiUrl]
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

const login = await call('POST', '/auth/login', null, { email: 'sahib@shoomla.az', password: 'demo1234' });
const token = login.json?.data?.accessToken;
if (!token) throw new Error(`login ${login.status} ${JSON.stringify(login.json).slice(0, 300)}`);
const me = await call('GET', '/auth/me', token);
const farmId = me.json?.data?.farms?.[0]?.id ?? me.json?.data?.farmIds?.[0];
show('farm', farmId);
const summary = async (tag) => {
  const answer = await call('GET', `/dashboard/summary?farmId=${farmId}`, token);
  show(tag, { status: answer.status, data: answer.json?.data ?? answer.json });
};
await summary('summary before');

const today = new Date().toISOString().slice(0, 10);
const categories = (await call('GET', `/fin-categories?farmId=${farmId}`, token)).json?.data ?? [];
const categoryOf = (type) => categories.find((item) => item.type === type && item.active);
show('categories', { EXPENSE: categoryOf('EXPENSE')?.name ?? null, CAPEX: categoryOf('CAPEX')?.name ?? null });
const person = ((await call('GET', `/users/cash-persons?farmId=${farmId}&direction=OUT`, token)).json?.data ?? [])[0];
const employee = await call('POST', '/employees', token, {
  clientUuid: '0d5a1000-0000-4000-8000-000000000003',
  farmId,
  name: 'DS1',
  surname: 'Sifarişçi',
  gender: 'MALE',
  isDriver: true,
  payMode: 'DAILY',
  dayRate: 2_000,
});
const employeeId = employee.json?.data?.id;
const party = await call('POST', '/parties', token, {
  clientUuid: '0d5a3000-0000-4000-8000-000000000001',
  farmId,
  name: 'DS3 Təchizatçı',
  type: 'SUPPLIER',
});
const partyId = party.json?.data?.id;
show('staff, person, party', { employeeId: employeeId ?? null, person: person?.id ?? null, party: party.status, partyId: partyId ?? null });

if (categoryOf('EXPENSE') && employeeId && partyId) {
  const owed = await call('POST', '/finance/events', token, {
    clientUuid: '0d5a3000-0000-4000-8000-000000000002',
    farmId,
    kind: 'EXPENSE',
    businessDate: today,
    categoryId: categoryOf('EXPENSE').id,
    amount: 80_000,
    payment: 'OWED',
    partyId,
    assignedById: employeeId,
    note: 'DS3 live run',
  });
  show('EXPENSE OWED', { status: owed.status, error: owed.json?.error ?? null });
}
if (categoryOf('CAPEX') && employeeId && person) {
  const capex = await call('POST', '/finance/events', token, {
    clientUuid: '0d5a3000-0000-4000-8000-000000000003',
    farmId,
    kind: 'CAPEX',
    businessDate: today,
    categoryId: categoryOf('CAPEX').id,
    amount: 45_000,
    payment: 'PAID',
    assignedById: employeeId,
    paidById: person.id,
    note: 'DS3 live run',
  });
  show('CAPEX PAID', { status: capex.status, error: capex.json?.error ?? null });
}
const inter = await call('GET', `/balances/summary?farmId=${farmId}`, token);
show('balances/summary', { status: inter.status, error: inter.json?.error?.code ?? null });
await summary('summary after');
