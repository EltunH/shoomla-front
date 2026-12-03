// Group DS slice DS4: give the «Gəlir və xərc» chart months to draw on the local real backend
// (docs/process/REAL_BACKEND.md). As the seeded Owner on «Demo Bağı», on top of ds1 / ds3-backend-seed.mjs (December
// expenses): one customer «DS4 Müştəri», a sale «DS4 alma» of 1 000 kq at 1,50 ₼ (1 500 ₼, RETRO: no cash move) dated
// 2026-09-15, and an EXPENSE of 700 ₼ (RETRO, so it names no one: R-04) dated 2026-07-15.
// Fixed clientUuids make a second run a no-op. One login only (the API throttles). Prints the chart before and after.
// Usage: node scripts/parity/ds/ds4-backend-seed.mjs [apiUrl]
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
const chart = async (tag) => {
  const answer = await call('GET', `/dashboard/monthly-chart?farmId=${farmId}`, token);
  const data = answer.json?.data;
  show(tag, {
    status: answer.status,
    year: data?.year ?? null,
    months: (data?.months ?? []).map((m) => `${m.month} g ${m.income} x ${m.expense} cg ${m.cumulativeIncome} cx ${m.cumulativeExpense}`),
    error: answer.json?.error ?? null,
  });
};
await chart('chart before');

const categories = (await call('GET', `/fin-categories?farmId=${farmId}`, token)).json?.data ?? [];
const expenseCategory = categories.find((item) => item.type === 'EXPENSE' && item.active);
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
const customer = await call('POST', '/parties', token, {
  clientUuid: '0d5a4000-0000-4000-8000-000000000001',
  farmId,
  name: 'DS4 Müştəri',
  type: 'CUSTOMER',
});
const partyId = customer.json?.data?.id;
show('staff, customer', { employeeId: employeeId ?? null, customer: customer.status, partyId: partyId ?? null });

if (partyId) {
  const sale = await call('POST', '/finance/sales', token, {
    clientUuid: '0d5a4000-0000-4000-8000-000000000002',
    farmId,
    businessDate: '2026-09-15',
    productName: 'DS4 alma',
    quantityGram: 1_000_000,
    price: 150,
    saleType: 'LOCAL',
    payment: 'RETRO',
    partyId,
    note: 'DS4 live run',
  });
  show('SALE RETRO 2026-09-15', { status: sale.status, error: sale.json?.error ?? null });
}
if (expenseCategory) {
  // R-04 / R-26: an old record names no one (a first run with «Tapşıran» got 422 VALIDATION assignedById).
  const expense = await call('POST', '/finance/events', token, {
    clientUuid: '0d5a4000-0000-4000-8000-000000000003',
    farmId,
    kind: 'EXPENSE',
    businessDate: '2026-07-15',
    categoryId: expenseCategory.id,
    amount: 70_000,
    payment: 'RETRO',
    note: 'DS4 live run',
  });
  show('EXPENSE RETRO 2026-07-15', { status: expense.status, error: expense.json?.error ?? null });
}
await chart('chart after');
