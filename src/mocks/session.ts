import type { CurrentUser, Role } from '@/features/auth';
import { apiError } from './respond';
import { db } from './db';
import { FARMS, USERS } from './fixtures';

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

/** The user behind the request's bearer token, or null (-> 401). */
export function userFromRequest(request: Request): CurrentUser | null {
  const header = request.headers.get('Authorization') ?? '';
  const token = header.replace(/^Bearer /, '');
  const userId = db.tokens.get(token);
  return USERS.find((user) => user.id === userId) ?? null;
}

/** 401 without a session, 403 when the role is not allowed; null = go ahead. */
export function guard(request: Request, allowed: readonly Role[]) {
  const user = userFromRequest(request);
  if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
  if (!allowed.includes(user.role)) return apiError(403, 'FORBIDDEN', 'Role not allowed');
  return null;
}

/** Money is sent only to roles with finance read (PF F-12); the backend omits the keys (CV:206), the mocks send null. */
export const seesMoney = (request: Request) => {
  const role = userFromRequest(request)?.role;
  return role !== 'OPERATOR' && role !== 'AGRONOMIST';
};

/**
 * The farms a read covers: the `farmId` asked for, or without one («Bütün bağlar») every farm of the user's scope (an
 * empty scope = the whole organisation). NOT IN BACKEND YET for most reads (AN-92, AN-94): `farmId` is required there.
 */
export function scopedFarms(request: Request) {
  const farmId = new URL(request.url).searchParams.get('farmId');
  if (farmId) return FARMS.filter((farm) => farm.id === farmId);
  const scope = userFromRequest(request)?.farmIds ?? [];
  return FARMS.filter((farm) => scope.length === 0 || scope.includes(farm.id));
}
