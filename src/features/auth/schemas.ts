import { z } from 'zod';
import { VALIDATION_KEYS } from '@/shared/i18n';

// Contract for /v1/auth/*. Endpoints and role enum are from the backend spec (3.01-auth.md, PLAN-registry RBAC);
// property names marked (inferred) are not spelled out there and must be checked against openapi.json.
// This file is replaced by OpenAPI codegen types once the spec is available (docs/API_NEEDS.md AN-0).

export const roleSchema = z.enum([
  'OWNER',
  'ACCOUNTANT',
  'MANAGER',
  'AGRONOMIST',
  'OPERATOR',
  'VIEWER',
]);

export const farmStatusSchema = z.enum(['ACTIVE', 'ARCHIVED']);

export const farmSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  status: farmStatusSchema,
});

export const currentUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  // (inferred) Farm scope; empty = every farm of the organisation (3.01: "boş = bütün bağlar").
  farmIds: z.array(z.string()),
  farms: z.array(farmSummarySchema),
  /**
   * The Sahib named this user a period-lock delegate (R-54, Backend Handoff.md:304): moves the lock forward only.
   * NOT IN BACKEND YET (docs/API_NEEDS.md AN-107), name (inferred); absent = not a delegate.
   */
  lockManager: z.boolean().optional(),
});

// Login and refresh return only the access token; the refresh token travels in an httpOnly cookie the frontend
// never sees (owner decision 2026-10-27, docs/API_NEEDS.md AN-1). (inferred) name from backend session tests.
export const accessTokenSchema = z.object({
  accessToken: z.string(),
});

/** Login form: shape only. Credential checks are the backend's (generic 401). */
export const loginFormSchema = z.object({
  email: z.email({ error: VALIDATION_KEYS.email }),
  password: z.string().min(1, { error: VALIDATION_KEYS.required }),
  rememberMe: z.boolean(),
});

export const forgotPasswordFormSchema = z.object({
  email: z.email({ error: VALIDATION_KEYS.email }),
});

/** The backend policy's minimum (vault 3.01-auth.md:57, `.env.example` 8); the backend stays the authority (Q474 a). */
export const PASSWORD_MIN = 8;

/** Password-set form: the confirm field is a typo guard only and never sent (Q477 a). */
export const setPasswordFormSchema = z
  .object({
    password: z
      .string()
      .min(1, { error: VALIDATION_KEYS.required })
      .min(PASSWORD_MIN, { error: VALIDATION_KEYS.passwordTooShort }),
    confirm: z.string().min(1, { error: VALIDATION_KEYS.required }),
  })
  .refine((form) => form.password === form.confirm, {
    path: ['confirm'],
    error: VALIDATION_KEYS.passwordMismatch,
  });

/**
 * The router state the login and forgot screens hand each other: the redirect origin (`from`, RequireAuth) and the
 * e-mail typed on the login form (`resetEmail || email`, P:16739; audit AR-25).
 */
const authStateSchema = z.object({ from: z.string().optional(), email: z.string().optional() });
export const authStateOf = (state: unknown) => authStateSchema.safeParse(state).data ?? {};
