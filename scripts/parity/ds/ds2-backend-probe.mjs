// Group DS slice DS2: what the local real backend answers for the strip (docs/process/REAL_BACKEND.md). Logs in once per
// role (the API throttles logins: 10 a minute), reads `/dashboard/signals` for «Demo Bağı» and `all` with each window,
// and `/finance/payroll-today`. Prints status and body. Usage: node scripts/parity/ds/ds2-backend-probe.mjs [apiUrl]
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

for (const email of ['sahib@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az']) {
  const login = await call('POST', '/auth/login', null, { email, password: 'demo1234' });
  const token = login.json?.data?.accessToken;
  if (!token) {
    show(`${email} login`, { status: login.status });
    continue;
  }
  const me = await call('GET', '/auth/me', token);
  const farmId = me.json?.data?.farms?.[0]?.id ?? me.json?.data?.farmIds?.[0];
  show(`${email} farm`, farmId);
  for (const scope of [farmId, 'all']) {
    for (const days of [null, 0, 1, 30]) {
      const query = `farmId=${scope}${days === null ? '' : `&belowNormDays=${String(days)}`}`;
      const answer = await call('GET', `/dashboard/signals?${query}`, token);
      show(`${email} signals ${query}`, { status: answer.status, data: answer.json?.data ?? answer.json });
    }
  }
  const payroll = await call('GET', `/finance/payroll-today?farmId=${farmId}`, token);
  show(`${email} payroll-today`, { status: payroll.status, data: payroll.json?.data ?? payroll.json });
}
