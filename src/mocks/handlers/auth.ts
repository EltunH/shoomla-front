import { http } from 'msw';
import { z } from 'zod';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { MOCK_PASSWORD, USERS } from '../fixtures';
import { apiError, noContent, ok } from '../respond';
import { issueTokens, userFromRequest } from '../session';

const base = `${env.apiBaseUrl}/v1/auth`;

const credentialsSchema = z.object({ email: z.string(), password: z.string() });
const refreshSchema = z.object({ refreshToken: z.string() });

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
    return ok(issueTokens(user.id));
  }),

  http.post(`${base}/refresh`, async ({ request }) => {
    const body = refreshSchema.safeParse(await request.json());
    const userId = body.success ? db.tokens.get(body.data.refreshToken) : undefined;
    if (!body.success || !userId) return apiError(401, 'UNAUTHORIZED', 'Invalid refresh token');
    db.tokens.delete(body.data.refreshToken); // rotation: a refresh token works once
    return ok(issueTokens(userId));
  }),

  http.post(`${base}/logout`, async ({ request }) => {
    const body = refreshSchema.safeParse(await request.json());
    if (body.success) db.tokens.delete(body.data.refreshToken);
    return noContent();
  }),

  http.post(`${base}/forgot-password`, () => noContent()),

  http.get(`${base}/me`, ({ request }) => {
    const user = userFromRequest(request);
    return user ? ok(user) : apiError(401, 'UNAUTHORIZED', 'Not signed in');
  }),
];
