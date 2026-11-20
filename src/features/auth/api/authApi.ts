import { apiCommand, apiRequest, queryRoots, type ApiBody } from '@/shared/api';
import { accessTokenSchema, currentUserSchema } from '../schemas';
import type { ForgotPasswordForm, LoginForm } from '../types';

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
  me: (signal?: AbortSignal) => apiRequest('/auth/me', currentUserSchema, signal ? { signal } : {}),
};
