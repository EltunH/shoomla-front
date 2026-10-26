import type { CurrentUser } from '@/features/auth';
import { db } from './db';
import { USERS } from './fixtures';

export function issueTokens(userId: string) {
  const accessToken = `mock-access-${crypto.randomUUID()}`;
  const refreshToken = `mock-refresh-${crypto.randomUUID()}`;
  db.tokens.set(accessToken, userId);
  db.tokens.set(refreshToken, userId);
  return { accessToken, refreshToken };
}

/** The user behind the request's bearer token, or null (-> 401). */
export function userFromRequest(request: Request): CurrentUser | null {
  const header = request.headers.get('Authorization') ?? '';
  const token = header.replace(/^Bearer /, '');
  const userId = db.tokens.get(token);
  return USERS.find((user) => user.id === userId) ?? null;
}
