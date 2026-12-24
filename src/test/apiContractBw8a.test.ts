/// <reference types="node" />
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { http, HttpResponse } from 'msw';
import { expectTypeOf } from 'vitest';
import { z } from 'zod';
import { financeApi } from '@/features/finance/api/financeApi';
import { plantingsApi } from '@/features/plantings/api/plantingsApi';
import {
  ApiError,
  apiPage,
  apiRequest,
  farmScopeQuery,
  type ApiBody,
  type ApiErrorCode,
  type ApiQuery,
  type ApiSchemas,
} from '@/shared/api';
import { env } from '@/shared/config/env';
import { contractRows } from '@/mocks/contract.gen';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { issueSession } from '@/mocks/session';
import { server } from './server';

// BW8a: codegen + common API layer (docs/inventory/drafts/bw8-codegen.md, C-1 .. C-15).

const v1 = (path: string) => `${env.apiBaseUrl}/v1${path}`;
const root = join(import.meta.dirname, '..', '..');
const item = z.object({ id: z.string() });

/** A raw request through the mock backend (guard first), so the 422 body can be read as the backend sends it. */
async function send(path: string, init: RequestInit & { token?: string } = {}) {
  const headers = new Headers(init.headers);
  if (init.token) headers.set('Authorization', `Bearer ${init.token}`);
  if (init.body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(v1(path), { ...init, headers });
  const text = await response.text();
  return { status: response.status, body: (text ? JSON.parse(text) : null) as unknown };
}

const refusal = (field: string, constraint: string) => ({
  error: expect.objectContaining({
    code: 'VALIDATION',
    message: 'Validation failed',
    details: [{ field, constraints: [constraint] }],
  }) as unknown,
});

// --- C-1: api:check -------------------------------------------------------------------------------------------------

test('C-1 api:check exits 1 and names each generated file that is stale against api/openapi.json', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bw8a-api-check-'));
  try {
    for (const file of ['src/shared/api/openapi.gen.ts', 'src/mocks/contract.gen.ts']) {
      mkdirSync(join(dir, file, '..'), { recursive: true });
      copyFileSync(join(root, file), join(dir, file));
    }
    const spec = JSON.parse(readFileSync(join(root, 'api', 'openapi.json'), 'utf8')) as {
      paths: Record<string, Record<string, { parameters?: unknown[] }>>;
    };
    spec.paths['/v1/units']?.get?.parameters?.push({
      name: 'bw8aProbe',
      in: 'query',
      required: false,
      schema: { type: 'string' },
    });
    mkdirSync(join(dir, 'api'));
    writeFileSync(join(dir, 'api', 'openapi.json'), JSON.stringify(spec));

    const run = spawnSync(
      process.execPath,
      [join(root, 'scripts', 'api-gen.mjs'), '--check', '--root', dir],
      {
        encoding: 'utf8',
      },
    );
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/openapi\.gen\.ts is stale/);
    expect(run.stderr).toMatch(/contract\.gen\.ts is stale/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 60_000);

test('C-1 the committed generated files match api/openapi.json', () => {
  const run = spawnSync(process.execPath, [join(root, 'scripts', 'api-gen.mjs'), '--check'], {
    encoding: 'utf8',
  });
  expect(run.stderr).toBe('');
  expect(run.status).toBe(0);
}, 60_000);

// --- contract type helpers --------------------------------------------------------------------------------------------

test('contract helpers type an operation by its openapi path', () => {
  expectTypeOf<ApiQuery<'/v1/units', 'get'>>().toHaveProperty('similarTo');
  expectTypeOf<ApiQuery<'/v1/finance/events', 'get'>['farmId']>().toEqualTypeOf<string>();
  expectTypeOf<ApiBody<'/v1/units', 'post'>>().toEqualTypeOf<ApiSchemas['CreateUnitRequestDTO']>();
  expectTypeOf<ApiBody<'/v1/units', 'get'>>().toBeNever();
  expectTypeOf<ApiQuery<'/v1/auth/me', 'get'>>().toBeNever();
  // Every code of the backend registry is a known ApiErrorCode (C-2).
  expectTypeOf<ApiSchemas['ApiErrorCode']>().toExtend<ApiErrorCode>();
});

// --- C-2 .. C-6: errors and page meta ----------------------------------------------------------------------------------

test.each(['BAD_REQUEST', 'INTERNAL'])('C-2 backend code %s is kept, not UNKNOWN', async (code) => {
  server.use(
    http.get(v1(`/bw8a-codes/${code}`), () =>
      HttpResponse.json({ error: { code, message: code } }, { status: 400 }),
    ),
  );
  const error: unknown = await apiRequest(`/bw8a-codes/${code}`, item).catch(
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiError);
  expect((error as ApiError).code).toBe(code);
});

const errorWith = (details: unknown) =>
  new ApiError({ status: 422, code: 'VALIDATION', message: 'Validation failed', details });

test('C-3 a DTO validation array names the field of its first entry', () => {
  expect(
    errorWith([
      { field: 'name', constraints: ['name should not be empty'] },
      { field: 'shortName', constraints: [] },
    ]).field,
  ).toBe('name');
});

test('C-4 a domain refusal object still names its field', () => {
  expect(errorWith({ field: 'name' }).field).toBe('name');
});

test.each([
  ['an empty array', []],
  ['an entry without a field', [{}]],
  ['a non-string field', [{ field: 3 }]],
  ['no details', undefined],
  ['null', null],
])('C-5 %s names no field', (_label, details) => {
  expect(errorWith(details).field).toBeUndefined();
});

test('C-6 page meta with requestId parses and keeps the four page keys', async () => {
  server.use(
    http.get(v1('/bw8a-meta'), () =>
      HttpResponse.json({
        data: [{ id: 'a' }],
        meta: { page: 1, limit: 20, total: 1, totalCapped: false, requestId: 'req-bw8a' },
      }),
    ),
  );
  const result = await apiPage('/bw8a-meta', item);
  expect(result.meta).toEqual({ page: 1, limit: 20, total: 1, totalCapped: false });
});

// --- C-7 .. C-12: mock contract guard ----------------------------------------------------------------------------------

test('C-7 an undeclared query key is refused 422 the way the backend pipe refuses it', async () => {
  const answer = await send('/units?bw8aStray=1');
  expect(answer.status).toBe(422);
  expect(answer.body).toEqual(refusal('bw8aStray', 'property bw8aStray should not exist'));
});

test('C-8 limit above the operation maximum is refused, never clamped', async () => {
  const answer = await send('/units?limit=101');
  expect(answer.status).toBe(422);
  expect(answer.body).toEqual(refusal('limit', 'limit must not be greater than 100'));
  // At the cap the request goes on to the handler (401 here: no session).
  expect((await send('/units?limit=100')).status).toBe(401);
});

test.each(['POST', 'PATCH', 'PUT'])(
  'C-9 %s with an undeclared top-level body key is refused on that key',
  async (method) => {
    const path = { POST: '/units', PATCH: '/units/u-bw8a', PUT: '/farm-settings/lock-date' }[
      method
    ];
    const op = contractRows.find(
      (row) => row[0] === method && row[1] === `/v1${path?.replace('u-bw8a', '{id}')}`,
    );
    expect(op).toBeDefined();
    const answer = await send(path ?? '', {
      method,
      body: JSON.stringify({ bw8aExtra: true }),
    });
    expect(answer.status).toBe(422);
    expect(answer.body).toEqual(refusal('bw8aExtra', 'property bw8aExtra should not exist'));
  },
);

/** A concrete URL of a drift entry: path params filled, required query keys present, the drifting key added. */
function driftRequest(entry: (typeof contractDrift)[number]) {
  const [method, template = ''] = entry.op.split(' ');
  const path = template.replace(/^\/v1/, '').replace(/\{[^}]+\}/g, 'bw8a-id');
  const row = contractRows.find((candidate) => `${candidate[0]} ${candidate[1]}` === entry.op);
  const query = new URLSearchParams();
  for (const key of row?.[3].split(' ').filter(Boolean) ?? []) query.set(key, 'f1');
  if (entry.kind === 'query' && entry.key) query.set(entry.key, 'x');
  if (entry.kind === 'required' && entry.key) query.delete(entry.key);
  const body =
    entry.kind === 'body' && entry.key ? JSON.stringify({ [entry.key]: 'x' }) : undefined;
  return { method: method ?? 'GET', url: `${path}?${query.toString()}`, body };
}

test('C-10 a key listed in contractDrift passes through to the handler', async () => {
  const kinds = ['query', 'required', 'body'] as const;
  for (const kind of kinds) {
    const entry = contractDrift.find((candidate) => candidate.kind === kind);
    if (!entry) continue;
    const { method, url, body } = driftRequest(entry);
    const answer = await send(url, body === undefined ? { method } : { method, body });
    expect.soft(answer.status, `${entry.op} ${entry.key ?? ''}`).not.toBe(422);
  }
  expect(contractDrift.some((entry) => entry.kind === 'query')).toBe(true);
});

test('C-11 a frontend-only route (not in the contract) passes through and is listed as route drift', async () => {
  const route = contractDrift.find((entry) => entry.op === 'POST /v1/fuel-moves/counts/preview');
  expect(route?.kind).toBe('route');
  expect(route?.note).toMatch(/BR-147/);
  const answer = await send('/fuel-moves/counts/preview?bw8aStray=1', { method: 'POST' });
  expect(answer.status).not.toBe(422);
});

const opOf = (name: string) => contractRows.find((row) => `${row[0]} ${row[1]}` === name);
// A route drift names its params `{id}`; the contract names them (`{lossId}`): compare the shapes.
const shape = (name: string) => name.replace(/\{[^}]+\}/g, '{}');
const routeShapes = new Set(contractRows.map((row) => shape(`${row[0]} ${row[1]}`)));

test('C-12 ratchet: every contractDrift entry is still drift against api/openapi.json', () => {
  const stale = contractDrift.filter((entry) => {
    const row = opOf(entry.op);
    const key = entry.key ?? '';
    switch (entry.kind) {
      case 'route':
        return routeShapes.has(shape(entry.op));
      case 'query':
        return !row || row[2].split(' ').includes(key);
      case 'required':
        return !row || !row[3].split(' ').includes(key);
      case 'limit':
        return !row || row[4] === null;
      case 'body':
        return !row || (row[5] ?? '').split(' ').includes(key);
    }
  });
  expect(stale).toEqual([]);
  const lines = contractDrift.map((entry) => `${entry.op} ${entry.kind} ${entry.key ?? ''}`);
  expect(new Set(lines).size).toBe(lines.length);
});

// --- C-13 .. C-15: «Bütün bağlar» = farmId=all -------------------------------------------------------------------------

test('C-13 the shared helper sends farmId=all for «Bütün bağlar» and the farm otherwise', () => {
  expect(farmScopeQuery(null)).toEqual({ farmId: 'all' });
  expect(farmScopeQuery('f1')).toEqual({ farmId: 'f1' });
});

test('C-13 an all-farms read of a feature carries farmId=all', async () => {
  const sent: string[] = [];
  const listen = ({ request }: { request: Request }) => {
    sent.push(request.url);
  };
  server.events.on('request:start', listen);
  try {
    await financeApi.cashbook(null, { q: '', kind: null }).catch(() => undefined);
    await plantingsApi.kpis(null).catch(() => undefined);
  } finally {
    server.events.removeListener('request:start', listen);
  }
  expect(sent.length).toBe(2);
  for (const url of sent) expect(new URL(url).searchParams.get('farmId')).toBe('all');
});

test('C-14 a mock list given farmId=all answers every farm of the caller (the old no-farmId rows)', async () => {
  const { accessToken } = issueSession('u-owner');
  const all = await send('/plantings/kpis?farmId=all', { token: accessToken });
  const one = await send('/plantings/kpis?farmId=f1', { token: accessToken });
  expect(all.status).toBe(200);
  expect(one.status).toBe(200);
  expect(all.body).not.toEqual(one.body);
  // A parcel of another orchard is found under «Bütün bağlar» as it was without farmId.
  const parcel = db.parcels.find((candidate) => candidate.farmId !== 'f1');
  const found = await send(`/parcels/${parcel?.id ?? ''}?farmId=all`, { token: accessToken });
  expect(found.status).toBe(200);
});

test('C-15 a read without the farmId its operation requires is refused on farmId', async () => {
  const answer = await send('/finance/events');
  expect(answer.status).toBe(422);
  expect(answer.body).toEqual(refusal('farmId', 'farmId should not be empty'));
});
