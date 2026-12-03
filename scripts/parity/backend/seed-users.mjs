// Creates the demo organisation, one orchard and the demo users on a fresh local backend (docs/process/REAL_BACKEND.md).
// Run: node scripts/parity/backend/seed-users.mjs   (API at SHOOMLA_API, default http://localhost:5000)
// The platform admin is read from SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD, else from the backend's tracked dev `.env`
// (SHOOMLA_BACKEND_DIR, default C:/Users/user/Desktop/Shoomla Backend). Safe to run again: fixed clientUuids, and a
// user who can already log in is skipped.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const API = process.env.SHOOMLA_API ?? 'http://localhost:5000';
const PASSWORD = 'demo1234';
const BACKEND_DIR = process.env.SHOOMLA_BACKEND_DIR ?? 'C:/Users/user/Desktop/Shoomla Backend';

function backendEnv(key) {
  if (process.env[key]) return process.env[key];
  const line = readFileSync(join(BACKEND_DIR, '.env'), 'utf8')
    .split(/\r?\n/)
    .find((l) => l.startsWith(`${key}=`));
  if (!line) throw new Error(`${key} is not set and not in ${BACKEND_DIR}/.env`);
  return line.slice(key.length + 1);
}

async function call(method, path, body, token) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${JSON.stringify(json?.error ?? json)}`);
  return json.data;
}

// The login throttle (AUTH_THROTTLE_LIMIT, 10 a minute) answers 429 with Retry-After: wait it out instead of reading
// it as a wrong password.
async function tryLogin(email) {
  for (;;) {
    const res = await fetch(`${API}/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: PASSWORD }),
    });
    if (res.status !== 429) return res.ok ? (await res.json()).data.accessToken : null;
    const wait = Number(res.headers.get('Retry-After') ?? 60);
    console.log(`login throttled, waiting ${wait} s`);
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
}

const tokenOf = (url) => new URL(url).searchParams.get('token');

const ORG_UUID = '5e0d0000-0000-4000-8000-000000000001';
const FARM_UUID = '5e0d0000-0000-4000-8000-000000000002';
const OWNER = { name: 'Sahib Əliyev', email: 'sahib@shoomla.az' };
const USERS = [
  { role: 'ACCOUNTANT', name: 'Mühasib', email: 'muhasib@shoomla.az', n: 11 },
  { role: 'MANAGER', name: 'Menecer', email: 'menecer@shoomla.az', n: 12 },
  { role: 'AGRONOMIST', name: 'Aqronom', email: 'aqronom@shoomla.az', n: 13 },
  { role: 'OPERATOR', name: 'Operator', email: 'operator@shoomla.az', n: 14 },
  { role: 'VIEWER', name: 'Baxış', email: 'baxis@shoomla.az', n: 15 },
];
const uuidOf = (n) => `5e0d0000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;

const platform = (
  await call('POST', '/v1/platform/auth/login', {
    email: backendEnv('SUPER_ADMIN_EMAIL'),
    password: backendEnv('SUPER_ADMIN_PASSWORD'),
  })
).accessToken;

const created = await call(
  'POST',
  '/v1/platform/organizations',
  { clientUuid: ORG_UUID, name: 'Shoomla Demo', owner: OWNER },
  platform,
);
const orgId = created.organization.id;
console.log(`org ${orgId} owner ${created.owner.id}`);

async function setPassword(userId, firstLink) {
  const link =
    firstLink ??
    (await call('POST', `/v1/platform/organizations/${orgId}/users/${userId}/invite-link`, undefined, platform)).url;
  await call('POST', '/v1/auth/reset-password', { token: tokenOf(link), password: PASSWORD });
}

let owner = await tryLogin(OWNER.email);
if (!owner) {
  await setPassword(created.owner.id, created.inviteLink?.url);
  owner = await tryLogin(OWNER.email);
}
console.log(`owner ${OWNER.email}: ${owner ? 'ok' : 'FAILED'}`);

const farm = await call('POST', '/v1/farms', { clientUuid: FARM_UUID, name: 'Demo Bağı', location: 'Quba' }, owner);
console.log(`farm ${farm.id} ${farm.name}`);

for (const u of USERS) {
  if (await tryLogin(u.email)) {
    console.log(`${u.role} ${u.email}: already set`);
    continue;
  }
  const user = await call(
    'POST',
    '/v1/users',
    { clientUuid: uuidOf(u.n), name: u.name, email: u.email, role: u.role, scope: { allFarms: true, farmIds: [] } },
    owner,
  );
  await setPassword(user.id);
  console.log(`${u.role} ${u.email}: ${(await tryLogin(u.email)) ? 'ok' : 'FAILED'}`);
}
