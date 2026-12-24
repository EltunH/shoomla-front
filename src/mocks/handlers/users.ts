import { http } from '../journal';
import { z } from 'zod';
import { roleSchema, type Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { MODULES, type ModuleId } from '@/shared/config/routes';
import { logAudit } from '../audit';
import { db, isLive } from '../db';
import { EMPLOYEES } from '../fieldWork';
import { USERS, type MockRoleId, type MockUser } from '../fixtures';
import { apiError, ok, page } from '../respond';
import { askedFarmId, guard, holdsFarm, userFromRequest } from '../session';
import { ACCOUNTS, cashUsersOf, metaOf, orgUsers, type AccountMeta } from '../users';
import {
  allowedOn,
  customRoles,
  effectiveRow,
  isMoneySwitch,
  nextToken,
  roleOn,
  roleRowFor,
  TOGGLE_LAYOUT,
  userRowKey,
  userRows,
  type MockRoleLevel,
  type MockRoleRow,
} from '../roles';

// Mock of `/v1/users` (S3 RS3a; BW8d4: the backend contract, api/openapi.json at 82533ed, BE
// src/modules/users/services/user.service.ts): every endpoint the Sahib's, others 403. An invite instead of a password,
// four derived statuses (`UserStatus`), no delete, the last active Sahib kept (409 LAST_OWNER rule 3.2.4-2), the e-mail
// unique everywhere with a generic answer and no field (rule 3.2.5-email), the e-mail not in the PATCH, scope
// «Bütün bağlar» xor ≥ 1 orchard (rule 3.2.5-scope). No rule on the name (owner Q332 a is the form's own check, AN-263 asked).
// BR-71 on the row: `note`, `employee`, `cash[]` (Q494 a); the note is written too (owner Q519 b, OA11).
const v1 = `${env.apiBaseUrl}/v1/users`;
const OWNER_ONLY = ['OWNER'] as const;
/** The DTO's `@IsEmail()` stand-in (BE create-user-request.dto.ts). */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** `AUTH_INVITE_RESEND_INTERVAL_SECONDS` of the backend's `.env.example` (provisional). */
const RESEND_INTERVAL_MS = 300_000;
/** One reset link per account a minute (rule 3.2.4-link-interval, user.service.ts). */
const RESET_INTERVAL_MS = 60_000;
/** OWNER_MAIL_LIMIT (openapi POST /v1/users, reset-password, resend-invite): account mails per organisation, 24 h. */
const MAIL_LIMIT = 100;
const MAIL_WINDOW_MS = 86_400_000;

/**
 * One account mail of the organisation, called as the last check before the write: past the cap of the rolling 24 hours
 * 429 RATE_LIMITED 3.2.5-mail-limit (nothing written), else the mail is counted and null returned.
 */
function mailRefused(orgId: string) {
  const since = Date.now() - MAIL_WINDOW_MS;
  const sent = (db.ownerMails.get(orgId) ?? []).filter((at) => at > since);
  db.ownerMails.set(orgId, sent);
  if (sent.length >= MAIL_LIMIT) {
    return apiError(429, 'RATE_LIMITED', 'The account mail limit of 24 hours is reached', {
      rule: '3.2.5-mail-limit',
    });
  }
  sent.push(Date.now());
  return null;
}

const scopeSchema = z.object({ allFarms: z.boolean(), farmIds: z.array(z.string()).optional() });
/** A role per scope farm (group RE4, owner Q486 a; AN-312, pending BR-11): sent only when the roles differ. */
const farmRolesSchema = z.array(z.object({ farmId: z.string(), role: z.string() })).optional();
/** The user note (AN-261, owner Q519 b; pending BR-71): ≤ 500 characters, `null` clears it. */
const NOTE_MAX = 500;
const noteSchema = z.string().nullable().optional();
/** The system role a user's `role` answers: a created role's base (`customRoleId` beside it), else the role itself. */
const baseOf = (role: MockRoleId) =>
  customRoles.find((item) => item.id === role)?.baseRole ?? (role as Role);
const createSchema = z.object({
  clientUuid: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.string(),
  customRoleId: z.string().nullish(),
  scope: scopeSchema,
  farmRoles: farmRolesSchema,
  note: noteSchema,
  employeeId: z.string().nullable().optional(),
});
const updateSchema = z.object({
  updatedAt: z.string(),
  name: z.string().optional(),
  role: z.string().optional(),
  customRoleId: z.string().nullish(),
  scope: scopeSchema.optional(),
  farmRoles: farmRolesSchema,
  note: noteSchema,
  /** The linked İşçilər person (owner Q622 a, pending BR-71): a live employee; `null` takes the link away. */
  employeeId: z.string().nullable().optional(),
});

const fieldError = (field: string, rule: string, message: string) =>
  apiError(422, 'VALIDATION', message, { rule, details: { field } });
/** A DTO validation failure (BE app.module.ts:51-57): no rule, `details[{field, constraints}]`. */
const invalid = (field: string, constraint: string) =>
  apiError(422, 'VALIDATION', 'Validation failed', {
    details: [{ field, constraints: [constraint] }],
  });
/** The DTO's `@MaxLength(500)` the backend is asked for (BR-71). */
const noteTooLong = (note: string | null | undefined) =>
  note && note.length > NOTE_MAX
    ? invalid('note', `note must be shorter than or equal to ${String(NOTE_MAX)} characters`)
    : null;
/** A guarded transition that found the account in another state (BE `guardedUpdate`, rule 3.0.4-2). */
const notInState = () =>
  apiError(409, 'STALE_UPDATE', 'The user is no longer in the state this action expects', {
    rule: '3.0.4-2',
  });
const lastOwner = () =>
  apiError(409, 'LAST_OWNER', 'The last active owner cannot be deactivated or demoted', {
    rule: '3.2.4-2',
  });
const inactiveLink = () =>
  apiError(422, 'VALIDATION', 'A deactivated account is sent no invitation or reset link', {
    rule: '3.2.5-inactive',
  });

/** Derived status (BE user.converter.ts statusOf): inactive → locked → invite pending → active. */
function statusOf(meta: AccountMeta) {
  if (!meta.active) return 'INACTIVE';
  if (meta.lockedUntil !== null && meta.lockedUntil > new Date().toISOString()) return 'LOCKED';
  return meta.invitePending ? 'INVITE_PENDING' : 'ACTIVE';
}

/** The linked live İşçilər person and its orchard (AN-262), the target of «qeydə bax». */
const employeeOf = (id: string | null) => {
  const person = EMPLOYEES.find((item) => item.id === id && isLive(item));
  return person ? { id: person.id, farmId: person.farmId } : null;
};
/**
 * A sent `employeeId` that names no live active İşçilər person, or one another account has (owner Q622 a, BR-71): 422
 * `details.field`, no rule (user.service.ts:847-857, :1135).
 */
const badEmployee = (id: string | null | undefined, userId?: string) => {
  if (!id || (userId !== undefined && ACCOUNTS[userId]?.employeeId === id)) return null;
  const isActive = EMPLOYEES.some((item) => item.id === id && isLive(item) && item.active);
  const isLinked = Object.entries(ACCOUNTS).some(
    ([other, meta]) => other !== userId && meta.employeeId === id,
  );
  return isActive && !isLinked
    ? null
    : apiError(422, 'VALIDATION', 'The employee is inactive or linked to another account', {
        details: { field: 'employeeId' },
      });
};

/**
 * openapi `UserResponseDTO` (`farmIds` only without «Bütün bağlar»; a created role as its base `role` + `customRoleId`)
 * + the BR-71 extras `employee`, `note`, `cash`.
 */
function view(user: MockUser) {
  const meta = metaOf(user.id);
  const allFarms = user.farmIds.length === 0;
  const isSystem = roleSchema.safeParse(user.role).success;
  return {
    id: user.id,
    createdAt: meta.createdAt,
    updatedAt: meta.updatedAt,
    name: user.name,
    email: user.email,
    role: baseOf(user.role),
    customRoleId: isSystem ? null : user.role,
    active: meta.active,
    allFarms,
    periodLockDelegate: meta.periodLockDelegate,
    status: statusOf(meta),
    lockedUntil: meta.lockedUntil,
    lastLoginAt: meta.lastLoginAt,
    inviteSentAt: meta.inviteSentAt,
    ...(allFarms ? {} : { farmIds: user.farmIds }),
    ...(user.farmRoles ? { farmRoles: user.farmRoles } : {}),
    employee: employeeOf(meta.employeeId),
    note: meta.note,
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
    farmOverrides: farmOverridesOf(user),
  };
}

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();

/** The signed-in Sahib, or the 401 / 403 answer. */
async function ownerOf(request: Request) {
  const denied = await guard(request, OWNER_ONLY);
  if (denied) return denied;
  return userFromRequest(request) ?? apiError(401, 'UNAUTHORIZED', 'Not signed in');
}

/** The caller's organisation account named in the path, or null. */
function target(request: Request, id: unknown) {
  const caller = userFromRequest(request);
  return caller ? (orgUsers(caller.id).find((user) => user.id === id) ?? null) : null;
}

/**
 * An active Sahib who may not be deactivated, demoted or (`narrowed`) limited to some farms: the last one, or the last
 * one covering every farm (BE `assertNotLastOwner`, user.service.ts:957-984).
 */
function isLastOwner(user: MockUser, narrowed = false) {
  if (user.role !== 'OWNER' || !ACCOUNTS[user.id]?.active) return false;
  const others = orgUsers(user.id).filter(
    (other) => other.id !== user.id && other.role === 'OWNER' && ACCOUNTS[other.id]?.active,
  );
  if (!narrowed && others.length === 0) return true;
  return user.farmIds.length === 0 && !others.some((other) => other.farmIds.length === 0);
}

/**
 * The role a write names (openapi `role` + `customRoleId`): a system role (the DTO's enum, else 422), and a created role
 * of the organisation (3.10.5-fk) whose base is `role` (3.2.5-custom-role); stored as the created role's id.
 */
function roleOfWrite(request: Request, role: string, customRoleId: string | null | undefined) {
  if (!roleSchema.safeParse(role).success)
    return invalid('role', 'role must be one of the following values');
  if (customRoleId == null) return roleOf(request, role);
  const created = roleOf(request, customRoleId);
  if (created instanceof Response || roleSchema.safeParse(created).success) {
    return fieldError('customRoleId', '3.10.5-fk', 'customRoleId must be a live custom role');
  }
  if (role !== baseOf(created)) {
    return fieldError(
      'customRoleId',
      '3.2.5-custom-role',
      'The custom role’s base role is not `role`',
    );
  }
  return created;
}

/**
 * One of the six system roles or a role the Sahib created in the organisation (group RE3, owner Q482 a; AN-310), else
 * the DTO's enum refusal. The farm roles still name a created role by its id (pending BR-11).
 */
function roleOf(request: Request, role: string) {
  const system = roleSchema.safeParse(role);
  if (system.success) return system.data;
  const orgId = metaOf(userFromRequest(request)?.id ?? '').orgId;
  const created = customRoles.find((item) => item.id === role && item.orgId === orgId);
  return created ? created.id : invalid('role', 'role must be a role of the organisation');
}

/** «Bütün bağlar» xor ≥ 1 orchard of the organisation (BE user.service.ts:770-788; an unknown orchard 404, :515). */
function scopeOf(request: Request, scope: z.infer<typeof scopeSchema>) {
  const orgFarms = userFromRequest(request)?.farms ?? [];
  const farmIds = [...new Set(scope.farmIds ?? [])];
  if (scope.allFarms === farmIds.length > 0) {
    return apiError(422, 'VALIDATION', 'Select at least one farm, or mark every farm', {
      rule: '3.2.5-scope',
    });
  }
  if (scope.allFarms) return { farmIds: [], farms: orgFarms };
  const farms = orgFarms.filter((farm) => farmIds.includes(farm.id));
  if (farms.length !== farmIds.length) {
    return apiError(404, 'NOT_FOUND', 'Farm not found', { rule: '3.2.5-scope' });
  }
  return { farmIds: farms.map((farm) => farm.id), farms };
}

/**
 * The role per farm of a farm scope (group RE4, Müzakirə 1b, owner Q486 a; AN-312): one entry per scope farm, each a
 * role of the organisation, never the Sahib (organisation-wide, Müzakirə 1c), none with «Bütün bağlar». Answers the
 * list in scope order (undefined when not sent).
 */
function farmRolesOf(
  request: Request,
  farmRoles: z.infer<typeof farmRolesSchema>,
  farmIds: readonly string[],
) {
  if (!farmRoles) return undefined;
  const asked = farmRoles.map((item) => item.farmId);
  if (
    farmIds.length === 0 ||
    asked.length !== farmIds.length ||
    farmIds.some((id) => !asked.includes(id))
  )
    return invalid('farmRoles', 'farmRoles must name every farm of the scope once');
  const list: { farmId: string; role: MockRoleId }[] = [];
  for (const farmId of farmIds) {
    const role = roleOf(request, farmRoles.find((item) => item.farmId === farmId)?.role ?? '');
    if (role instanceof Response) return role;
    if (role === 'OWNER') return invalid('farmRoles', 'the owner role is organisation-wide');
    list.push({ farmId, role });
  }
  return list;
}

/**
 * The stored role fields: the farm roles only while they differ (else that one role on every farm); a write that names
 * a role or a scope without farm roles drops them.
 */
function rolesToStore(role: MockRoleId, list: { farmId: string; role: MockRoleId }[] | undefined) {
  const first = list?.[0];
  if (!list || !first) return { role, farmRoles: undefined };
  return new Set(list.map((item) => item.role)).size > 1
    ? { role, farmRoles: list }
    : { role: first.role, farmRoles: undefined };
}

/** One account action (3.02-users.md:65-69): the Sahib's, on an account of the organisation. */
const action = (
  path: string,
  run: (user: MockUser, meta: AccountMeta, request: Request) => Response,
) =>
  http.post(`${v1}/:id/${path}`, async ({ request, params }) => {
    const denied = await guard(request, OWNER_ONLY);
    if (denied) return denied;
    const user = target(request, params.id);
    const meta = user ? ACCOUNTS[user.id] : undefined;
    if (!user || !meta) return apiError(404, 'NOT_FOUND', 'User not found');
    return run(user, meta, request);
  });

/** «registry:employees READ» (openapi `GET /v1/users/cash-persons` reads with the employee list's right). */
const STAFF_READERS = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'OPERATOR', 'VIEWER'] as const;

export const usersHandlers = [
  // openapi `GET /v1/users/cash-persons?farmId&direction` (BW8j1): the system users a farm's payer (OUT) or receiver
  // (IN) list offers, id and name, one page by name.
  http.get(`${v1}/cash-persons`, async ({ request }) => {
    const denied = await guard(request, STAFF_READERS);
    if (denied) return denied;
    const params = new URL(request.url).searchParams;
    const farmId = params.get('farmId') ?? '';
    const direction = params.get('direction');
    if (direction !== 'OUT' && direction !== 'IN')
      return apiError(422, 'VALIDATION', 'direction must be OUT or IN', {
        details: { field: 'direction' },
      });
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm not held');
    const rows = cashUsersOf(userFromRequest(request)?.id ?? '', farmId, direction);
    return page(rows, { page: 1, limit: 100, total: rows.length });
  }),
  // The organisation's accounts newest first (BE user.repo `created_at DESC`); offset paging 20 / 100.
  http.get(v1, async ({ request }) => {
    const caller = await ownerOf(request);
    if (caller instanceof Response) return caller;
    const rows = orgUsers(caller.id)
      .toSorted((a, b) => metaOf(b.id).createdAt.localeCompare(metaOf(a.id).createdAt))
      .map(view);
    const params = new URL(request.url).searchParams;
    const pageNumber = Math.max(1, Number(params.get('page') ?? 1));
    const limit = Math.min(100, Math.max(1, Number(params.get('limit') ?? 20)));
    const start = (pageNumber - 1) * limit;
    return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
  }),

  // «Yeni istifadəçi»: a passwordless account and an invite e-mail; the same `clientUuid` again answers the account
  // it created (openapi POST).
  http.post(v1, async ({ request }) => {
    const caller = await ownerOf(request);
    if (caller instanceof Response) return caller;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const retry = orgUsers(caller.id).find(
      (user) => user.id === db.createdByClient.get(body.data.clientUuid),
    );
    if (retry) return ok(view(retry), 201);
    const name = body.data.name.trim();
    const email = body.data.email.trim().toLowerCase();
    if (!name) return invalid('name', 'name should not be empty');
    if (!EMAIL.test(email)) return invalid('email', 'email must be an email');
    const role = roleOfWrite(request, body.data.role, body.data.customRoleId);
    if (role instanceof Response) return role;
    const scope = scopeOf(request, body.data.scope);
    if (scope instanceof Response) return scope;
    const farmRoles = farmRolesOf(request, body.data.farmRoles, scope.farmIds);
    if (farmRoles instanceof Response) return farmRoles;
    const longNote = noteTooLong(body.data.note) ?? badEmployee(body.data.employeeId);
    if (longNote) return longNote;
    // Global uniqueness, the existing account not named, no field (BE user.service.ts:178-183).
    if (USERS.some((user) => user.email === email)) {
      return apiError(422, 'VALIDATION', 'An account could not be created with these details', {
        rule: '3.2.5-email',
      });
    }
    // At the cap no account is created (openapi POST /v1/users).
    const capped = mailRefused(metaOf(caller.id).orgId);
    if (capped) return capped;
    const created: MockUser = {
      id: `u-${crypto.randomUUID()}`,
      name,
      email,
      ...rolesToStore(role, farmRoles),
      ...scope,
    };
    USERS.push(created);
    const now = new Date().toISOString();
    ACCOUNTS[created.id] = {
      orgId: metaOf(caller.id).orgId,
      active: true,
      invitePending: true,
      lockedUntil: null,
      employeeId: body.data.employeeId ?? null,
      note: body.data.note ?? null,
      periodLockDelegate: false,
      cash: {},
      inviteSentAt: now,
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
    };
    db.createdByClient.set(body.data.clientUuid, created.id);
    return ok(view(created), 201);
  }),

  // Name, role, scope; the e-mail is not editable; optimistic lock; the last Sahib kept (409 LAST_OWNER).
  http.patch(`${v1}/:id`, async ({ request, params }) => {
    const denied = await guard(request, OWNER_ONLY);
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
    if (!name) return invalid('name', 'name should not be empty');
    // A role change without `customRoleId` takes the created role away (openapi PATCH); `customRoleId` alone keeps the
    // base and sets it, null takes it away.
    const sentRoles = body.data.role !== undefined || body.data.customRoleId !== undefined;
    const baseNow = baseOf(user.role);
    const role = sentRoles
      ? roleOfWrite(request, body.data.role ?? baseNow, body.data.customRoleId)
      : user.role;
    if (role instanceof Response) return role;
    if (role !== 'OWNER' && isLastOwner(user)) return lastOwner();
    const scope =
      body.data.scope === undefined
        ? { farmIds: user.farmIds, farms: user.farms }
        : scopeOf(request, body.data.scope);
    if (scope instanceof Response) return scope;
    if (scope.farmIds.length > 0 && isLastOwner(user, true)) return lastOwner();
    const farmRoles = farmRolesOf(request, body.data.farmRoles, scope.farmIds);
    if (farmRoles instanceof Response) return farmRoles;
    const longNote = noteTooLong(body.data.note) ?? badEmployee(body.data.employeeId, user.id);
    if (longNote) return longNote;
    // A write naming a role, a scope or farm roles sets them anew; a name-only edit keeps the farm roles.
    const { scope: sentScope, farmRoles: sentFarmRoles } = body.data;
    const roles =
      sentRoles || sentScope !== undefined || sentFarmRoles !== undefined
        ? rolesToStore(role, farmRoles)
        : { role: user.role, farmRoles: user.farmRoles };
    const before = { ...user };
    Object.assign(user, { name, ...roles, ...scope });
    dropRowsOutsideScope(userFromRequest(request) ?? user, user, before);
    // A grant ends with its farm; a Sahib needs no lock delegate (user.service.ts:709-721).
    meta.cash = Object.fromEntries(
      Object.entries(meta.cash).filter(([id]) => user.farms.some((farm) => farm.id === id)),
    );
    if (role === 'OWNER') meta.periodLockDelegate = false;
    if (body.data.note !== undefined) meta.note = body.data.note;
    if (body.data.employeeId !== undefined) meta.employeeId = body.data.employeeId;
    meta.updatedAt = nextStamp(meta.updatedAt);
    return ok(view(user));
  }),

  // Deactivation ends every session of the account (3.01 q6); the last active Sahib is kept; a transition from another
  // state 409 (BE user.service.ts:660-700): deactivate an inactive one, activate an active one, unlock a non-locked one.
  action('deactivate', (user, meta) => {
    if (isLastOwner(user)) return lastOwner();
    if (!meta.active) return notInState();
    // The cash grants and the lock delegate end with it (user.service.ts:761-769).
    Object.assign(meta, { active: false, cash: {}, periodLockDelegate: false });
    meta.updatedAt = nextStamp(meta.updatedAt);
    for (const [token, userId] of db.tokens) if (userId === user.id) db.tokens.delete(token);
    return ok(view(user));
  }),
  action('activate', (user, meta) => {
    if (meta.active) return notInState();
    meta.active = true;
    meta.updatedAt = nextStamp(meta.updatedAt);
    return ok(view(user));
  }),
  action('unlock', (user, meta) => {
    if (statusOf(meta) !== 'LOCKED') return notInState();
    meta.lockedUntil = null;
    meta.updatedAt = nextStamp(meta.updatedAt);
    return ok(view(user));
  }),
  // A link only, answered with the row; never to a deactivated account (BE user.service.ts:229-330). The invite again:
  // refused once accepted (422 3.2.4-9) and inside the resend interval (429 RATE_LIMITED). Each is an account mail
  // (429 3.2.5-mail-limit at the cap).
  action('reset-password', (user, meta) => {
    if (!meta.active) return inactiveLink();
    if (Date.now() - (db.resetLinks.get(user.id) ?? 0) < RESET_INTERVAL_MS) {
      return apiError(429, 'RATE_LIMITED', 'A reset link was sent a moment ago', {
        rule: '3.2.4-link-interval',
      });
    }
    const capped = mailRefused(meta.orgId);
    if (capped) return capped;
    db.resetLinks.set(user.id, Date.now());
    return ok(view(user));
  }),
  action('resend-invite', (user, meta) => {
    if (!meta.active) return inactiveLink();
    if (!meta.invitePending) {
      return apiError(422, 'VALIDATION', 'This account has already accepted its invitation', {
        rule: '3.2.4-9',
      });
    }
    const sentAt = meta.inviteSentAt === null ? null : Date.parse(meta.inviteSentAt);
    if (sentAt !== null && Date.now() - sentAt < RESEND_INTERVAL_MS) {
      return apiError(429, 'RATE_LIMITED', 'An invitation was sent recently', { rule: '3.2.4-9' });
    }
    const capped = mailRefused(meta.orgId);
    if (capped) return capped;
    meta.inviteSentAt = new Date().toISOString();
    return ok(view(user));
  }),

  // Z-20 period-lock delegate (openapi `PUT /v1/users/{id}/period-lock-delegate`, BE user.service.ts:392-425): the
  // Sahib lets a person move the lock forward. The same value first (200, nothing changes); an owner holds no grant
  // (422 R-52-delegate); a deactivated person is granted nothing (422 3.2.5-inactive), taking it away always goes.
  http.put(`${v1}/:id/period-lock-delegate`, async ({ request, params }) => {
    const denied = await guard(request, OWNER_ONLY);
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

// The per-user permission row (Phase UPR, owner Q743 a / Q744 a / Q745 a; pending BR-185, DOC2-2026-12.md:1865-1969).
const LEVELS: readonly MockRoleLevel[] = ['NONE', 'VIEW', 'FULL'];
const userFieldRefusal = (field: 'farmId' | 'modules' | 'toggles', message: string) =>
  apiError(422, 'VALIDATION', message, { details: { field } });
const permissionsSchema = z.object({
  farmId: z.string(),
  modules: z.record(z.string(), z.unknown()),
  toggles: z.array(z.object({ module: z.string(), key: z.string(), on: z.boolean() })),
  updatedAt: z.string().nullable(),
});

/** BR-185 «Journal»: one line per changed cell, `<module>` for a level and `<module>.<key>` for a toggle. */
function cellDiff(from: MockRoleRow, to: MockRoleRow) {
  return [
    ...MODULES.filter((module) => from.modules[module] !== to.modules[module]).map((module) => ({
      field: module,
      old: from.modules[module],
      new: to.modules[module],
    })),
    ...from.toggles.flatMap((toggle) => {
      const next = to.toggles.find(
        (item) => item.module === toggle.module && item.key === toggle.key,
      );
      return next && next.on !== toggle.on
        ? [{ field: `${toggle.module}.${toggle.key}`, old: toggle.on, new: next.on }]
        : [];
    }),
  ];
}

/**
 * The journal row of a user row's change (BR-185 «Journal»): entity the user, the farm, and the cell diff after two
 * unchanged parts that name whose rights on which farm (the name as written then, AN-350; gate UPR2 G-1).
 */
function journalRights(
  caller: MockUser,
  operation: 'user_permissions_changed' | 'user_permissions_cleared',
  user: MockUser,
  farmId: string,
  diff: ReturnType<typeof cellDiff>,
) {
  logAudit(caller, {
    sourceModule: 'registry:users',
    operation,
    farmId,
    sourceEntityId: user.id,
    diff: [
      { field: 'name', old: user.name, new: user.name },
      { field: 'farmId', old: farmId, new: farmId },
      ...diff,
    ],
  });
}

/** `GET …/permissions` `data`: the user's row when present, else the role's row with no token (BR-185 «Reads»). */
function permissionsAnswer(user: MockUser, farmId: string, row: MockRoleRow) {
  const own = userRows.get(userRowKey(user.id, farmId));
  return {
    userId: user.id,
    farmId,
    role: roleOn(user, farmId),
    hasOverride: own !== undefined,
    modules: { ...row.modules },
    toggles: row.toggles.map((toggle) => ({ ...toggle })),
    updatedAt: own?.updatedAt ?? null,
  };
}

/**
 * The shared gate (BR-185 «Who», errors table): the Sahib, a user of the organisation (404), a farm (422), a farm of the
 * Sahib's scope and a non-OWNER user (403), a farm of the user's scope (422 `farmId`); with the effective row.
 */
async function permissionsTarget(request: Request, id: unknown, farmId: string | null) {
  const caller = await ownerOf(request);
  if (caller instanceof Response) return caller;
  const user = target(request, id);
  if (!user) return apiError(404, 'NOT_FOUND', 'User not found');
  if (!farmId) return userFieldRefusal('farmId', 'farmId should not be empty');
  if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope');
  if (user.role === 'OWNER' || roleOn(user, farmId) === 'OWNER')
    return apiError(403, 'FORBIDDEN_SCOPE', 'An owner has every right: no row');
  if (!user.farms.some((farm) => farm.id === farmId))
    return userFieldRefusal('farmId', 'The user does not work on this farm');
  const row = effectiveRow(user, farmId);
  if (!row) return apiError(404, 'NOT_FOUND', 'Role not found');
  return { caller, user, farmId, row };
}

/**
 * A row the scope lost (BR-185 «The user leaves a farm's scope»): deleted, journalled as cleared; «new» is the row of
 * the role the user held on that farm before the change (`before`, gate UPR2 G-3).
 */
function dropRowsOutsideScope(caller: MockUser, user: MockUser, before: MockUser) {
  for (const [key, row] of userRows) {
    const farmId = key.slice(user.id.length + 1);
    if (!key.startsWith(`${user.id}:`) || user.farms.some((farm) => farm.id === farmId)) continue;
    userRows.delete(key);
    const roleRow = roleRowFor(before, farmId);
    journalRights(
      caller,
      'user_permissions_cleared',
      user,
      farmId,
      roleRow ? cellDiff(row, roleRow) : [],
    );
  }
}

/** `farmOverrides` of `UserResponseDTO` (BR-185 «Reads»): one per scope farm, farm id order; `[]` for an OWNER. */
const farmOverridesOf = (user: MockUser) =>
  user.role === 'OWNER'
    ? []
    : user.farms
        .map((farm) => farm.id)
        .toSorted()
        .map((farmId) => {
          const own = userRows.get(userRowKey(user.id, farmId));
          return {
            farmId,
            hasOverride: own !== undefined,
            roleChanged: own !== undefined && own.role !== roleOn(user, farmId),
          };
        });

const permissionsHandlers = [
  http.get(`${v1}/:id/permissions`, async ({ request, params }) => {
    const gate = await permissionsTarget(request, params.id, askedFarmId(request));
    if (gate instanceof Response) return gate;
    return ok(permissionsAnswer(gate.user, gate.farmId, gate.row));
  }),

  // The whole row with the GET's token (`null` = no row yet); the rules of the role's row (BR-185 «Rules on a write»).
  http.put(`${v1}/:id/permissions`, async ({ request, params }) => {
    const body = permissionsSchema.safeParse(await request.clone().json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const gate = await permissionsTarget(request, params.id, body.data.farmId);
    if (gate instanceof Response) return gate;
    const { caller, user, farmId, row } = gate;
    const { modules: sentModules, toggles: sent, updatedAt } = body.data;
    const modules = Object.fromEntries(
      MODULES.map((module) => [module, LEVELS.find((level) => level === sentModules[module])]),
    );
    if (
      Object.keys(sentModules).length !== MODULES.length ||
      Object.values(modules).some((level) => level === undefined)
    )
      return userFieldRefusal('modules', 'Every module once, with NONE, VIEW or FULL');
    const levels = modules as Record<ModuleId, MockRoleLevel>;
    const pairs = TOGGLE_LAYOUT.map((layout) =>
      sent.filter((item) => item.module === layout.module && item.key === layout.key),
    );
    if (sent.length !== TOGGLE_LAYOUT.length || pairs.some((found) => found.length !== 1))
      return userFieldRefusal('toggles', 'Every toggle pair once');
    const toggles = TOGGLE_LAYOUT.map((layout, at) => ({
      ...layout,
      on: pairs[at]?.[0]?.on === true,
    }));
    if (toggles.some((toggle) => toggle.on && !allowedOn(toggle, levels)))
      return userFieldRefusal('toggles', 'A write toggle needs its module at FULL');
    if (levels.finance !== 'NONE' && !toggles.some((toggle) => isMoneySwitch(toggle) && toggle.on))
      return apiError(422, 'VALIDATION', 'Finance needs the money amounts', {
        rule: '4.3-money-finance',
        details: { field: 'modules.finance', subject: 'finance', needs: 'SEE_MONEY' },
      });
    const key = userRowKey(user.id, farmId);
    const own = userRows.get(key);
    if ((own?.updatedAt ?? null) !== updatedAt)
      return apiError(409, 'STALE_UPDATE', 'The row was changed meanwhile', { rule: '3.0.4' });
    const role = roleOn(user, farmId);
    const next = {
      role,
      modules: levels,
      toggles,
      updatedAt: nextToken(own?.updatedAt ?? row.updatedAt),
    };
    const diff = cellDiff(row, next);
    // The stored row again (and the role it was saved under) changes nothing, no journal (BR-185 «Writes»).
    if (own && diff.length === 0 && own.role === role)
      return ok(permissionsAnswer(user, farmId, own));
    userRows.set(key, next);
    journalRights(caller, 'user_permissions_changed', user, farmId, diff);
    return ok(permissionsAnswer(user, farmId, next));
  }),

  // «Rola qaytar»: the row goes; 200 with the role's row; no row → 200, nothing written.
  http.delete(`${v1}/:id/permissions`, async ({ request, params }) => {
    const gate = await permissionsTarget(request, params.id, askedFarmId(request));
    if (gate instanceof Response) return gate;
    const { caller, user, farmId, row } = gate;
    const roleRow = roleRowFor(user, farmId);
    if (!userRows.delete(userRowKey(user.id, farmId)) || !roleRow)
      return ok(permissionsAnswer(user, farmId, roleRow ?? row));
    journalRights(caller, 'user_permissions_cleared', user, farmId, cellDiff(row, roleRow));
    return ok(permissionsAnswer(user, farmId, roleRow));
  }),
];
usersHandlers.push(...permissionsHandlers);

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
