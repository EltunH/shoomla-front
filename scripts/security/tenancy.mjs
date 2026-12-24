// Tenancy: ids of another organisation (and of an orchard outside the caller's scope) in every place a request can carry one.
// The proof is a comparison: a foreign id must answer exactly as an id nobody has. Every request carries at least one id the
// caller may not use, so a refusal writes nothing; a 2xx to a write is reported and has to be looked at.
// Usage: node scripts/security/tenancy.mjs [victim track, default b] [caller track, default c]
import { randomUUID } from 'node:crypto';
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
  shapeOf,
  signIn,
} from './lib.mjs';

const [victim = 'b', caller = 'c'] = process.argv.slice(2);
const owner = await signIn(`sahib.${caller}@shoomla.az`);
const foreignOwner = await signIn(`sahib.${victim}@shoomla.az`);
const me = (await call('GET', '/auth/me', { token: owner })).data;
const own = await harvest(owner);
const foreign = await harvest(foreignOwner);
const count = (ids) =>
  Object.entries(ids)
    .map(([kind, list]) => `${kind} ${list.length}`)
    .join(', ');
console.log(`own: ${count(own)}\nforeign: ${count(foreign)}\n`);

const today = new Date().toISOString().slice(0, 10);
const isUuid = (schema) => schema?.format === 'uuid';

const idFields = (node, path, field = '', out = new Set(), depth = 0) => {
  const schema = schemaOf(node) ?? {};
  if (depth > 6) return out;
  for (const part of [...(schema.allOf ?? []), ...(schema.oneOf ?? []), ...(schema.anyOf ?? [])])
    idFields(part, path, field, out, depth + 1);
  if (isUuid(schema)) out.add(field);
  if (schema.type === 'array') idFields(schema.items, path, field, out, depth + 1);
  for (const [key, value] of Object.entries(schema.properties ?? {}))
    idFields(value, path, key, out, depth + 1);
  return out;
};
const skip = (path) =>
  path.startsWith('/platform') || path.startsWith('/auth') || path === '/health';

/**
 * Sends each request twice, with ids of `theirs` and with ids nobody has, and compares. `farm`: the caller's own farm, named
 * wherever a farm is needed and is not the id under test.
 */
async function compare(label, token, mine, theirs, farm) {
  const totals = { reads: 0, pathWrites: 0, bodyIds: 0, queryIds: 0 };
  const noSample = new Set();
  const same = [];
  const unread = [];
  const theirIds = new Set(Object.values(theirs).flat());
  const judge = (name, seen, control, ids) => {
    const leaked = [...theirIds].filter((id) => !ids.includes(id) && seen.text.includes(id));
    const equal =
      seen.status < 300 && control.status < 300
        ? seen.text.replace(/"requestId":"[^"]+"/, '').length ===
          control.text.replace(/"requestId":"[^"]+"/, '').length
        : shapeOf(seen, ...ids) === shapeOf(control, ...ids);
    if (leaked.length > 0 || !equal)
      check(`${label} ${name}`, false, {
        foreign: shapeOf(seen).slice(0, 300),
        unknown: shapeOf(control).slice(0, 300),
        leaked: leaked.length,
      });
    else same.push(`${name} ${seen.status}`);
    // Stopped by the DTO before the id was looked up: equal, but it proves nothing about the id.
    if (
      seen.status === 422 &&
      Array.isArray(seen.error?.details) &&
      seen.error.details[0]?.constraints
    )
      unread.push(`${name} (${seen.error.details.map((d) => d.field).join(', ')})`);
    if (seen.status >= 500)
      check(
        `${label} ${name} answers without a server error`,
        false,
        `${seen.status} ${seen.error?.requestId}`,
      );
    return seen;
  };

  for (const { method, path, op } of operations) {
    if (skip(path)) continue;
    const params = [...path.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);
    const query = (op.parameters ?? []).filter((p) => p.in === 'query');
    const body = bodyOf(op);
    const url = (idFor, farmId, extra = {}) => {
      const filled = path.replace(/\{(\w+)\}/g, (_, name) => idFor(name));
      const search = new URLSearchParams();
      for (const p of query) {
        if (p.name === 'farmId') search.set('farmId', farmId);
        else if (p.required) search.set(p.name, String(sampleQuery(path, p, mine)));
      }
      for (const [key, value] of Object.entries(extra)) search.set(key, value);
      return `${filled}${search.size ? `?${search}` : ''}`;
    };
    const plain = { rowNo: '1', day: today, role: 'VIEWER', module: 'land', key: 'EXPORT' };
    const idIn = (ids, unknown) => (name) =>
      plain[name] ?? (unknown ? randomUUID() : (ids[kindOf(path, name)]?.[0] ?? randomUUID()));
    const ownBody = (over = {}) =>
      body
        ? sample(
            body,
            path,
            (field) =>
              over[field] ??
              (field === 'clientUuid'
                ? randomUUID()
                : field === 'farmId'
                  ? farm
                  : (mine[kindOf(path, field)]?.[0] ?? randomUUID())),
          )
        : undefined;

    // 1. The foreign id in the path, the caller's own farm beside it.
    const idParam = params.find((name) => plain[name] === undefined && name !== 'farmId');
    if (idParam) {
      const kind = kindOf(path, idParam);
      const id = theirs[kind]?.[0];
      if (!id) noSample.add(kind ?? path);
      else {
        const unknown = randomUUID();
        const one = (value) => (name) =>
          name === idParam ? value : (plain[name] ?? (name === 'farmId' ? farm : randomUUID()));
        const send = (value) => call(method, url(one(value), farm), { token, body: ownBody() });
        judge(`${method} ${path} {${idParam}}`, await send(id), await send(unknown), [id, unknown]);
        totals[method === 'GET' ? 'reads' : 'pathWrites'] += 1;
      }
    }
    // 2. The foreign farm in the path or the query.
    if (query.some((p) => p.name === 'farmId') || params.includes('farmId')) {
      const id = theirs.farm[0];
      const unknown = randomUUID();
      const send = (value) =>
        call(
          method,
          url((name) => (name === 'farmId' ? value : idIn(theirs)(name)), value),
          { token, body: ownBody() },
        );
      const seen = judge(`${method} ${path} ?farmId`, await send(id), await send(unknown), [
        id,
        unknown,
      ]);
      // Three routes take the farm as a filter: the answer is the one of an unknown farm (compared above).
      const filter = ['/audit', '/users', '/search'].includes(path);
      if (seen.status < 300 && !filter)
        check(`${label} ${method} ${path} ?farmId is refused`, false, seen.status);
      totals.queryIds += 1;
    }
    // 3. Every other id key of the query.
    for (const p of query.filter(
      (q) => q.name !== 'farmId' && (schemaOf(q.schema)?.format === 'uuid' || /Id$/.test(q.name)),
    )) {
      const id = theirs[kindOf(path, p.name)]?.[0];
      if (!id) {
        noSample.add(kindOf(path, p.name) ?? `${path}?${p.name}`);
        continue;
      }
      const unknown = randomUUID();
      const send = (value) => call(method, url(idIn(mine), farm, { [p.name]: value }), { token });
      judge(`${method} ${path} ?${p.name}`, await send(id), await send(unknown), [id, unknown]);
      totals.queryIds += 1;
    }
    // 4. Every id key of the body, one at a time, the others the caller's own.
    if (!body) continue;
    for (const field of idFields(body, path)) {
      if (field === 'clientUuid') continue;
      const kind = kindOf(path, field);
      const id = theirs[kind]?.[0];
      if (!id) {
        noSample.add(kind ?? `${path} ${field}`);
        continue;
      }
      const unknown = randomUUID();
      const send = (value) =>
        call(method, url(idIn(mine), farm), { token, body: ownBody({ [field]: value }) });
      const control = await send(unknown);
      const seen = judge(`${method} ${path} body.${field}`, await send(id), control, [id, unknown]);
      if (seen.status < 300 && !/preview|dry/.test(path))
        check(
          `${label} ${method} ${path} body.${field} is refused`,
          false,
          `${seen.status} ${seen.text.slice(0, 200)}`,
        );
      totals.bodyIds += 1;
    }
  }
  const byStatus = {};
  for (const line of same) byStatus[line.slice(-3)] = (byStatus[line.slice(-3)] ?? 0) + 1;
  check(`${label}: ${JSON.stringify(totals)}, equal to an unknown id`, true, byStatus);
  console.log(`note: ${unread.length} stopped by the DTO before the id was read`);
  if (process.env.VERBOSE) console.log(unread.map((line) => `DTO ${line}`).join('\n'));
  if (noSample.size) console.log(`note: no foreign record for ${[...noSample].join(', ')}`);
  if (process.env.VERBOSE) console.log(same.join('\n'));
}
function sampleQuery(path, p, ids) {
  const schema = schemaOf(p.schema) ?? {};
  if (schema.format === 'uuid') return ids[kindOf(path, p.name)]?.[0] ?? randomUUID();
  if (schema.enum) return schema.enum[0];
  if (p.name === 'month') return today.slice(0, 7);
  if (schema.type === 'integer' || schema.type === 'number')
    return p.name === 'year' ? today.slice(0, 4) : (schema.minimum ?? 1);
  if (p.name === 'q') return 'ba';
  return schema.example ?? today;
}

await compare('org', owner, own, foreign, own.farm[0]);

// Everything the caller reads without naming a farm, and with `farmId=all`: no id of the other organisation in any answer.
const foreignIds = Object.entries(foreign).flatMap(([kind, ids]) =>
  ids.filter((id) => !own[kind]?.includes(id)),
);
let wide = 0;
for (const { method, path, op } of operations) {
  if (method !== 'GET' || skip(path) || path.includes('{')) continue;
  const query = (op.parameters ?? []).filter((p) => p.in === 'query');
  const search = new URLSearchParams();
  for (const p of query)
    if (p.name === 'farmId') search.set('farmId', 'all');
    else if (p.required) search.set(p.name, String(sampleQuery(path, p, own)));
  const answer = await call('GET', `${path}${search.size ? `?${search}` : ''}`, { token: owner });
  const hits = foreignIds.filter((id) => answer.text.includes(id));
  if (hits.length) check(`org GET ${path} farmId=all`, false, `${hits.length} foreign ids`);
  if (answer.status === 200) wide += 1;
}
check(`org: ${wide} reads over all farms hold no foreign id`, true);

// Inside one organisation: a user of one orchard and the ids of the other, in both directions (records of either side).
const platform = await platformToken();
const sizes = [];
for (const id of own.farm)
  sizes.push([
    id,
    (await call('GET', `/parcels?farmId=${id}&limit=100`, { token: owner })).data.length,
  ]);
const [first, second] = sizes.sort((a, b) => b[1] - a[1]).map(([id]) => id);
for (const [mineFarm, otherFarm] of [
  [first, second],
  [second, first],
]) {
  const mail = `bs6.scope.${Date.now().toString(36)}@shoomla.az`;
  const scoped = await makeUser(owner, platform, me.orgId, {
    name: 'BS6 scope',
    email: mail,
    role: 'ACCOUNTANT',
    farmIds: [mineFarm],
  });
  try {
    const token = await signIn(mail);
    const mineOnly = await harvest(owner, [mineFarm]);
    const other = await harvest(owner, [otherFarm]);
    for (const kind of Object.keys(other))
      other[kind] = other[kind].filter((id) => !mineOnly[kind]?.includes(id));
    await compare(mineFarm === first ? 'scope 1' : 'scope 2', token, mineOnly, other, mineFarm);
  } finally {
    check('scope: the test user is switched off', (await scoped.off()).status < 300);
  }
}
finish();
