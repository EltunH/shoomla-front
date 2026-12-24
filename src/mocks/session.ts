import { allowsOn, canSee, toggleOn, type Role, type ToggleId } from '@/features/auth';
import { ALL_FARMS_ID } from '@/shared/api';
import type { ModuleId } from '@/shared/config/routes';
import { apiError } from './respond';
import { logAudit, SUBJECT_CODE } from './audit';
import { db } from './db';
import { EMPLOYEES } from './fieldWork';
import { USERS, type MockRoleId, type MockUser } from './fixtures';
import { platformDb, type MockPlatformSession } from './platform';
import { accessOn, roleOn } from './roles';

// Stand-in for the browser's httpOnly refresh cookie. App code never reads it; only these mock handlers do, the way
// only the server reads a real httpOnly cookie. sessionStorage keeps it across reloads like a session cookie.
const COOKIE_KEY = 'shoomla.mock.refresh-cookie';

type RefreshCookie = { token: string; userId: string };

export const refreshCookie = {
  read(): RefreshCookie | null {
    const raw = sessionStorage.getItem(COOKIE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    if (!('token' in parsed) || !('userId' in parsed)) return null;
    const { token, userId } = parsed;
    return typeof token === 'string' && typeof userId === 'string' ? { token, userId } : null;
  },
  set(userId: string) {
    const cookie: RefreshCookie = { token: `mock-refresh-${crypto.randomUUID()}`, userId };
    sessionStorage.setItem(COOKIE_KEY, JSON.stringify(cookie));
  },
  clear() {
    sessionStorage.removeItem(COOKIE_KEY);
  },
};

/** Signs the user in on the mock server: sets the refresh cookie and returns a fresh access token. */
export function issueSession(userId: string) {
  const accessToken = `mock-access-${crypto.randomUUID()}`;
  db.tokens.set(accessToken, userId);
  refreshCookie.set(userId);
  return { accessToken, expiresIn: 3600 };
}

/** Live Super Admin org-entry session behind the request's bearer token, or null (BR-162). */
export function entrySessionFromRequest(request: Request): MockPlatformSession | null {
  const header = request.headers.get('Authorization') ?? '';
  const token = header.replace(/^Bearer /, '');
  const sessionId = platformDb.entryTokens.get(token);
  if (!sessionId) return null;
  const session = platformDb.sessions.find((s) => s.sessionId === sessionId);
  if (!session || session.endedAt !== null || Date.parse(session.expiresAt) <= Date.now()) {
    return null;
  }
  return session;
}

/**
 * The account behind the request's bearer token, whatever its role, or null. An account of a role the Sahib created
 * signs in once its role sees a module (group RE4, RE4-14; P:16727-16732) and reads `/me`.
 */
export function accountFromRequest(request: Request): MockUser | null {
  const header = request.headers.get('Authorization') ?? '';
  const token = header.replace(/^Bearer /, '');
  const userId = db.tokens.get(token);
  if (userId) return USERS.find((candidate) => candidate.id === userId) ?? null;
  if (entrySessionFromRequest(request)) {
    return USERS.find((candidate) => candidate.id === 'u-owner') ?? null;
  }
  return null;
}

/** What `guard` settled for a request: its farm, the farms it may touch and the caller's role there (group RE5). */
const settled = new WeakMap<
  Request,
  { farmId: string | null; farmIds: readonly string[]; role: MockRoleId }
>();

/**
 * The account behind the token as the request sees it (group RE5): its role on the request's farm and only the farms
 * the guard let it touch, so a read under «Bütün bağlar» covers only the farms where the role sees the module and a
 * handler's role rule reads the farm's role. Before a guard ran, the account as stored.
 */
export function userFromRequest(request: Request): MockUser | null {
  const user = accountFromRequest(request);
  const seen = settled.get(request);
  if (!user || !seen) return user;
  return {
    ...user,
    role: seen.role,
    farms: user.farms.filter((farm) => seen.farmIds.includes(farm.id)),
    farmIds: user.farmIds.filter((id) => seen.farmIds.includes(id)),
  };
}

/**
 * The farm a read asks for; null = «Bütün bağlar», sent as `farmId=all` (owner Q446 a) or, by the older calls, left
 * out. Every mock read takes its `farmId` from here.
 */
export function askedFarmId(request: Request): string | null {
  const farmId = new URL(request.url).searchParams.get('farmId');
  return farmId === ALL_FARMS_ID ? null : farmId;
}

/**
 * The orchards a read covers (AN-92 / AN-117): the asked `farmId` when the user holds it, else null (403 or empty);
 * none asked («Bütün bağlar», owner Q47 b) = every orchard the user holds (`user.farms`, the season orchards too).
 */
export function heldFarmsOf(request: Request) {
  const farmId = askedFarmId(request);
  const own = userFromRequest(request)?.farms ?? [];
  if (!farmId) return own;
  const asked = own.filter((farm) => farm.id === farmId);
  return asked.length ? asked : null;
}

/** Whether the user holds the orchard a write names. */
export const holdsFarm = (request: Request, farmId: string) =>
  (userFromRequest(request)?.farms ?? []).some((farm) => farm.id === farmId);

/** The nav module of a route (its backend subject) for the level check (group RE5); unknown = the role list alone. */
const MODULE_OF: readonly [RegExp, ModuleId][] = [
  [/^\/v1\/(work-entries|attendance-days|imports\/work-entries)(\/|$)/, 'fieldWork'],
  // The module's own routes (BE irrigation controllers, IRRIGATION); season water names `orchards` in its handler.
  [/^\/v1\/irrigation\/(journal|logs|plans|lakes)(\/|$)/, 'irrigation'],
  // Lakes are the Reyestr subject `registry:lakes` (BE lake.controller.ts:32-33; FX3b, B C8), every system role reads
  // them (rbac-matrix.ts LAKES); season water is the land read (its handler names `orchards`).
  [/^\/v1\/lakes(\/|$)/, 'registry'],
  [/^\/v1\/(machines|fuel-tanks|fuel-moves|fuel)(\/|$)/, 'machinery'],
  [/^\/v1\/parcels\/[^/]+\/(field-records|field-materials|rows\/[^/]+\/materials)$/, 'materials'],
  [/^\/v1\/parcels\/[^/]+\/maturity$/, 'plantings'],
  [/^\/v1\/(parcels|farms)(\/|$)/, 'orchards'],
  [/^\/v1\/(plantings|seasons)(\/|$)/, 'plantings'],
  [
    /^\/v1\/(materials|purchases|price-overrides|stock-disposals|stock-transfers|stocktakes|tara|imports\/stock)(\/|$)/,
    'materials',
  ],
  [
    /^\/v1\/(finance|accounts|balances|cash-counts|cash-operations|inter-farm|payments)(\/|$)/,
    'finance',
  ],
  [
    /^\/v1\/(parties|employees|fin-categories|loss-reasons|products|product-categories|task-types|units|varieties|worker-categories|users|roles|custom-roles|imports\/parties|farm-settings)(\/|$)/,
    'registry',
  ],
];

const pathOf = (request: Request) => new URL(request.url).pathname.replace(/^.*?(\/v1\/)/, '$1');

const moduleOf = (request: Request) =>
  MODULE_OF.find(([pattern]) => pattern.test(pathOf(request)))?.[1] ?? null;

/**
 * The writes an archived farm still takes (owner decision 6a; BE `@AllowsArchivedFarm`, pinned by
 * test/land/archived-farm.spec.ts:21-43): settlement, its own rename and the period lock. The mock's own dry runs
 * (`…/preview`, BR-08) write nothing and pass too.
 */
const ARCHIVED_WRITES: readonly (readonly [method: string, path: RegExp])[] = [
  ['PATCH', /^\/v1\/farms\/[^/]+$/],
  ['POST', /^\/v1\/payments(\/wages|\/employees)?$/],
  ['POST', /^\/v1\/payments\/[^/]+\/cancel$/],
  ['POST', /^\/v1\/cash-operations$/],
  ['POST', /^\/v1\/cash-operations\/[^/]+\/cancel$/],
  ['POST', /^\/v1\/finance\/(events|opening-balances|damage-entries)\/[^/]+\/cancel$/],
  // The party of a credit record written without one (BR-98, owner Q639 a): it settles who is owed.
  ['PATCH', /^\/v1\/finance\/events\/[^/]+\/party$/],
  ['POST', /^\/v1\/(purchases|fuel-moves)\/[^/]+\/void$/],
  ['POST', /^\/v1\/finance\/salaries\/calculate$/],
  ['POST', /^\/v1\/work-entries\/[^/]+\/cancel$/],
  ['PUT', /^\/v1\/farm-settings\/(lock-date|lock-notice)$/],
  ['POST', /\/preview$/],
];

const takesArchived = (request: Request) =>
  ARCHIVED_WRITES.some(([method, path]) => request.method === method && path.test(pathOf(request)));

/** Whether a farm of the demo organisations is archived (its status on the session farms, as `/me` sends it). */
const isArchivedFarm = (farmId: string) =>
  USERS.some((user) => user.farms.some((farm) => farm.id === farmId && farm.status === 'ARCHIVED'));

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** The farm of a stored record by its id (or its parcel's), the way the backend loads a record before its check. */
function farmOfRecord(id: string): string | null {
  const sources: unknown[] = [EMPLOYEES, ...Object.values(db)];
  for (const source of sources) {
    const items = Array.isArray(source)
      ? source
      : source instanceof Map
        ? [...source.values()]
        : [];
    for (const item of items) {
      if (!isRecord(item) || item.id !== id) continue;
      if (typeof item.farmId === 'string') return item.farmId;
      if (typeof item.parcelId === 'string' && item.parcelId !== id)
        return farmOfRecord(item.parcelId);
    }
  }
  return null;
}

/**
 * The farm a request is about: the query's `farmId`, else a write body's, else the farm of a record its path names;
 * null = «Bütün bağlar» or an organisation-wide record.
 */
async function farmOfRequest(request: Request): Promise<string | null> {
  const asked = askedFarmId(request);
  if (asked) return asked;
  // A handler that read its body before the guard leaves it used: then the path decides.
  if (request.method !== 'GET' && !request.bodyUsed) {
    const body: unknown = await request
      .clone()
      .json()
      .catch(() => null);
    if (isRecord(body) && typeof body.farmId === 'string') return body.farmId;
  }
  const segments = new URL(request.url).pathname.split('/').slice(3);
  for (const segment of segments) {
    const farmId = farmOfRecord(decodeURIComponent(segment));
    if (farmId) return farmId;
  }
  return null;
}

type GuardOptions = {
  /** An «əlavə icazə» toggle that is the right itself (group RE5): the role list then only names the Sahib's default. */
  toggle?: ToggleId;
  /** The module when the path does not name it (the export files). */
  module?: ModuleId;
  /** Money in the answer: «Pul məbləğlərini görür» too (R-63, owner Q488 a). */
  money?: boolean;
  /** The farm, when the handler has read the body before the guard. */
  farmId?: string | undefined;
};

/**
 * 401 without a session; 403 `FORBIDDEN_SCOPE` (the backend's only 403 code, cmp-core #7) when the caller's rights on the
 * farm of the request do not allow it; null = go ahead. The rights are the role on that farm and its row of the farm's
 * matrix (group RE5, `allowsOn` / `toggleOn`, the same rule as the app). With no farm («Bütün bağlar», an organisation
 * record) a read needs one held farm that allows it and covers only those, a write every held farm.
 */
export async function guard(
  request: Request,
  allowed: readonly Role[],
  options: GuardOptions = {},
) {
  const user = accountFromRequest(request);
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
  const farmId = options.farmId ?? (await farmOfRequest(request));
  const module = options.module ?? moduleOf(request);
  const write = request.method !== 'GET';
  const listed = (role: string) => allowed.some((item) => item === role);
  const allows = (id: string) => {
    const access = accessOn(user, id);
    if (options.money && !toggleOn(access, 'finance.SEE_MONEY')) return false;
    if (options.toggle) return toggleOn(access, options.toggle);
    return module ? allowsOn(access, { module, write, roles: allowed }) : listed(access.role);
  };
  const held = user.farms.map((farm) => farm.id);
  const farms = farmId ? [farmId] : held;
  const passed = farms.filter(allows);
  const isAllowed =
    farms.length === 0
      ? listed(user.role)
      : write && !farmId
        ? passed.length === farms.length
        : passed.length > 0;
  if (!isAllowed) {
    // The journal's refusal row of a read (lg0-backend :24: `forbidden_read`, the route's subject, rule 4.3).
    if (!write && module)
      logAudit(user, {
        sourceModule: SUBJECT_CODE[module],
        operation: 'forbidden_read',
        diff: [],
        farmId,
        errorCode: 'FORBIDDEN_SCOPE',
        rule: '4.3',
      });
    return apiError(403, 'FORBIDDEN_SCOPE', 'Not allowed on this farm');
  }
  if (write && farmId && isArchivedFarm(farmId) && !takesArchived(request)) {
    return apiError(422, 'VALIDATION', 'The farm is archived: it takes settlement only', {
      rule: 'F09-1',
      details: { field: 'farmId' },
    });
  }
  const roles = [...new Set(farms.map((id) => roleOn(user, id)))];
  settled.set(request, {
    farmId,
    farmIds: farmId ? held : passed,
    role: roles.length === 1 && roles[0] ? roles[0] : user.role,
  });
  return null;
}

/**
 * A delete, archive, void or cancel of a module's record after its guard passed: the module's «Silə bilər» must be on
 * for the caller on the request's farm (the Sahib always; group RE5, owner Q580 a; BG1b G-31). An archived farm's
 * settlement cancels keep going (owner decision 6a): the toggle is read without the archive mark.
 */
export function deleteRefusal(request: Request, toggle: ToggleId) {
  const user = accountFromRequest(request);
  const seen = settled.get(request);
  if (!user || !seen) return null;
  const farms = seen.farmId ? [seen.farmId] : seen.farmIds;
  const off = farms.some((id) => {
    const { archived: _archived, ...entry } = accessOn(user, id);
    return !toggleOn(entry, toggle);
  });
  return off ? apiError(403, 'FORBIDDEN_SCOPE', 'The role may not delete here') : null;
}

/**
 * A read the Maliyyə screen makes on another module's route (seasons, finance categories, parties): the route's own
 * rule, or a Maliyyə read on that farm. A role the Sahib raised to «Baxır» in Maliyyə then opens the screen as the
 * roles that read Maliyyə by default do (group RE5, RE5-2 / RE5-3, owner Q579 a; BG1b G-28).
 */
export async function guardFinanceRead(request: Request, allowed: readonly Role[]) {
  const denied = await guard(request, allowed);
  return denied && guard(request, allowed, { module: 'finance' });
}

/**
 * Whether a toggle is on for the caller on every farm the request is about (the Sahib always; group RE5): the guard's
 * farm, else the asked one, else the farms the guard let it touch (or the given ones).
 */
export function toggleOnRequest(request: Request, toggle: ToggleId, farmIds?: readonly string[]) {
  const user = accountFromRequest(request);
  if (!user) return false;
  const seen = settled.get(request);
  const farm = seen?.farmId ?? askedFarmId(request);
  const covered = farmIds ?? (farm ? [farm] : (seen?.farmIds ?? user.farms.map((item) => item.id)));
  return covered.length > 0 && covered.every((id) => toggleOn(accessOn(user, id), toggle));
}

/** Whether the caller reads the module on the request's farm. */
export function seesModule(request: Request, module: ModuleId) {
  const user = accountFromRequest(request);
  const farm = settled.get(request)?.farmId ?? askedFarmId(request);
  return user !== null && farm != null && canSee([accessOn(user, farm)], module);
}

/**
 * Money is sent only where the caller's role has «Pul məbləğlərini görür» on the request's farm, on every covered farm
 * under «Bütün bağlar» (R-63, PF F-12, owner Q488 a); the backend omits the keys (CV:206), the mocks send null.
 */
export const seesMoney = (request: Request) => toggleOnRequest(request, 'finance.SEE_MONEY');
