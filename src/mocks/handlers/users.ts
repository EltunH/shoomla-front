import { http } from 'msw';
import { z } from 'zod';
import { roleSchema } from '@/features/auth';
import { env } from '@/shared/config/env';
import { db, isLive } from '../db';
import { EMPLOYEES } from '../fieldWork';
import { USERS, type MockUser } from '../fixtures';
import { apiError, noContent, ok, page } from '../respond';
import { guard, userFromRequest } from '../session';
import { ACCOUNTS, metaOf, orgUsers, type AccountMeta } from '../users';
import { similarKey } from '../names';

// Mock of `/v1/users` (S3 RS3a, AN-260 .. AN-266; backend vault 3.02-users.md :57-70, 10 endpoints, every one the
// Sahib's, others 403), planned on the «Tövsiyəm» line of owner Q322 .. Q332: an invite instead of a password (:62,
// :84), four derived statuses (:102), no delete (:80), the last active Sahib kept (409 LAST_OWNER, :77), e-mail format
// and global uniqueness with a generic answer (:91), the e-mail not in the PATCH (:64), scope «Bütün bağlar» xor ≥ 1
// orchard (:93). The name unique in the organisation (Q332 a) is not a vault rule yet (AN-263).
const v1 = `${env.apiBaseUrl}/v1/users`;
const OWNER_ONLY = ['OWNER'] as const;
/** Real e-mail shape (owner Q332 a); the backend's own format check decides (3.02-users.md:91). */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const scopeFields = {
  allFarms: z.boolean(),
  farmIds: z.array(z.string()),
};
const createSchema = z.object({
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  ...scopeFields,
  note: z.string().nullable().optional(),
});
const updateSchema = z
  .object({
    updatedAt: z.string(),
    name: z.string().optional(),
    role: roleSchema.optional(),
    allFarms: z.boolean().optional(),
    farmIds: z.array(z.string()).optional(),
    note: z.string().nullable().optional(),
  })
  .strict();

const fieldError = (field: string, rule: string, message: string) =>
  apiError(422, 'VALIDATION', message, { rule, details: { field } });

/** Derived status (3.02-users.md:102): deaktiv → kilidli → dəvət gözləyir → aktiv. */
function statusOf(meta: AccountMeta) {
  if (!meta.active) return 'DEACTIVATED';
  if (meta.lockedUntil !== null && meta.lockedUntil > new Date().toISOString()) return 'LOCKED';
  return meta.invitePending ? 'INVITED' : 'ACTIVE';
}

/** The linked live İşçilər person and its orchard (AN-262), the target of «qeydə bax». */
const employeeOf = (id: string | null) => {
  const person = EMPLOYEES.find((item) => item.id === id && isLive(item));
  return person ? { id: person.id, farmId: person.farmId } : null;
};

/** The API row: the account, its scope orchards with names, status, link and the kassa flags per scope orchard. */
function view(user: MockUser) {
  const meta = metaOf(user.id);
  const status = statusOf(meta);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    allFarms: user.farmIds.length === 0,
    farms: user.farms.map(({ id, name }) => ({ id, name })),
    status,
    lockedUntil: status === 'LOCKED' ? meta.lockedUntil : null,
    employee: employeeOf(meta.employeeId),
    note: meta.note,
    periodLockDelegate: meta.periodLockDelegate,
    // The Sahib role is always allowed (R-53): no rows to set.
    cash:
      user.role === 'OWNER'
        ? []
        : user.farms.map((farm) => ({
            farmId: farm.id,
            farmName: farm.name,
            canPayOut: meta.cash[farm.id]?.out === true,
            canReceive: meta.cash[farm.id]?.in === true,
          })),
    updatedAt: meta.updatedAt,
  };
}

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();

/** The signed-in Sahib, or the 401 / 403 answer. */
function ownerOf(request: Request) {
  const denied = guard(request, OWNER_ONLY);
  if (denied) return denied;
  return userFromRequest(request) ?? apiError(401, 'UNAUTHORIZED', 'Not signed in');
}

/** The caller's organisation account named in the path, or null. */
function target(request: Request, id: unknown) {
  const caller = userFromRequest(request);
  return caller ? (orgUsers(caller.id).find((user) => user.id === id) ?? null) : null;
}

/** Another active Sahib of the organisation besides `user` (3.02-users.md:77). */
const hasOtherOwner = (user: MockUser) =>
  orgUsers(user.id).some(
    (other) => other.id !== user.id && other.role === 'OWNER' && ACCOUNTS[other.id]?.active,
  );

/** «Bütün bağlar» xor ≥ 1 orchard of the organisation (3.02-users.md:93; an unknown orchard 404, D30). */
function scopeOf(request: Request, allFarms: boolean, farmIds: string[]) {
  const orgFarms = userFromRequest(request)?.farms ?? [];
  if (allFarms === farmIds.length > 0) {
    return fieldError('scope', '3.2.5-scope', 'All farms xor at least one farm');
  }
  if (allFarms) return { farmIds: [], farms: orgFarms };
  const farms = orgFarms.filter((farm) => farmIds.includes(farm.id));
  if (farms.length !== new Set(farmIds).size) return apiError(404, 'NOT_FOUND', 'Farm not found');
  return { farmIds: farms.map((farm) => farm.id), farms };
}

/** A live account of the organisation with the same folded name (owner Q332 a, AN-263). */
const nameTaken = (request: Request, name: string, exceptId?: string) => {
  const caller = userFromRequest(request);
  return caller
    ? orgUsers(caller.id).some(
        (user) => user.id !== exceptId && similarKey(user.name) === similarKey(name),
      )
    : false;
};

/** One account action (3.02-users.md:65-69): the Sahib's, on an account of the organisation. */
const action = (
  path: string,
  run: (user: MockUser, meta: AccountMeta, request: Request) => Response,
) =>
  http.post(`${v1}/:id/${path}`, ({ request, params }) => {
    const denied = guard(request, OWNER_ONLY);
    if (denied) return denied;
    const user = target(request, params.id);
    const meta = user ? ACCOUNTS[user.id] : undefined;
    if (!user || !meta) return apiError(404, 'NOT_FOUND', 'User not found');
    return run(user, meta, request);
  });

export const usersHandlers = [
  // The organisation's accounts in creation order; offset paging 20 / 100 (D28).
  http.get(v1, ({ request }) => {
    const caller = ownerOf(request);
    if (caller instanceof Response) return caller;
    const rows = orgUsers(caller.id).map(view);
    const params = new URL(request.url).searchParams;
    const pageNumber = Math.max(1, Number(params.get('page') ?? 1));
    const limit = Math.min(100, Math.max(1, Number(params.get('limit') ?? 20)));
    const start = (pageNumber - 1) * limit;
    return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
  }),

  // «Yeni istifadəçi»: a passwordless account and an invite e-mail (3.02-users.md:62, :84).
  http.post(v1, async ({ request }) => {
    const caller = ownerOf(request);
    if (caller instanceof Response) return caller;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const name = body.data.name.trim();
    const email = body.data.email.trim().toLowerCase();
    if (name.length < 2) return fieldError('name', '3.2.5-name-length', 'Name too short');
    if (!EMAIL.test(email)) return fieldError('email', '3.2.5-email-format', 'E-mail format');
    const scope = scopeOf(request, body.data.allFarms, body.data.farmIds);
    if (scope instanceof Response) return scope;
    // Global uniqueness, the existing account not named (3.02-users.md:91).
    if (USERS.some((user) => user.email === email)) {
      return fieldError('email', '3.2.5-email', 'E-mail cannot be used');
    }
    if (nameTaken(request, name)) return fieldError('name', '3.2.5-name', 'Name exists');
    const created: MockUser = {
      id: `u-${crypto.randomUUID()}`,
      name,
      email,
      role: body.data.role,
      ...scope,
    };
    USERS.push(created);
    ACCOUNTS[created.id] = {
      orgId: metaOf(caller.id).orgId,
      active: true,
      invitePending: true,
      lockedUntil: null,
      employeeId: null,
      note: body.data.note?.trim() || null,
      periodLockDelegate: false,
      cash: {},
      updatedAt: new Date().toISOString(),
    };
    return ok(view(created), 201);
  }),

  // Name, role, scope, note; the e-mail is not editable (:64); optimistic lock; the last Sahib kept (:77).
  http.patch(`${v1}/:id`, async ({ request, params }) => {
    const denied = guard(request, OWNER_ONLY);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const user = target(request, params.id);
    const meta = user ? ACCOUNTS[user.id] : undefined;
    if (!user || !meta) return apiError(404, 'NOT_FOUND', 'User not found');
    if (meta.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'User was changed by someone else');
    }
    const name = (body.data.name ?? user.name).trim();
    if (name.length < 2) return fieldError('name', '3.2.5-name-length', 'Name too short');
    const role = body.data.role ?? user.role;
    if (user.role === 'OWNER' && role !== 'OWNER' && meta.active && !hasOtherOwner(user)) {
      return apiError(409, 'LAST_OWNER', 'The last active owner keeps the role');
    }
    const scope =
      body.data.allFarms === undefined && body.data.farmIds === undefined
        ? { farmIds: user.farmIds, farms: user.farms }
        : scopeOf(
            request,
            body.data.allFarms ?? user.farmIds.length === 0,
            body.data.farmIds ?? user.farmIds,
          );
    if (scope instanceof Response) return scope;
    if (nameTaken(request, name, user.id)) return fieldError('name', '3.2.5-name', 'Name exists');
    Object.assign(user, { name, role, ...scope });
    if (body.data.note !== undefined) meta.note = body.data.note?.trim() || null;
    meta.updatedAt = nextStamp(meta.updatedAt);
    return ok(view(user));
  }),

  // Deactivation ends every session of the account (3.01 q6); the last active Sahib is kept.
  action('deactivate', (user, meta) => {
    if (user.role === 'OWNER' && meta.active && !hasOtherOwner(user)) {
      return apiError(409, 'LAST_OWNER', 'The last active owner stays active');
    }
    meta.active = false;
    meta.updatedAt = nextStamp(meta.updatedAt);
    for (const [token, userId] of db.tokens) if (userId === user.id) db.tokens.delete(token);
    return ok(view(user));
  }),
  action('activate', (user, meta) => {
    meta.active = true;
    meta.updatedAt = nextStamp(meta.updatedAt);
    return ok(view(user));
  }),
  action('unlock', (user, meta) => {
    if (statusOf(meta) !== 'LOCKED') return fieldError('status', '3.2-not-locked', 'Not locked');
    meta.lockedUntil = null;
    meta.updatedAt = nextStamp(meta.updatedAt);
    return ok(view(user));
  }),
  // A link only; not to a deactivated account or a pending invite (3.02-users.md 3.2.5 ⏳ proposal).
  action('reset-password', (_user, meta) =>
    meta.active && !meta.invitePending
      ? noContent()
      : fieldError('status', '3.2-no-reset', 'No reset link for this account'),
  ),
  action('resend-invite', (_user, meta) =>
    meta.active && meta.invitePending
      ? noContent()
      : fieldError('status', '3.2-no-invite', 'No pending invite'),
  ),

  // Z-20 period-lock delegate (openapi `PUT /v1/users/{id}/period-lock-delegate`, BE user.service.ts:392-425): the
  // Sahib lets a person move the lock forward. The same value first (200, nothing changes); an owner holds no grant
  // (422 R-52-delegate); a deactivated person is granted nothing (422 3.2.5-inactive), taking it away always goes.
  http.put(`${v1}/:id/period-lock-delegate`, async ({ request, params }) => {
    const denied = guard(request, OWNER_ONLY);
    if (denied) return denied;
    const body = z.object({ enabled: z.boolean() }).safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const user = target(request, params.id);
    const meta = user ? ACCOUNTS[user.id] : undefined;
    if (!user || !meta) return apiError(404, 'NOT_FOUND', 'User not found');
    const { enabled } = body.data;
    if (meta.periodLockDelegate === enabled) return ok(view(user));
    if (user.role === 'OWNER')
      return fieldError('id', 'R-52-delegate', 'An owner always moves the period lock');
    if (enabled && !meta.active)
      return fieldError('id', '3.2.5-inactive', 'A deactivated user is granted nothing');
    meta.periodLockDelegate = enabled;
    return ok(view(user));
  }),

  // «Kassa icazəsi» of a system user (openapi `GET / PUT /v1/users/{id}/cash-permission`, BE user.service.ts:345-488):
  // the Owner only (`CASH_PERMISSIONS`, others 403 FORBIDDEN_SCOPE); per orchard, both flags at once.
  http.get(`${v1}/:id/cash-permission`, ({ request, params }) => {
    const found = cashTarget(request, params.id, new URL(request.url).searchParams.get('farmId'));
    if (found instanceof Response) return found;
    if (found.user.role === 'OWNER') return ownerNeedsNoGrant();
    return ok(cashAnswer(found.user.id, found.farmId));
  }),

  http.put(`${v1}/:id/cash-permission`, async ({ request, params }) => {
    const body = z
      .object({ farmId: z.string(), pay: z.boolean(), receive: z.boolean() })
      .safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const found = cashTarget(request, params.id, body.data.farmId);
    if (found instanceof Response) return found;
    const { user, meta, farmId } = found;
    if (!meta.active) {
      return fieldError('id', '3.2.5-inactive', 'A deactivated user is granted nothing');
    }
    if (user.role === 'OWNER') return ownerNeedsNoGrant();
    if (!user.farms.some((farm) => farm.id === farmId)) {
      return fieldError('farmId', '3.2.5-scope', 'The user does not work on this farm');
    }
    meta.cash[farmId] = { out: body.data.pay, in: body.data.receive };
    return ok(cashAnswer(user.id, farmId));
  }),
];

/** An owner's grant is neither set nor read: always allowed (BE user.service.ts:757-759). */
const ownerNeedsNoGrant = () =>
  fieldError('id', 'R-53', 'An owner always pays out and takes in: there is no grant');

/** The Owner, a user of the organisation and an orchard of the organisation; otherwise the refusal. */
function cashTarget(request: Request, id: unknown, farmId: string | null) {
  const caller = userFromRequest(request);
  if (!caller) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
  if (caller.role !== 'OWNER') return apiError(403, 'FORBIDDEN_SCOPE', 'The owner grants cash');
  const user = target(request, id);
  const meta = user ? ACCOUNTS[user.id] : undefined;
  if (!user || !meta) return apiError(404, 'NOT_FOUND', 'User not found');
  if (!farmId || !caller.farms.some((farm) => farm.id === farmId)) {
    return apiError(404, 'NOT_FOUND', 'Farm not found');
  }
  return { user, meta, farmId };
}

/** openapi `UserCashPermissionResponseDTO`: false where the Owner granted nothing. */
function cashAnswer(userId: string, farmId: string) {
  const grant = metaOf(userId).cash[farmId];
  return { userId, farmId, cashPay: grant?.out === true, cashReceive: grant?.in === true };
}
