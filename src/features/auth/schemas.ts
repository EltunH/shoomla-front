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
});

// (inferred) Token pair names; the backend session tests use `accessToken`.
export const tokenPairSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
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
