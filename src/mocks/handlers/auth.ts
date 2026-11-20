import { http, HttpResponse } from 'msw';
import { z } from 'zod';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { MOCK_PASSWORD, USERS } from '../fixtures';
import { apiError, noContent, ok } from '../respond';
import { hasSystemRole, issueSession, refreshCookie, userFromRequest } from '../session';
import { ACCOUNTS, PASSWORD_LINKS } from '../users';

const base = `${env.apiBaseUrl}/v1/auth`;

const credentialsSchema = z.object({ email: z.string(), password: z.string() });
const resetSchema = z.object({ token: z.string(), password: z.string() });

// The backend default policy (`.env.example:68-70`: min 8, no letter / digit rule) plus the bcrypt 72-byte cap.
const policyFailures = (password: string) => [
  ...(password.length < 8 ? ['at least 8 characters'] : []),
  ...(new TextEncoder().encode(password).length > 72 ? ['at most 72 bytes'] : []),
];

export const authHandlers = [
  http.post(`${base}/login`, async ({ request }) => {
    const body = credentialsSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'email and password are required');
    const email = body.data.email.trim().toLowerCase();
    const user = USERS.find((candidate) => candidate.email === email);
    const meta = user ? ACCOUNTS[user.id] : undefined;
    const isLocked = meta?.lockedUntil != null && meta.lockedUntil > new Date().toISOString();
    // Same generic 401 for an unknown e-mail, a wrong password, a locked account (owner Q430 a) and an invite not yet
    // accepted (no password yet) (3.1.4 q1, 3.01 login order; S3 RS3a): nothing tells whether the e-mail exists.
    const password = meta?.password ?? MOCK_PASSWORD;
    if (!user || !meta || isLocked || meta.invitePending || body.data.password !== password) {
      return apiError(401, 'UNAUTHORIZED', 'Invalid credentials');
    }
    // After a correct password a deactivated account says so (owner OQ-7 a; NOT IN BACKEND YET, AN-279).
    if (!meta.active) {
      return apiError(403, 'FORBIDDEN', 'Account deactivated', { rule: '3.1-deactivated' });
    }
    // A role the Sahib created sees no module yet (P:16727-16732, «heç bir modul icazəsi verilməyib»): refused until
    // RE4 / RE5 read its levels (group RE3; the login shows the generic refusal meanwhile).
    if (!hasSystemRole(user)) {
      return apiError(403, 'FORBIDDEN', 'The role sees no module', { rule: 'role-no-module' });
    }
    return ok(issueSession(user.id));
  }),

  http.post(`${base}/refresh`, () => {
    const cookie = refreshCookie.read();
    if (!cookie) return apiError(401, 'UNAUTHORIZED', 'No refresh cookie');
    // A deactivated account's refresh is refused and the cookie revoked (3.01 q4, q6).
    if (!ACCOUNTS[cookie.userId]?.active) {
      refreshCookie.clear();
      return apiError(401, 'UNAUTHORIZED', 'Account deactivated');
    }
    return ok(issueSession(cookie.userId)); // rotation: the cookie is replaced on every refresh
  }),

  http.post(`${base}/logout`, () => {
    refreshCookie.clear();
    return noContent();
  }),

  http.post(`${base}/forgot-password`, () => noContent()),

  // Invite and reset link alike (BW6). The policy is checked before the token, so a refused password does not spend the
  // link (password.service.ts:45-68); any bad token is one 401 (password-reset.service.ts:150-155). Success accepts the
  // invite, cancels every link of the user and revokes every session (§3.1.4 №6). Body keys: the contract guard.
  http.post(`${base}/reset-password`, async ({ request }) => {
    const body = resetSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'token and password are required');
    const { token, password } = body.data;
    const requirements = policyFailures(password);
    if (requirements.length) {
      return apiError(422, 'VALIDATION', 'Password does not meet the policy', {
        details: { requirements },
      });
    }
    const link = PASSWORD_LINKS.get(token);
    const meta = link ? ACCOUNTS[link.userId] : undefined;
    if (!link || !meta || link.expiresAt <= new Date().toISOString()) {
      return apiError(401, 'UNAUTHORIZED', 'The link is invalid or has expired');
    }
    const { userId } = link;
    for (const [other, entry] of PASSWORD_LINKS) {
      if (entry.userId === userId) PASSWORD_LINKS.delete(other);
    }
    Object.assign(meta, { password, invitePending: false });
    for (const [access, owner] of db.tokens) if (owner === userId) db.tokens.delete(access);
    if (refreshCookie.read()?.userId === userId) refreshCookie.clear();
    return HttpResponse.json({
      data: { passwordSet: true },
      meta: { requestId: `mock-${crypto.randomUUID()}` },
    });
  }),

  // openapi `MeResponseDTO`: `periodLockDelegate` (Z-20) and the organisation from the account record, `allFarms` from
  // the empty scope (BW8d4).
  http.get(`${base}/me`, ({ request }) => {
    const user = userFromRequest(request);
    const meta = user ? ACCOUNTS[user.id] : undefined;
    return user && meta
      ? ok({
          ...user,
          orgId: meta.orgId,
          allFarms: user.farmIds.length === 0,
          periodLockDelegate: meta.periodLockDelegate,
        })
      : apiError(401, 'UNAUTHORIZED', 'Not signed in');
  }),
];
