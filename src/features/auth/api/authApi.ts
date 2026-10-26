import { apiCommand, apiRequest } from '@/shared/api';
import { currentUserSchema, tokenPairSchema } from '../schemas';
import type { ForgotPasswordForm, LoginForm, TokenPair } from '../types';

export const authKeys = {
  all: ['auth'] as const,
  me: () => [...authKeys.all, 'me'] as const,
};

export const authApi = {
  login: (form: LoginForm) =>
    apiRequest('/auth/login', tokenPairSchema, { method: 'POST', body: form, skipAuth: true }),
  refresh: (refreshToken: string) =>
    apiRequest('/auth/refresh', tokenPairSchema, {
      method: 'POST',
      body: { refreshToken },
      skipAuth: true,
    }),
  logout: (tokens: Pick<TokenPair, 'refreshToken'>) =>
    apiCommand('/auth/logout', { method: 'POST', body: tokens }),
  forgotPassword: (form: ForgotPasswordForm) =>
    apiCommand('/auth/forgot-password', { method: 'POST', body: form, skipAuth: true }),
  me: (signal?: AbortSignal) => apiRequest('/auth/me', currentUserSchema, signal ? { signal } : {}),
};
