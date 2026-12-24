import { z } from 'zod';
import { isApiError } from '@/shared/api';
import { MODULES, type ModuleId } from '@/shared/config/routes';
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

const wireLevel = z.enum(['NONE', 'VIEW', 'FULL']).transform((level) => {
  const levels = { NONE: 'none', VIEW: 'view', FULL: 'full' } as const;
  return levels[level];
});

/**
 * The caller's rights on one farm (group RE5, BR-13): its role there, a level per nav module (a module
 * the backend leaves out reads «Görmür») and the «əlavə icazə» toggles that are on, as `module.KEY`.
 */
const farmPermissionSchema = z
  .object({
    farmId: z.string(),
    role: z.string(),
    modules: z.partialRecord(z.enum(MODULES), wireLevel),
    toggles: z.array(z.object({ module: z.string(), key: z.string() })),
  })
  .transform((entry) => ({
    farmId: entry.farmId,
    role: entry.role,
    modules: Object.fromEntries(
      MODULES.map((module) => [module, entry.modules[module] ?? 'none']),
    ) as Record<ModuleId, 'none' | 'view' | 'full'>,
    toggles: entry.toggles.map((toggle) => `${toggle.module}.${toggle.key}`),
  }));

export const currentUserSchema = z.object({
  id: z.string(),
  /** openapi `MeResponseDTO.orgId`: parsed, no reader yet (BW8d4). */
  orgId: z.string(),
  name: z.string(),
  email: z.string(),
  /**
   * A system role code (`roleSchema`); for a role the Sahib created its base role, the created one is `customRole`
   * (me-response.dto.ts:123-136). The rights come per farm from `permissions` (RE5).
   */
  role: z.string(),
  /** A created role's name for the labels (`customRole`, `currentUserOf`); absent for a system role. */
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
  /**
   * The caller's levels and toggles per farm of `farms` (BR-13); the app's nav, landing and write buttons read them
   * (`accessOf`); left out: the role's defaults.
   */
  permissions: z.array(farmPermissionSchema).optional(),
  /** Present only when the tenant app is opened via a Super Admin support session (BR-162). */
  platformSession: z
    .object({
      sessionId: z.string(),
      mode: z.enum(['A', 'B']),
      startedAt: z.string(),
      expiresAt: z.string(),
      maxExpiresAt: z.string(),
      platformAdminName: z.string(),
    })
    .nullable()
    .optional(),
});

/**
 * `/me` as it arrives (openapi `MeResponseDTO`): `permissions` always, one entry per farm of `farms`, and the created
 * role the caller holds as `customRole`. `currentUserOf` turns it into `CurrentUser`.
 */
export const meResponseSchema = currentUserSchema.omit({ roleName: true }).extend({
  permissions: z.array(farmPermissionSchema),
  customRole: z.object({ id: z.string(), name: z.string() }).nullable(),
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

const suspendedSchema = z.object({ reason: z.string().nullable().optional() });

/** The reason of a 403 `3.1-suspended` (login and refresh alike; null: none kept); undefined for any other error. */
export function suspendedReason(error: unknown): string | null | undefined {
  if (!isApiError(error) || error.code !== 'FORBIDDEN_SCOPE' || error.rule !== '3.1-suspended') {
    return undefined;
  }
  return suspendedSchema.safeParse(error.details).data?.reason ?? null;
}

/**
 * The router state the login and forgot screens hand each other: the redirect origin (`from`, RequireAuth) and the
 * e-mail typed on the login form (`resetEmail || email`, P:16739; audit AR-25).
 */
const authStateSchema = z.object({ from: z.string().optional(), email: z.string().optional() });
export const authStateOf = (state: unknown) => authStateSchema.safeParse(state).data ?? {};
