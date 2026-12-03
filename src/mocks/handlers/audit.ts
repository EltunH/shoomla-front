import { http, HttpResponse } from 'msw';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { auditRows, readableBy, type OrgAuditRow } from '../audit';
import { apiError } from '../respond';
import { accountFromRequest, guard } from '../session';

// `GET /v1/audit` of the mock backend (group LG, spec docs/inventory/drafts/lg1-audit-shell.md «MSW mock»; backend
// `src/modules/audit`: controller :23-34, `AuditListQueryDTO`, `audit-journal.service.ts:26-37`, `audit.repo.ts:21-80`).
// The contract guard already refuses an undeclared key and `limit` > 100.

const v1 = `${env.apiBaseUrl}/v1`;
/** `@Requires(NavModule.AUDIT, Action.READ)`: rbac-matrix OWNER, ACCOUNTANT, MANAGER, VIEWER (Aqronom, Operator NONE). */
const READERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER', 'VIEWER'];
/** dto :11: an instant with its zone, milliseconds at most, an offset within ±15:59. */
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-](0\d|1[0-5]):[0-5]\d)$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** audit.constant.ts:44. */
const TOTAL_CAP = 10_000;
const SORT_KEYS = ['occurredAt', 'actorName', 'sourceModule', 'operation'] as const;
type SortKey = (typeof SORT_KEYS)[number];

/** repo :76 `ORDER BY occurred_at DESC, id DESC`; a head sort (BR-120) orders by its stored value first, then that. */
function order(sort: SortKey | null, dir: string | null) {
  const newest = (a: OrgAuditRow, b: OrgAuditRow) =>
    Date.parse(b.occurredAt) - Date.parse(a.occurredAt) || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0);
  if (sort === null) return newest;
  const sign = dir === 'desc' ? -1 : 1;
  const value = (row: OrgAuditRow) =>
    sort === 'occurredAt' ? Date.parse(row.occurredAt) : (row[sort] ?? '');
  return (a: OrgAuditRow, b: OrgAuditRow) => {
    const left = value(a);
    const right = value(b);
    return (left < right ? -sign : left > right ? sign : 0) || newest(a, b);
  };
}

/** The class-validator failures of the query, as the backend's 422 `details` lists them. */
function invalidFields(params: URLSearchParams) {
  const failures: { field: string; constraints: string[] }[] = [];
  const check = (field: string, rules: [boolean, string][]) => {
    const value = params.get(field);
    if (value === null) return;
    const broken = rules.filter(([fails]) => fails).map(([, message]) => message);
    if (broken.length) failures.push({ field, constraints: broken });
  };
  for (const field of ['from', 'to'])
    check(field, [
      [
        !INSTANT.test(params.get(field) ?? ''),
        `${field} must be an instant with its zone, e.g. 2026-10-01T00:00:00+04:00`,
      ],
    ]);
  const q = params.get('q') ?? '';
  check('q', [
    [!/[\p{L}\p{N}]{3}/u.test(q), 'q must hold three letters or digits in a row'],
    [q.length < 3, 'q must be longer than or equal to 3 characters'],
    [q.length > 100, 'q must be shorter than or equal to 100 characters'],
  ]);
  for (const field of ['actorId', 'entityId', 'farmId'])
    check(field, [[!UUID.test(params.get(field) ?? ''), `${field} must be a UUID`]]);
  check('operation', [
    [
      (params.get('operation') ?? '').length > 100,
      'operation must be shorter than or equal to 100 characters',
    ],
  ]);
  // BR-120 (owner Q682 a): the head sort the backend does not have yet.
  check('sort', [
    [
      !(SORT_KEYS as readonly string[]).includes(params.get('sort') ?? ''),
      `sort must be one of ${SORT_KEYS.join(', ')}`,
    ],
  ]);
  check('dir', [[!['asc', 'desc'].includes(params.get('dir') ?? ''), 'dir must be asc or desc']]);
  const rejected = params.get('rejected');
  check('rejected', [
    [rejected !== 'true' && rejected !== 'false', 'rejected must be a boolean value'],
  ]);
  return failures;
}

/** `q`: any case, over the actor's name, the module, the operation, the change and the role (repo :88-121). */
function matches(row: OrgAuditRow, q: string) {
  const text = [
    row.actorName,
    row.sourceModule,
    row.operation,
    row.actorRole,
    ...row.diff.flatMap((change) => [
      change.field,
      JSON.stringify(change.old),
      JSON.stringify(change.new),
    ]),
  ]
    .join(' ')
    .toLowerCase();
  return text.includes(q.toLowerCase());
}

/**
 * The caller's journal for the query's filter, sorted, before the page cut (the list and the audit export file, LG4);
 * the caller's read right is checked before.
 */
export function readerJournal(request: Request): { error: Response } | { rows: OrgAuditRow[] } {
  const params = new URL(request.url).searchParams;
  const failures = invalidFields(params);
  if (failures.length)
    return { error: apiError(422, 'VALIDATION', 'Validation failed', { details: failures }) };
  const fromText = params.get('from');
  const toText = params.get('to');
  // service :27-33: `to` defaults to now; a from after it (or still to come) is a range turned round.
  const to = toText === null ? Date.now() : Date.parse(toText);
  if (fromText !== null && Date.parse(fromText) > to)
    return {
      error: apiError(
        422,
        'VALIDATION',
        `The range is turned round: ${fromText} is after ${toText ?? 'now'}`,
        { rule: '3.15.5-range' },
      ),
    };
  // repo :40-41: the default window is the month before `to`.
  const monthBefore = new Date(to);
  monthBefore.setMonth(monthBefore.getMonth() - 1);
  const from = fromText === null ? monthBefore.getTime() : Date.parse(fromText);
  const modules = params.getAll('module');
  const q = params.get('q');
  const rejected = params.get('rejected');
  const exact = (field: 'actorId' | 'operation' | 'farmId', value: string | null) =>
    value === null ? () => true : (row: OrgAuditRow) => row[field] === value;
  const user = accountFromRequest(request);
  if (!user) return { error: apiError(401, 'UNAUTHORIZED', 'Not signed in') };
  const rows = auditRows()
    .filter(readableBy(user))
    .filter((row) => {
      const at = Date.parse(row.occurredAt);
      return at >= from && at <= to;
    })
    .filter((row) => modules.length === 0 || modules.includes(row.sourceModule))
    .filter(exact('actorId', params.get('actorId')))
    .filter(exact('operation', params.get('operation')))
    .filter(exact('farmId', params.get('farmId')))
    .filter((row) => {
      const entityId = params.get('entityId');
      return entityId === null || row.sourceEntityId === entityId;
    })
    .filter((row) => rejected === null || (row.errorCode !== null) === (rejected === 'true'))
    .filter((row) => q === null || matches(row, q))
    // Before the page cut, as the backend request words it.
    .sort(order(params.get('sort') as SortKey | null, params.get('dir')));
  return { rows };
}

export const auditHandlers = [
  http.get(`${v1}/audit`, async ({ request }) => {
    const denied = await guard(request, READERS, { module: 'audit' });
    if (denied) return denied;
    const journal = readerJournal(request);
    if ('error' in journal) return journal.error;
    const { rows } = journal;
    const params = new URL(request.url).searchParams;
    const page = Math.max(1, Number(params.get('page') ?? 1));
    const limit = Math.max(1, Number(params.get('limit') ?? 20));
    const start = (page - 1) * limit;
    return HttpResponse.json({
      data: rows.slice(start, start + limit).map(({ orgId: _orgId, ...row }) => row),
      meta: {
        requestId: `mock-${crypto.randomUUID()}`,
        page,
        limit,
        total: Math.min(rows.length, TOTAL_CAP),
        totalCapped: rows.length > TOTAL_CAP,
      },
    });
  }),
];
