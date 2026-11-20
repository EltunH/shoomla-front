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
  /** openapi `MeResponseDTO.orgId`: parsed, no reader yet (BW8d4). */
  orgId: z.string(),
  name: z.string(),
  email: z.string(),
  /**
   * A system role code (`roleSchema`) or the id of a role the Sahib created (group RE4, owner Q482 a; AN-310, AN-313):
   * the app decides by the system codes until RE5 reads the caller's levels, so a created role gets nothing (least
   * privilege, `hasRole` / `moduleAccess`).
   */
  role: z.string(),
  /** A created role's name for the labels (AN-313, pending BR-11); absent for a system role. */
  roleName: z.string().optional(),
  /** openapi `MeResponseDTO.allFarms`: every farm of the organisation; `farmIds` is then empty (BW8d4). */
  allFarms: z.boolean(),
  // Farm scope; empty when `allFarms` (BE me-response.dto.ts:52-56), so the readers' «empty = every farm» holds.
  farmIds: z.array(z.string()),
  farms: z.array(farmSummarySchema),
  /**
   * The Sahib let this user move the period lock forward only (openapi `MeResponseDTO.periodLockDelegate`, Z-20 b):
   * the lock modal offers the save through `PUT /v1/farm-settings/lock-date/forward`.
   */
  periodLockDelegate: z.boolean(),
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
