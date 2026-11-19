import { http } from 'msw';
import { env } from '@/shared/config/env';
import { contractRows, type ContractRow } from './contract.gen';
import { contractDrift, type DriftKind } from './contractDrift';
import { apiError } from './respond';

// The backend's request validation in the mock (BW8a, owner Q441 a): the global pipe `whitelist +
// forbidNonWhitelisted` (BE:src/app.module.ts:119-124) refuses an undeclared query or body key with 422, the page cap
// (BE:src/common/constant/pagination.constant.ts) refuses `limit` above the maximum, and a required query key that is
// missing is refused. Known frontend drift (contractDrift.ts) passes until its module slice removes it.
// Record mode (VITE_CONTRACT_DRIFT_RECORD=true) refuses nothing: it logs each violation once with DRIFT_MARKER.

const DRIFT_MARKER = '[contract-drift]';

const API_ROOT = `${env.apiBaseUrl}/v1`;
const BASE_PATH = new URL(env.apiBaseUrl).pathname.replace(/\/$/, '');
const WRITE_METHODS = new Set(['POST', 'PATCH', 'PUT']);

type Operation = {
  method: string;
  path: string;
  segments: string[];
  query: Set<string>;
  required: string[];
  limitMax: number | null;
  body: Set<string> | null;
};

const words = (text: string) => (text ? text.split(' ') : []);

const toOperation = ([method, path, query, required, limitMax, body]: ContractRow): Operation => ({
  method,
  path,
  segments: path.split('/'),
  query: new Set(words(query)),
  required: words(required),
  limitMax,
  body: body === null ? null : new Set(words(body)),
});

const operations = contractRows.map(toOperation);

const isParam = (segment: string) => segment.startsWith('{');

/** The operation of a concrete path: the template with the most literal segments wins (`/parties/similar` over `{id}`). */
function findOperation(method: string, pathname: string): Operation | undefined {
  const segments = pathname.split('/');
  let best: { op: Operation; literals: number } | undefined;
  for (const op of operations) {
    if (op.method !== method || op.segments.length !== segments.length) continue;
    if (!op.segments.every((part, index) => isParam(part) || part === segments[index])) continue;
    const literals = op.segments.filter((part) => !isParam(part)).length;
    if (!best || literals > best.literals) best = { op, literals };
  }
  return best?.op;
}

type Violation = { kind: DriftKind; key: string; constraint: string };

const allowed = (op: string, violation: Violation) =>
  contractDrift.some(
    (entry) => entry.op === op && entry.kind === violation.kind && entry.key === violation.key,
  );

async function bodyKeys(request: Request): Promise<string[]> {
  const text = await request.clone().text();
  if (!text) return [];
  try {
    const body: unknown = JSON.parse(text);
    return typeof body === 'object' && body !== null && !Array.isArray(body)
      ? Object.keys(body)
      : [];
  } catch {
    return [];
  }
}

async function violationsOf(request: Request, op: Operation): Promise<Violation[]> {
  const params = new URL(request.url).searchParams;
  const found: Violation[] = [];
  for (const key of new Set(params.keys())) {
    if (!op.query.has(key))
      found.push({ kind: 'query', key, constraint: `property ${key} should not exist` });
  }
  const limit = params.get('limit');
  if (op.limitMax !== null && limit !== null && Number(limit) > op.limitMax) {
    found.push({
      kind: 'limit',
      key: 'limit',
      constraint: `limit must not be greater than ${op.limitMax}`,
    });
  }
  for (const key of op.required) {
    if (!params.has(key))
      found.push({ kind: 'required', key, constraint: `${key} should not be empty` });
  }
  if (WRITE_METHODS.has(op.method)) {
    for (const key of await bodyKeys(request)) {
      if (!op.body?.has(key))
        found.push({ kind: 'body', key, constraint: `property ${key} should not exist` });
    }
  }
  return found;
}

const recording = import.meta.env.VITE_CONTRACT_DRIFT_RECORD === 'true';
const recorded = new Set<string>();

function record(entry: { op: string; kind: DriftKind; key?: string }) {
  const line = JSON.stringify(entry);
  if (recorded.has(line)) return;
  recorded.add(line);
  console.warn(`${DRIFT_MARKER} ${line}`);
}

export const contractGuard = http.all(`${API_ROOT}/*`, async ({ request }) => {
  // The openapi paths carry `/v1`; a base URL with its own path prefix is cut off first.
  const pathname = new URL(request.url).pathname.slice(BASE_PATH.length);
  const op = findOperation(request.method, pathname);
  if (!op) {
    // A frontend-only route passes through (contractDrift `route` entries say which, and why).
    if (recording) record({ op: `${request.method} ${pathname}`, kind: 'route' });
    return undefined;
  }
  const name = `${op.method} ${op.path}`;
  const refused = (await violationsOf(request, op)).filter((item) => !allowed(name, item));
  if (recording) {
    for (const item of refused) record({ op: name, kind: item.kind, key: item.key });
    return undefined;
  }
  if (!refused.length) return undefined;
  return apiError(422, 'VALIDATION', 'Validation failed', {
    details: refused.map((item) => ({ field: item.key, constraints: [item.constraint] })),
  });
});
