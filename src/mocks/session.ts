import type { CurrentUser } from '@/features/auth';
import { db } from './db';
import { USERS } from './fixtures';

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
