import { z } from 'zod';
import { apiCommand, apiRequest, queryRoots, type ApiBody } from '@/shared/api';
import { currentUserOf } from '../permissions';
import { accessTokenSchema, meResponseSchema } from '../schemas';
import type { ForgotPasswordForm, LoginForm } from '../types';

const platformSessionStateSchema = z.object({
  sessionId: z.string(),
  mode: z.enum(['A', 'B']),
  expiresAt: z.string(),
  maxExpiresAt: z.string().optional(),
  endedAt: z.string().nullable().optional(),
});

export const authKeys = {
  all: queryRoots.auth,
  me: () => [...authKeys.all, 'me'] as const,
};

// login / refresh / logout carry the httpOnly refresh cookie, hence withCredentials (docs/API_NEEDS.md AN-1).
export const authApi = {
  login: (form: LoginForm) =>
    apiRequest('/auth/login', accessTokenSchema, {
      method: 'POST',
      body: form,
      skipAuth: true,
      withCredentials: true,
    }),
  refresh: () =>
    apiRequest('/auth/refresh', accessTokenSchema, {
      method: 'POST',
      skipAuth: true,
      withCredentials: true,
    }),
  // Authorized by the cookie alone: an expired access token must not turn logout into a refresh first.
  logout: () =>
    apiCommand('/auth/logout', { method: 'POST', skipAuth: true, withCredentials: true }),
  forgotPassword: (form: ForgotPasswordForm) =>
    apiCommand('/auth/forgot-password', { method: 'POST', body: form, skipAuth: true }),
  // Invite and reset link alike (BR-03). `skipAuth`: a refused link (401) must not start a refresh or a sign-out of an
  // open session. The 200 body `{passwordSet: true}` carries nothing the page needs.
  setPassword: (body: ApiBody<'/v1/auth/reset-password', 'post'>) =>
    apiCommand('/auth/reset-password', { method: 'POST', body, skipAuth: true }),
  // Either shape of `/me` (FX1): today's backend row or the per-farm one, normalised into `CurrentUser`.
  me: async (signal?: AbortSignal) =>
    currentUserOf(await apiRequest('/auth/me', meResponseSchema, signal ? { signal } : {})),
  extendPlatformSession: () =>
    apiRequest('/auth/platform-session/extend', platformSessionStateSchema, { method: 'POST' }),
  endPlatformSession: () =>
    apiRequest('/auth/platform-session/end', platformSessionStateSchema, { method: 'POST' }),
};
