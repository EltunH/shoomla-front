import { roleSchema, type Role } from '@/features/auth';
import { ALL_FARMS_ID } from '@/shared/api';
import { apiError } from './respond';
import { db } from './db';
import { USERS, type MockUser } from './fixtures';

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
  return { accessToken };
}

/** An account of one of the six system roles. */
export const hasSystemRole = (user: MockUser): user is MockUser & { role: Role } =>
  (roleSchema.options as readonly string[]).includes(user.role);

/**
 * The account behind the request's bearer token, whatever its role, or null. An account of a role the Sahib created
 * signs in once its role sees a module (group RE4, RE4-14; P:16727-16732) and reads `/me`.
 */
export function accountFromRequest(request: Request): MockUser | null {
  const header = request.headers.get('Authorization') ?? '';
  const token = header.replace(/^Bearer /, '');
  const userId = db.tokens.get(token);
  return USERS.find((candidate) => candidate.id === userId) ?? null;
}

/**
 * The account behind the token when it holds a system role, else null. The data endpoints still decide by the system
 * role; a created role's levels reach them in RE5 (RE5-18), until then `guard` answers it 403.
 */
export function userFromRequest(request: Request): (MockUser & { role: Role }) | null {
  const user = accountFromRequest(request);
  return user && hasSystemRole(user) ? user : null;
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

/** 401 without a session, 403 when the role is not allowed; null = go ahead. */
export function guard(request: Request, allowed: readonly Role[]) {
  if (!accountFromRequest(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
  const user = userFromRequest(request);
  if (!user || !allowed.includes(user.role)) return apiError(403, 'FORBIDDEN', 'Role not allowed');
  return null;
}

/** Money is sent only to roles with finance read (PF F-12); the backend omits the keys (CV:206), the mocks send null. */
export const seesMoney = (request: Request) => {
  const role = userFromRequest(request)?.role;
  return role !== 'OPERATOR' && role !== 'AGRONOMIST';
};
