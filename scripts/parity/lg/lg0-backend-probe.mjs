// Group LG step LG0: what the local real backend answers on `GET /v1/audit` (docs/process/REAL_BACKEND.md), for the map
// `wiki/prototype/Audit Logic.md`. Logs in ONCE per role (the API throttles logins: 10 a minute) and reuses the token;
// the owner reads the default window and every filter, the other roles the default window, Aqronom / Operator the 403.
// Prints status, meta, the distinct modules / operations and a trimmed sample row.
// Usage: node scripts/parity/lg/lg0-backend-probe.mjs [apiUrl] > scripts/parity/lg/out/lg0-backend.txt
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

/** The page in short: status, meta, distinct modules and operations, the first row; an error body as it came. */
const brief = (a) => {
  const items = a.json?.data?.items ?? (Array.isArray(a.json?.data) ? a.json.data : null);
  if (a.status !== 200 || !items) return { status: a.status, body: a.json };
  const meta = a.json?.meta ?? Object.fromEntries(Object.entries(a.json?.data ?? {}).filter(([k]) => k !== 'items'));
  return {
    status: a.status,
    meta,
    n: items.length,
    modules: [...new Set(items.map((r) => r.sourceModule))],
    operations: [...new Set(items.map((r) => r.operation))],
    kinds: [...new Set(items.map((r) => r.actorKind))],
    first: items[0] ?? null,
    last: items.at(-1)?.occurredAt ?? null,
  };
};

async function login(email) {
  const answer = await call('POST', '/auth/login', null, { email, password: 'demo1234' });
  const token = answer.json?.data?.accessToken;
  if (!token) show(`${email} login`, { status: answer.status, body: answer.json });
  return token;
}

const now = new Date();
const iso = (d) => d.toISOString().replace(/\.\d{3}Z$/, 'Z');
const dayAgo = (n) => iso(new Date(now.getTime() - n * 864e5));

// Owner: the default window and each filter.
const owner = await login('sahib@shoomla.az');
if (owner) {
  const me = await call('GET', '/auth/me', owner);
  const meData = me.json?.data ?? {};
  const farmId = meData.farms?.[0]?.id ?? meData.farmIds?.[0];
  const actorId = meData.id ?? meData.user?.id;
  show('sahib me', { actorId, farmId, role: meData.role ?? meData.user?.role });
  const probes = [
    ['default', ''],
    ['limit 100', '?limit=100'],
    ['page 2 limit 5', '?limit=5&page=2'],
    ['limit 101 (over cap)', '?limit=101'],
    ['from 400 days', `?from=${dayAgo(400)}`],
    ['from to explicit +04:00', '?from=2026-11-01T00:00:00%2B04:00&to=2026-12-31T23:59:59%2B04:00'],
    ['from > to', `?from=${dayAgo(1)}&to=${dayAgo(5)}`],
    ['from future, no to', `?from=${iso(new Date(now.getTime() + 864e5))}`],
    ['from bare day', '?from=2026-11-01'],
    ['from zoneless', '?from=2026-11-01T00:00:00'],
    ['q giriş (no hits expected)', '?q=giri%C5%9F'],
    ['q login', '?q=login'],
    ['q sahib', '?q=sahib'],
    ['q ab (too short)', '?q=ab'],
    ['q --- (no letters)', '?q=---'],
    ['module auth', '?module=auth'],
    ['module land + finance', '?module=land&module=finance'],
    ['module unknown', '?module=nope'],
    ['operation login', '?operation=login'],
    ['actorId me', actorId ? `?actorId=${actorId}` : '?actorId=bad'],
    ['actorId not uuid', '?actorId=abc'],
    ['farmId', farmId ? `?farmId=${farmId}` : '?farmId=bad'],
    ['rejected true', `?rejected=true&from=${dayAgo(400)}`],
    ['rejected false', '?rejected=false'],
    ['rejected yes (bad)', '?rejected=yes'],
  ];
  for (const [tag, query] of probes) show(`sahib ${tag}`, brief(await call('GET', `/audit${query}`, owner)));
  const wide = await call('GET', `/audit?from=${dayAgo(400)}&limit=100`, owner);
  // `data` is the row array itself (the 2026-12-03 run read `data.items` here and printed the last four lines empty;
  // not re-run: one login per role).
  const items = Array.isArray(wide.json?.data) ? wide.json.data : (wide.json?.data?.items ?? []);
  show('sahib 400 days sample diffs', items.filter((r) => r.diff?.length).slice(0, 4).map((r) => ({ module: r.sourceModule, operation: r.operation, diff: r.diff, reason: r.reason, docNo: r.docNo, farmId: r.farmId })));
  show('sahib 400 days all modules', [...new Set(items.map((r) => r.sourceModule))]);
  show('sahib 400 days all operations', [...new Set(items.map((r) => r.operation))]);
  show('sahib 400 days refusal sample', items.filter((r) => r.errorCode).slice(0, 2));
}

// The other readers: default window (narrowed by module cells and farms) and a wide window.
for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az']) {
  const token = await login(email);
  if (!token) continue;
  show(`${email} default`, brief(await call('GET', '/audit', token)));
  show(`${email} 400 days`, brief(await call('GET', `/audit?from=${dayAgo(400)}&limit=100`, token)));
  show(`${email} module auth`, brief(await call('GET', '/audit?module=auth', token)));
}

// Aqronom and Operator: 403.
for (const email of ['aqronom@shoomla.az', 'operator@shoomla.az']) {
  const token = await login(email);
  if (!token) continue;
  show(`${email} default`, brief(await call('GET', '/audit', token)));
}
