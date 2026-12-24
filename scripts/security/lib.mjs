// Shared parts of the security checks (docs/backend/sync-2026-12/bs6-security.md). They talk to the local backend only: any
// other host stops the run before the first request.
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

/** The one place a base URL enters these scripts. */
export function localOnly(value) {
  const url = new URL(value);
  if (url.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    throw new Error(`refused: ${url.origin} is not this machine`);
  }
  return url.origin;
}
export const API = localOnly(process.env.SHOOMLA_API ?? 'http://localhost:5000');
export const APP = localOnly(process.env.SHOOMLA_APP ?? 'http://localhost:5193');
/** The API's APP_PUBLIC_URL: the only Origin its cookie routes take. */
export const ORIGIN = localOnly(process.env.SHOOMLA_APP_ORIGIN ?? 'http://localhost:5180');
export const PASSWORD = 'demo1234';
export const openapi = JSON.parse(
  readFileSync(new URL('../../api/openapi.json', import.meta.url), 'utf8'),
);

let failed = 0;
let passed = 0;
export function check(name, ok, seen = '') {
  if (ok) passed += 1;
  else failed += 1;
  console.log(
    `${ok ? 'PASS' : 'FAIL'} ${name}${seen === '' ? '' : ` :: ${typeof seen === 'string' ? seen : JSON.stringify(seen)}`}`,
  );
}
export function finish() {
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}

/** One request; the answer with its headers and raw text. */
export async function call(method, path, { token, body, headers = {} } = {}) {
  const res = await fetch(`${API}/v1${path}`, {
    method,
    redirect: 'manual',
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // A CSV file or an empty answer.
  }
  return {
    status: res.status,
    headers: res.headers,
    text,
    data: json?.data,
    meta: json?.meta,
    error: json?.error,
  };
}

export async function signIn(email, password = PASSWORD, extra = {}) {
  const answer = await call('POST', '/auth/login', {
    body: { email, password, ...extra },
    headers: { Origin: ORIGIN },
  });
  if (answer.status !== 200)
    throw new Error(`login ${email}: ${answer.status} ${JSON.stringify(answer.error)}`);
  return answer.data.accessToken;
}

export function backendEnv(key) {
  if (process.env[key]) return process.env[key];
  const dir = process.env.SHOOMLA_BACKEND_DIR ?? 'C:/Users/user/Desktop/Shoomla Backend';
  const line = readFileSync(`${dir}/.env`, 'utf8')
    .split(/\r?\n/)
    .find((l) => l.startsWith(`${key}=`));
  if (!line) throw new Error(`${key} is not set`);
  return line.slice(key.length + 1);
}
export async function platformToken() {
  const answer = await call('POST', '/platform/auth/login', {
    body: { email: backendEnv('SUPER_ADMIN_EMAIL'), password: backendEnv('SUPER_ADMIN_PASSWORD') },
  });
  if (answer.status !== 200) throw new Error(`platform login: ${answer.status}`);
  return answer.data.accessToken;
}

/** A user of the caller's organisation with a known password; `off` switches it off again (users have no DELETE). */
export async function makeUser(
  owner,
  platform,
  orgId,
  { name, email, role, customRoleId, farmIds },
) {
  const made = await call('POST', '/users', {
    token: owner,
    body: {
      clientUuid: randomUUID(),
      name,
      email,
      role,
      ...(customRoleId ? { customRoleId } : {}),
      scope: farmIds ? { allFarms: false, farmIds } : { allFarms: true, farmIds: [] },
    },
  });
  if (made.status >= 300)
    throw new Error(`user ${email}: ${made.status} ${JSON.stringify(made.error)}`);
  const { id } = made.data;
  const link = await call('POST', `/platform/organizations/${orgId}/users/${id}/invite-link`, {
    token: platform,
  });
  const token = new URL(link.data.url).searchParams.get('token');
  const set = await call('POST', '/auth/reset-password', { body: { token, password: PASSWORD } });
  if (set.status >= 300)
    throw new Error(`password ${email}: ${set.status} ${JSON.stringify(set.error)}`);
  return {
    id,
    email,
    inviteToken: token,
    off: () => call('POST', `/users/${id}/deactivate`, { token: owner }),
  };
}

/** Every operation of the contract: `{ method, path, op }`, the path without `/v1`. */
export const operations = Object.entries(openapi.paths).flatMap(([path, methods]) =>
  Object.entries(methods).map(([method, op]) => ({
    method: method.toUpperCase(),
    path: path.replace(/^\/v1/, ''),
    op,
  })),
);
export const schemaOf = (node) =>
  node?.$ref ? openapi.components.schemas[node.$ref.split('/').pop()] : node;
export const bodyOf = (op) => op.requestBody?.content?.['application/json']?.schema;

// Lists that give the ids: kind -> the paths to read (`F` = the farm).
const LISTS = {
  farm: ['/farms?limit=100'],
  parcel: ['/parcels?farmId=F&limit=50'],
  lake: ['/lakes?farmId=F&limit=50'],
  unit: ['/units?limit=100'],
  lossReason: ['/loss-reasons?farmId=F&limit=50'],
  productCategory: ['/product-categories?farmId=F&limit=50'],
  product: ['/products?farmId=F&limit=50'],
  variety: ['/varieties?farmId=F&limit=50'],
  taskType: ['/task-types?farmId=F&limit=50'],
  finCategory: ['/fin-categories?farmId=F&limit=50'],
  workerCategory: ['/worker-categories?farmId=F&limit=50'],
  employee: ['/employees?farmId=F&limit=50'],
  party: [
    '/parties?farmId=F&limit=50&type=SUPPLIER',
    '/parties?farmId=F&limit=50&type=CUSTOMER',
    '/parties?farmId=F&limit=50&type=LANDOWNER',
  ],
  planting: ['/plantings?farmId=F&limit=50'],
  season: ['/seasons?farmId=F&limit=50'],
  material: ['/materials/catalog?farmId=F&limit=50'],
  purchase: ['/purchases?farmId=F&limit=50'],
  batch: ['/materials/batches?farmId=F&limit=50'],
  stocktake: ['/stocktakes?farmId=F&limit=50'],
  fieldMaterial: ['/materials/field?farmId=F&limit=50'],
  disposal: ['/stock-disposals?farmId=F&limit=50'],
  taraType: ['/tara-types?farmId=F&limit=50'],
  taraMove: ['/tara-moves?farmId=F&limit=50'],
  cashOperation: ['/cash-operations?farmId=F&limit=50'],
  opening: ['/finance/opening-balances?farmId=F&limit=50'],
  event: ['/finance/events?farmId=F&limit=100'],
  payment: ['/payments?farmId=F&limit=50'],
  sale: ['/finance/events?farmId=F&limit=50&kind=INCOME'],
  lot: ['/finance/lots?farmId=F&limit=50'],
  storageLot: ['/finance/storage-lots?farmId=F'],
  machine: ['/machines?farmId=F&limit=50'],
  machineType: ['/machine-types?farmId=F&limit=50'],
  workEntry: ['/work-entries?farmId=F&limit=50'],
  tank: ['/fuel-tanks?farmId=F&limit=50'],
  fuelMove: ['/fuel-moves?farmId=F&limit=50'],
  agroTask: ['/agro-tasks?farmId=F&limit=50'],
  irrigationPlan: ['/irrigation/plans?farmId=F&limit=50'],
  irrigationLog: ['/irrigation/journal?farmId=F&limit=50'],
  user: ['/users?limit=100'],
};
const PATH_KIND = [
  [/^\/farms\//, 'farm'],
  [/^\/parcels\//, 'parcel'],
  [/^\/lakes\//, 'lake'],
  [/^\/units\//, 'unit'],
  [/^\/loss-reasons\//, 'lossReason'],
  [/^\/product-categories\//, 'productCategory'],
  [/^\/products\//, 'product'],
  [/^\/varieties\//, 'variety'],
  [/^\/task-types\//, 'taskType'],
  [/^\/fin-categories\//, 'finCategory'],
  [/^\/worker-categories\//, 'workerCategory'],
  [/^\/(employees|balances\/employees)\//, 'employee'],
  [/^\/(parties|balances)\//, 'party'],
  [/^\/plantings\//, 'planting'],
  [/^\/seasons\//, 'season'],
  [/^\/materials\/catalog\//, 'material'],
  [/^\/materials\/field\//, 'fieldMaterial'],
  [/^\/purchases\//, 'purchase'],
  [/^\/stocktakes\//, 'stocktake'],
  [/^\/tara-types\//, 'taraType'],
  [/^\/tara\/receipts\//, 'taraMove'],
  [/^\/(cash-operations|cash-counts)\//, 'cashOperation'],
  [/^\/finance\/opening-balances\//, 'opening'],
  [/^\/finance\/(events|write-offs|damage-entries)\//, 'event'],
  [/^\/payments\//, 'payment'],
  [/^\/finance\/sales\//, 'sale'],
  [/^\/finance\/lots\//, 'lot'],
  [/^\/finance\/storage-lots\//, 'storageLot'],
  [/^\/machines\//, 'machine'],
  [/^\/work-entries\//, 'workEntry'],
  [/^\/fuel-tanks\//, 'tank'],
  [/^\/fuel-moves\//, 'fuelMove'],
  [/^\/agro-tasks\//, 'agroTask'],
  [/^\/irrigation\/plans\//, 'irrigationPlan'],
  [/^\/irrigation\/logs\//, 'irrigationLog'],
  [/^\/irrigation\/parcels\//, 'parcel'],
  [/^\/users\//, 'user'],
  [/^\/custom-roles\//, 'customRole'],
];
const FIELD_KIND = {
  lakeId: 'lake',
  waterLakeId: 'lake',
  ownerPartyId: 'party',
  partyId: 'party',
  plantingId: 'planting',
  targetParcelId: 'parcel',
  parcelIds: 'parcel',
  parcelId: 'parcel',
  seedlingProductId: 'product',
  productId: 'product',
  varietyId: 'variety',
  varietyIds: 'variety',
  materialId: 'material',
  recordId: 'workEntry',
  assignedById: 'employee',
  paidById: 'employee',
  receivedById: 'employee',
  requestedById: 'employee',
  handedOverById: 'employee',
  depositPersonId: 'employee',
  employeeId: 'employee',
  driverId: 'employee',
  responsibleId: 'employee',
  staffIds: 'employee',
  attendeeIds: 'employee',
  batchId: 'batch',
  toTypeId: 'taraType',
  machineId: 'machine',
  implementId: 'machine',
  tankId: 'tank',
  workEntryId: 'workEntry',
  recommendationId: 'agroTask',
  repeatOfId: 'agroTask',
  seasonId: 'season',
  lotId: 'lot',
  lotIds: 'lot',
  shipmentIds: 'sale',
  eventId: 'event',
  eventIds: 'event',
  targets: 'event',
  openingId: 'opening',
  lossReasonId: 'lossReason',
  taskTypeId: 'taskType',
  unitId: 'unit',
  farmId: 'farm',
  farmIds: 'farm',
  toFarmId: 'farm',
  fromFarmId: 'farm',
  counterFarmId: 'farm',
  sourceFarmId: 'farm',
  customRoleId: 'customRole',
  actorId: 'user',
  entityId: 'event',
  correctsId: 'event',
};
/** The kind of record the `{param}` of a path, or an id field of a query or body, names. */
export function kindOf(path, field) {
  if (field === 'farmId') return 'farm';
  if (field === 'id') return PATH_KIND.find(([pattern]) => pattern.test(path))?.[1];
  if (field === 'typeId') return /machine/.test(path) ? 'machineType' : 'taraType';
  if (field === 'categoryId') {
    if (/product/.test(path)) return 'productCategory';
    return /wage|employee/.test(path) ? 'workerCategory' : 'finCategory';
  }
  return FIELD_KIND[field];
}

/** The ids one owner can read, per kind, on the farms given (default: every farm). */
export async function harvest(token, farmIds) {
  const farms =
    farmIds ?? (await call('GET', '/farms?limit=100', { token })).data.map((farm) => farm.id);
  const ids = {};
  const add = (kind, id) => (ids[kind] ??= new Set()).add(id);
  for (const id of farms) add('farm', id);
  for (const [kind, paths] of Object.entries(LISTS)) {
    if (kind === 'farm') continue;
    for (const path of paths) {
      for (const farm of path.includes('=F') ? farms : [null]) {
        const { status, data } = await call('GET', path.replace('=F', `=${farm}`), { token });
        const rows = Array.isArray(data) ? data : (data?.items ?? data?.lots ?? data?.rows ?? []);
        if (status !== 200) console.log(`note: ${path} ${status}`);
        // Some lists give a joined id (`uuid:n`): the routes under test take a uuid.
        for (const row of rows) if (/^[0-9a-f-]{36}$/.test(row?.id)) add(kind, row.id);
      }
    }
  }
  const roles = await call('GET', `/roles?farmId=${farms[0]}`, { token });
  for (const role of JSON.stringify(roles.data ?? '').matchAll(
    /"(?:id|customRoleId)":"([0-9a-f-]{36})"/g,
  ))
    add('customRole', role[1]);
  return Object.fromEntries(Object.entries(ids).map(([kind, set]) => [kind, [...set]]));
}

/** An answer without what differs by chance: the request id, times and the ids sent. */
export function shapeOf(answer, ...sent) {
  let text = JSON.stringify({
    status: answer.status,
    error: { ...answer.error, requestId: undefined },
  });
  for (const id of sent) text = text.replaceAll(id, 'ID');
  return text;
}

/** A body that passes the DTO: required keys and every id key; `pick(field)` gives the ids. */
export function sample(node, path, pick, field = '', depth = 0) {
  const schema = schemaOf(node) ?? {};
  const variant = schema.allOf ?? schema.oneOf ?? schema.anyOf;
  if (variant) return sample(variant[0], path, pick, field, depth);
  if (schema.format === 'uuid') return pick(field);
  if (schema.enum) return schema.enum[0];
  if (schema.type === 'array')
    return depth > 4 ? [] : [sample(schema.items, path, pick, field, depth + 1)];
  if (schema.type === 'object' || schema.properties) {
    const keys = Object.entries(schema.properties ?? {}).filter(([key, value]) => {
      const inner = schemaOf(value);
      return (
        schema.required?.includes(key) ||
        inner?.format === 'uuid' ||
        (inner?.type === 'array' && schemaOf(inner.items)?.format === 'uuid')
      );
    });
    return Object.fromEntries(
      keys.map(([key, value]) => [key, sample(value, path, pick, key, depth + 1)]),
    );
  }
  if (schema.type === 'integer' || schema.type === 'number')
    return Math.max(schema.minimum ?? 1, 1);
  if (schema.type === 'boolean') return false;
  if (schema.format === 'date-time') return new Date().toISOString();
  if (schema.format === 'date') return new Date().toISOString().slice(0, 10);
  return typeof schema.example === 'string' ? schema.example : 'BS6 yoxlama';
}
