// Group DS slice DS1: give the hero figures something to show on the local real backend (docs/process/REAL_BACKEND.md,
// empty database). As the seeded Owner on «Demo Bağı»: one CASH_IN of 5 000 ₼ (cash, expected) and one paid EXPENSE of
// 1 234,50 ₼ dated today (cash, profit). Fixed clientUuids make a second run a no-op (the backend dedupes by them).
// Prints the summary before and after. Usage: node scripts/parity/ds/ds1-backend-seed.mjs [apiUrl]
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
const userId = me.json?.data?.id;
show('farm, user', [farmId, userId]);
const summary = async (tag) => {
  const answer = await call('GET', `/dashboard/summary?farmId=${farmId}`, token);
  const d = answer.json?.data ?? answer.json;
  show(tag, { status: answer.status, cash: d?.cash, expected: d?.expected, year: d?.year, income: d?.income, expense: d?.expense, profit: d?.profit });
};
await summary('summary before');

const today = new Date().toISOString().slice(0, 10);
const cashIn = await call('POST', '/cash-operations', token, {
  clientUuid: '0d5a1000-0000-4000-8000-000000000001',
  farmId,
  op: 'CASH_IN',
  businessDate: today,
  amount: 500_000,
  // R-26: money in names who received it.
  receivedById: userId,
  note: 'DS1 live run',
});
show('CASH_IN', { status: cashIn.status, error: cashIn.json?.error ?? null });

const categories = await call('GET', `/fin-categories?farmId=${farmId}`, token);
const list = categories.json?.data ?? [];
const expenseCategory = list.find((item) => item.type === 'EXPENSE' && item.active);
show('expense category', expenseCategory ? { id: expenseCategory.id, name: expenseCategory.name } : { status: categories.status, n: list.length, first: list[0] });
// Who ordered / paid: a cash person of the farm (the expense form's list, `GET /v1/users/cash-persons`).
const persons = await call('GET', `/users/cash-persons?farmId=${farmId}&direction=OUT`, token);
const person = (persons.json?.data ?? [])[0];
show('cash person', person ?? { status: persons.status, body: JSON.stringify(persons.json).slice(0, 200) });
// Who ordered: a staff row (3.10.5-fk), one employee without a monthly salary (so no salary debt changes «Olacaq pul»).
const employee = await call('POST', '/employees', token, {
  clientUuid: '0d5a1000-0000-4000-8000-000000000003',
  farmId,
  name: 'DS1',
  surname: 'Sifarişçi',
  gender: 'MALE',
  // Paid by the day (a driver's only, 3.10.5-pay-mode): no day worked, so nothing is owed.
  isDriver: true,
  payMode: 'DAILY',
  dayRate: 2_000,
});
const employeeId = employee.json?.data?.id;
show('employee', { status: employee.status, id: employeeId ?? null, error: employee.json?.error ?? null });
if (expenseCategory && person && employeeId) {
  const expense = await call('POST', '/finance/events', token, {
    clientUuid: '0d5a1000-0000-4000-8000-000000000002',
    farmId,
    kind: 'EXPENSE',
    businessDate: today,
    categoryId: expenseCategory.id,
    amount: 123_450,
    payment: 'PAID',
    // R-26: who ordered (a staff row of the farm, 3.10.5-fk) and who paid (a cash person).
    assignedById: employeeId,
    paidById: person.id,
    note: 'DS1 live run',
  });
  show('EXPENSE', { status: expense.status, error: expense.json?.error ?? null });
}
await summary('summary after');
