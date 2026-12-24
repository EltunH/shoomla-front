// Roles, sent straight to the API: what each role's level refuses, and money keys in the answers of a reader without SEE_MONEY.
// A write carries a key no DTO knows (`bs6`) or an id nobody has, so an allowed one ends at 422 / 404 and stores nothing; the
// guards answer 403 before the body is read. The oracle is the caller's own /me (levels and toggles), not the backend's table.
// Usage: node scripts/security/roles.mjs [track, default c]
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  bodyOf,
  call,
  check,
  finish,
  harvest,
  kindOf,
  makeUser,
  operations,
  platformToken,
  sample,
  schemaOf,
  signIn,
} from './lib.mjs';

const track = process.argv[2] ?? 'c';
const owner = await signIn(`sahib.${track}@shoomla.az`);
const platform = await platformToken();
const ownerMe = (await call('GET', '/auth/me', { token: owner })).data;
const sizes = [];
for (const { id } of ownerMe.farms)
  sizes.push([
    id,
    (await call('GET', `/parcels?farmId=${id}&limit=100`, { token: owner })).data.length,
  ]);
const farm = sizes.sort((a, b) => b[1] - a[1])[0][0];
const ids = await harvest(owner, [farm]);
const today = new Date().toISOString().slice(0, 10);

// ---- the nav module of a path, by its first words (the app's modules, src/shared/config/routes.ts)
const MODULE = [
  [/^\/(users|roles|custom-roles)/, 'users'],
  [/^\/audit/, 'audit'],
  [/^\/farm-settings/, 'settings'],
  [
    /^\/parcels\/\{id\}\/field-materials|^\/parcels\/\{id\}\/rows\/\{rowNo\}\/materials/,
    'orchards',
  ],
  [/^\/(farms|parcels|tenure)/, 'orchards'],
  [/^\/(lakes|irrigation)/, 'irrigation'],
  [/^\/(plantings|seasons|varieties\/\{id\}\/color)/, 'plantings'],
  [/^\/(work-entries|attendance-days|imports\/work-entries)/, 'fieldWork'],
  [/^\/(machines|machine-types|fuel)/, 'machinery'],
  [/^\/(materials\/catalog|imports)/, 'registry'],
  [/^\/(materials|purchases|price-overrides|stock|tara)/, 'materials'],
  [/^\/agro-/, 'agronomy'],
  [/^\/dashboard/, 'dashboard'],
  [/^\/alerts/, 'alerts'],
  [/^\/(finance|cash-|accounts|payments|balances|inter-farm)/, 'finance'],
  [
    /^\/(units|loss-reasons|product|varieties|task-types|fin-categories|worker-categories|employees|parties)/,
    'registry',
  ],
];
const moduleOf = (path) => MODULE.find(([pattern]) => pattern.test(path))?.[1];
const OWNER_ONLY = new Set(['users', 'audit', 'settings']);
const skip = (path) =>
  path.startsWith('/platform') || path.startsWith('/auth') || path === '/health';

const sampleQuery = (path, p) => {
  const schema = schemaOf(p.schema) ?? {};
  if (p.name === 'farmId') return farm;
  if (schema.format === 'uuid') return ids[kindOf(path, p.name)]?.[0] ?? randomUUID();
  if (schema.enum) return schema.enum[0];
  if (p.name === 'month') return today.slice(0, 7);
  if (p.name === 'year') return today.slice(0, 4);
  if (p.name === 'q') return 'ba';
  return schema.minimum ?? schema.example ?? today;
};
const urls = (path, op, real) => {
  const required = (op.parameters ?? []).filter(
    (p) => p.in === 'query' && (p.required || p.name === 'farmId'),
  );
  const search = new URLSearchParams(required.map((p) => [p.name, String(sampleQuery(path, p))]));
  const param = path.match(/\{(\w+)\}/)?.[1];
  const picks =
    real && param && param !== 'farmId' ? (ids[kindOf(path, param)] ?? []).slice(0, 6) : [];
  const fill = (id) =>
    path
      .replace('{rowNo}', '1')
      .replace('{day}', today)
      .replace('{role}', 'VIEWER')
      .replace('{module}', 'orchards')
      .replace('{key}', 'DELETE')
      .replace('{farmId}', farm)
      .replace(/\{\w+\}/g, () => id ?? randomUUID()) + (search.size ? `?${search}` : '');
  return picks.length ? picks.map(fill) : [fill()];
};

// ---- two custom roles, every toggle off: every module «Baxış», and every module «Tam» (a writer who sees no money)
const clean = [];
async function customRole(name, level) {
  const made = await call('POST', '/custom-roles', {
    token: owner,
    body: { clientUuid: randomUUID(), name: `BS6 ${name} ${Date.now().toString(36)}` },
  });
  if (made.status >= 300)
    throw new Error(`custom role ${made.status} ${JSON.stringify(made.error)}`);
  const roleId = made.data.customRole.id;
  for (const { id: farmId } of ownerMe.farms.filter((each) => each.status === 'ACTIVE')) {
    const read = await call('GET', `/roles?farmId=${farmId}`, { token: owner });
    const row = read.data.find((role) => JSON.stringify(role).includes(roleId));
    let { updatedAt } = row;
    for (const module of [
      'dashboard',
      'orchards',
      'irrigation',
      'plantings',
      'fieldWork',
      'machinery',
      'materials',
      'agronomy',
      'finance',
      'registry',
      'alerts',
    ]) {
      const set = await call('PUT', `/roles/${roleId}/modules/${module}`, {
        token: owner,
        body: {
          farmId,
          level: module === 'dashboard' || module === 'alerts' ? 'VIEW' : level,
          updatedAt,
        },
      });
      if (set.status >= 300)
        console.log(`note: level ${module}: ${set.status} ${JSON.stringify(set.error)}`);
      else updatedAt = set.data.updatedAt ?? set.data.role?.updatedAt ?? updatedAt;
    }
  }
  clean.push(async () => {
    const gone = await call('DELETE', `/custom-roles/${roleId}`, { token: owner });
    check('the test role is put away', gone.status < 300, gone.status);
  });
  const user = await makeUser(owner, platform, ownerMe.orgId, {
    name: `BS6 ${name}`,
    email: `bs6.${name}.${Date.now().toString(36)}@shoomla.az`,
    role: made.data.role,
    customRoleId: roleId,
  });
  clean.unshift(async () => {
    const { data } = await call('GET', `/users/${user.id}`, { token: owner });
    await call('PATCH', `/users/${user.id}`, {
      token: owner,
      body: { updatedAt: data.updatedAt, role: 'VIEWER', customRoleId: null },
    });
    const off = await user.off();
    check('the test user is put away', off.status < 300, off.status);
  });
  return signIn(user.email);
}

const specKeys = readFileSync(
  `${process.env.SHOOMLA_BACKEND_DIR ?? 'C:/Users/user/Desktop/Shoomla Backend'}/test/auth/money-sweep.spec.ts`,
  'utf8',
)
  .match(/const MONEY_KEYS = \[([\s\S]*?)\n\]/)[1]
  .split('\n')
  .flatMap((line) => line.match(/^\s*'([\w.]+)'/)?.[1] ?? []);
const MONEY = new Set(specKeys);
// Beside the backend's own list: names that sound like money, so a key missing from that list is seen too.
const LIKE =
  /qepik|amount|price|cost|salary|wage|debt|rate(E4)?$|paid$|owed|revenue|profit|margin/i;
/** Money found in an answer: `path = value`, null and booleans left out. */
function moneyIn(value, path = '', out = new Map()) {
  if (Array.isArray(value)) for (const item of value) moneyIn(item, `${path}[]`, out);
  else if (value && typeof value === 'object') {
    // An audit line or an alert figure names its field as data.
    if (
      typeof value.field === 'string' &&
      (MONEY.has(value.field) || LIKE.test(value.field)) &&
      (value.old ?? value.new ?? null) !== null
    )
      out.set(`${path}{field:${value.field}}`, value.new ?? value.old);
    for (const [key, item] of Object.entries(value)) {
      if (
        item !== null &&
        typeof item !== 'object' &&
        typeof item !== 'boolean' &&
        (MONEY.has(key) || LIKE.test(key))
      )
        out.set(`${path}.${key}`, item);
      moneyIn(item, `${path}.${key}`, out);
    }
  }
  return out;
}

const people = [];
for (const name of ['muhasib', 'menecer', 'aqronom', 'operator', 'baxis'])
  people.push([name, await signIn(`${name}.${track}@shoomla.az`)]);
try {
  people.push(['custom', await customRole('reader', 'VIEW')]);
  people.push(['writer', await customRole('writer', 'FULL')]);
  const ownerMoney = new Map();
  for (const [name, token] of [['sahib', owner], ...people]) {
    const me = (await call('GET', '/auth/me', { token })).data;
    const rights = me.permissions.find((entry) => entry.farmId === farm);
    const toggles = rights.toggles.map((toggle) => `${toggle.module}.${toggle.key}`);
    const seesMoney = name === 'sahib' || toggles.includes('finance.SEE_MONEY');
    console.log(
      `\n${name}: ${Object.entries(rights.modules)
        .map(([module, level]) => `${module} ${level}`)
        .join(', ')} | ${toggles.join(', ')}`,
    );
    const wrong = [];
    const totals = { refusedWrites: 0, passedWrites: 0, refusedReads: 0, readsOk: 0, server: 0 };
    for (const { method, path, op } of operations) {
      if (skip(path)) continue;
      const module = moduleOf(path);
      const level = rights.modules[module];
      if (method === 'GET') continue;
      const body = bodyOf(op) ? { farmId: farm, bs6: true } : undefined;
      const answer = await call(method, urls(path, op, false)[0], { token, body });
      if (answer.status < 300) wrong.push(`WROTE ${method} ${path} ${answer.status}`);
      if (answer.status >= 500)
        totals.server += wrong.push(`${method} ${path} ${answer.status}`) ? 1 : 0;
      if (answer.status === 403) totals.refusedWrites += 1;
      else {
        totals.passedWrites += 1;
        const mayWrite = name === 'sahib' || (level === 'FULL' && !OWNER_ONLY.has(module));
        if (!mayWrite)
          wrong.push(
            `${method} ${path} passes the guard with ${module} ${level} (${answer.status})`,
          );
      }
    }
    const money = new Map();
    for (const { method, path, op } of operations) {
      if (method !== 'GET' || skip(path)) continue;
      const level = rights.modules[moduleOf(path)];
      const variants =
        path === '/exports' || path === '/exports/preview'
          ? exportUrls(path, op)
          : urls(path, op, true);
      for (const url of variants) {
        const answer = await call('GET', url, { token });
        if (answer.status >= 500) wrong.push(`GET ${path} ${answer.status}`);
        if (answer.status === 403) totals.refusedReads += 1;
        if (answer.status !== 200) continue;
        totals.readsOk += 1;
        if (level === 'NONE' && url === variants[0])
          wrong.push(`GET ${path} answers with ${moduleOf(path)} NONE`);
        const found =
          answer.data === undefined ? new Map() : moneyIn(answer.data, '', moneyIn(answer.meta));
        for (const [key, value] of found) money.set(`${path} ${key}`, value);
        // A file: its money columns are named in the header.
        const file = answer.data?.content ?? (answer.data === undefined ? answer.text : '');
        const header = String(file).split('\r\n')[0];
        if (/₼|məbləğ|qiymət|maaş|dəyər|borc/i.test(header))
          money.set(`${url.replace(/farmId=[^&]+&?/, '')} header`, header.slice(0, 200));
      }
    }
    // The previews answer figures and write nothing: a well-formed body with our own records; the answer or the refusal is read.
    for (const { method, path, op } of operations) {
      if (method !== 'POST' || !path.includes('preview') || skip(path)) continue;
      const body = sample(bodyOf(op), path, (field) =>
        field === 'farmId' ? farm : (ids[kindOf(path, field)]?.[0] ?? randomUUID()),
      );
      const answer = await call(method, urls(path, op, true)[0], { token, body });
      totals.previews = (totals.previews ?? 0) + (answer.status < 300 ? 1 : 0);
      for (const [key, value] of moneyIn(answer.data ?? answer.error?.details))
        money.set(`POST ${path} ${answer.status} ${key}`, value);
    }
    if (name === 'sahib') for (const [key, value] of money) ownerMoney.set(key, value);
    console.log(
      `${name}: ${JSON.stringify(totals)}, money keys ${money.size} of ${ownerMoney.size}`,
    );
    for (const line of wrong) console.log(`  LOOK ${line}`);
    if (!seesMoney) for (const [key, value] of money) console.log(`  MONEY ${key} = ${value}`);
    check(`${name}: no write went through`, !wrong.some((line) => line.startsWith('WROTE')));
    check(`${name}: no server error`, !wrong.some((line) => / 5\d\d$/.test(line)));
  }
} finally {
  for (const step of clean) await step();
}
function exportUrls(path, op) {
  const types = schemaOf(op.parameters.find((p) => p.name === 'type').schema).enum;
  return types.map(
    (type) =>
      `${path}?type=${type}&farmId=${farm}${/tabel/.test(type) ? `&month=${today.slice(0, 7)}` : ''}`,
  );
}
finish();
