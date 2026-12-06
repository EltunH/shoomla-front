import { http, HttpResponse } from 'msw';
import type { Role } from '@/features/auth';
import { fold } from '@/features/audit';
import { env } from '@/shared/config/env';
import { auditRows, readableBy, type OrgAuditRow } from '../audit';
import { AUDIT_FIELDS, withoutMoney } from '../auditFields';
import { apiError, ok } from '../respond';
import { accountFromRequest, guard, toggleOnRequest } from '../session';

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
  // `farmId` is a uuid on the backend (dto :70-73); the mock's farms are `f<n>`, so it is not checked here (OA1-4).
  for (const field of ['actorId', 'entityId'])
    check(field, [[!UUID.test(params.get(field) ?? ''), `${field} must be a UUID`]]);
  // BR-156 (owner Q677 b): `operation` repeated, each a code or an action word.
  const operations = params.getAll('operation');
  if (operations.some((value) => value.length > 100))
    failures.push({
      field: 'operation',
      constraints: ['each value in operation must be shorter than or equal to 100 characters'],
    });
  // BR-120 (owner Q682 a): the head sort the backend does not have yet.
  check('sort', [
    [
      !(SORT_KEYS as readonly string[]).includes(params.get('sort') ?? ''),
      `sort must be one of ${SORT_KEYS.join(', ')}`,
    ],
  ]);
  check('dir', [[!['asc', 'desc'].includes(params.get('dir') ?? ''), 'dir must be asc or desc']]);
  // BR-123 (LGF1-7): the codes and the range the app adds to `q`; only with `q`, the range both or neither.
  const hasQ = params.has('q');
  for (const field of ['qModule', 'qOperation', 'qField', 'qValue']) {
    const values = params.getAll(field);
    if (values.length === 0) continue;
    const broken = [
      ...(hasQ ? [] : [`${field} is taken only with q`]),
      ...(values.length > 50 ? [`${field} must contain no more than 50 elements`] : []),
      ...(values.some((value) => value.length > 100)
        ? [`each value in ${field} must be shorter than or equal to 100 characters`]
        : []),
    ];
    if (broken.length) failures.push({ field, constraints: broken });
  }
  for (const field of ['qFrom', 'qTo'])
    check(field, [
      [!hasQ, `${field} is taken only with q`],
      [!INSTANT.test(params.get(field) ?? ''), `${field} must be an instant with its zone`],
    ]);
  for (const [field, other] of [
    ['qTo', 'qFrom'],
    ['qFrom', 'qTo'],
  ] as const)
    if (params.has(other) && !params.has(field))
      failures.push({ field, constraints: [`${field} is required with ${other}`] });
  const rejected = params.get('rejected');
  check('rejected', [
    [rejected !== 'true' && rejected !== 'false', 'rejected must be a boolean value'],
  ]);
  return failures;
}

/**
 * `q`: i / ı / I / İ folded, over the actor's name, the module, the operation, the change, the role, the document and
 * the reason (repo :88-121 + BR-123 :215-221); OR a code of `qModule` / `qOperation`, a diff field of `qField`, an
 * old or new value of `qValue` (gate LGF + MX G-3) or a time within `qFrom` / `qTo` (BR-123 :204-214).
 */
function matcher(params: URLSearchParams) {
  const q = params.get('q');
  if (q === null) return () => true;
  const modules = params.getAll('qModule');
  const operations = params.getAll('qOperation');
  const fields = params.getAll('qField');
  const values = params.getAll('qValue');
  const qFrom = params.get('qFrom');
  const qTo = params.get('qTo');
  const typed = fold(q);
  return (row: OrgAuditRow) => {
    const text = [
      row.actorName,
      row.sourceModule,
      row.operation,
      row.actorRole,
      row.docNo,
      row.reason,
      ...row.diff.flatMap((change) => [
        change.field,
        JSON.stringify(change.old),
        JSON.stringify(change.new),
      ]),
    ].join(' ');
    const at = Date.parse(row.occurredAt);
    return (
      fold(text).includes(typed) ||
      modules.some(
        (code) => row.sourceModule === code || row.sourceModule.startsWith(`${code}:`),
      ) ||
      operations.some((code) =>
        code === 'forbidden'
          ? row.operation.startsWith('forbidden_')
          : row.operation === code || row.operation.endsWith(`_${code}`),
      ) ||
      // A part with both sides empty is not shown (`change.ts`), so it does not match.
      row.diff.some(
        (part) =>
          (part.old != null || part.new != null) &&
          (fields.includes(part.field) ||
            values.some((code) => part.old === code || part.new === code)),
      ) ||
      (qFrom !== null && qTo !== null && at >= Date.parse(qFrom) && at <= Date.parse(qTo))
    );
  };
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
  const qFrom = params.get('qFrom');
  const qTo = params.get('qTo');
  if (qFrom !== null && qTo !== null && Date.parse(qFrom) > Date.parse(qTo))
    return {
      error: apiError(
        422,
        'VALIDATION',
        `The search range is turned round: ${qFrom} is after ${qTo}`,
        {
          rule: '3.15.5-range',
        },
      ),
    };
  // repo :40-41: the default window is the month before `to`.
  const monthBefore = new Date(to);
  monthBefore.setMonth(monthBefore.getMonth() - 1);
  const from = fromText === null ? monthBefore.getTime() : Date.parse(fromText);
  const modules = params.getAll('module');
  const rejected = params.get('rejected');
  const exact = (field: 'actorId' | 'farmId', value: string | null) =>
    value === null ? () => true : (row: OrgAuditRow) => row[field] === value;
  // BR-156: the whole code (repo :61-62) or its last part (`created` → `parcel_created`), as the table words it.
  const operations = params.getAll('operation');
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
    .filter(
      (row) =>
        operations.length === 0 ||
        operations.some((word) => row.operation === word || row.operation.endsWith(`_${word}`)),
    )
    .filter(exact('farmId', params.get('farmId')))
    .filter((row) => {
      const entityId = params.get('entityId');
      return entityId === null || row.sourceEntityId === entityId;
    })
    .filter((row) => rejected === null || (row.errorCode !== null) === (rejected === 'true'))
    // BR-125: a reader without money read on the row's farm gets no amounts (LGF2-3); the search, the count and the
    // file see the row as this reader gets it (gate LGF + MX R2-1, R2-2).
    .map((row) =>
      toggleOnRequest(request, 'finance.SEE_MONEY', row.farmId === null ? undefined : [row.farmId])
        ? row
        : { ...row, diff: withoutMoney(row.sourceModule, row.diff) },
    )
    .filter(matcher(params))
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
    const user = accountFromRequest(request);
    // BR-119: every row the reader may see in the same `farmId` scope (Q678 b, gate OA G-1), no other filter and no
    // window, capped like `total`.
    const farmId = params.get('farmId');
    const all = user
      ? auditRows()
          .filter(readableBy(user))
          .filter((row) => farmId === null || row.farmId === farmId).length
      : 0;
    return HttpResponse.json({
      // The money mask is applied in `readerJournal`.
      data: rows.slice(start, start + limit).map(({ orgId: _orgId, ...row }) => row),
      meta: {
        requestId: `mock-${crypto.randomUUID()}`,
        page,
        limit,
        total: Math.min(rows.length, TOTAL_CAP),
        totalCapped: rows.length > TOTAL_CAP,
        totalAll: Math.min(all, TOTAL_CAP),
        totalAllCapped: all > TOTAL_CAP,
      },
    });
  }),
  // BR-125 proposal (AN-352): the field catalogue, read once per session by the journal readers.
  http.get(`${v1}/audit/fields`, async ({ request }) => {
    const denied = await guard(request, READERS, { module: 'audit' });
    if (denied) return denied;
    return ok(AUDIT_FIELDS);
  }),
];
