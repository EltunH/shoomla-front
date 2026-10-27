import { http } from 'msw';
import { z } from 'zod';
import { env } from '@/shared/config/env';
import { MOCK_PASSWORD, USERS } from '../fixtures';
import { apiError, noContent, ok } from '../respond';
import { issueSession, refreshCookie, userFromRequest } from '../session';

const base = `${env.apiBaseUrl}/v1/auth`;

const credentialsSchema = z.object({ email: z.string(), password: z.string() });

export const authHandlers = [
  http.post(`${base}/login`, async ({ request }) => {
    const body = credentialsSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'email and password are required');
    const email = body.data.email.trim().toLowerCase();
    const user = USERS.find((candidate) => candidate.email === email);
    // Same generic 401 for an unknown e-mail and a wrong password (3.1.4 q1).
    if (!user || body.data.password !== MOCK_PASSWORD) {
      return apiError(401, 'UNAUTHORIZED', 'Invalid credentials');
    }
    return ok(issueSession(user.id));
  }),

  http.post(`${base}/refresh`, () => {
    const cookie = refreshCookie.read();
    if (!cookie) return apiError(401, 'UNAUTHORIZED', 'No refresh cookie');
    return ok(issueSession(cookie.userId)); // rotation: the cookie is replaced on every refresh
  }),

  http.post(`${base}/logout`, () => {
    refreshCookie.clear();
    return noContent();
  }),

  http.post(`${base}/forgot-password`, () => noContent()),

  http.get(`${base}/me`, ({ request }) => {
    const user = userFromRequest(request);
    return user ? ok(user) : apiError(401, 'UNAUTHORIZED', 'Not signed in');
  }),
];
