import { http } from 'msw';
import { moduleAccess, roleSchema } from '@/features/auth';
import { env } from '@/shared/config/env';
import { MODULES } from '@/shared/config/routes';
import { ok } from '../respond';
import { guard } from '../session';

// Mock of `GET /v1/roles` (S3 RS3b, AN-12, AN-267; names inferred): the read-only reference of the six static roles and
// their level per nav module (3.02-users.md:70, :121; the matrix is versioned backend code, :51), the Sahib's only like
// every users endpoint (:57, :70). The mock answers the same levels the app's nav and write gates use today
// (`moduleAccess`), so the matrix and the nav cannot disagree until the backend sends both (AN-12). No role writes:
// editing comes after MVP-1 (owner Dəq 5 a, OWNER-QERARLAR.md:803; AN-268).
const LEVEL = { none: 'NONE', view: 'VIEW', full: 'FULL' } as const;

export const rolesHandlers = [
  http.get(`${env.apiBaseUrl}/v1/roles`, ({ request }) => {
    const denied = guard(request, ['OWNER']);
    if (denied) return denied;
    return ok(
      roleSchema.options.map((role) => ({
        role,
        modules: Object.fromEntries(
          MODULES.map((module) => [module, LEVEL[moduleAccess(role, module)]]),
        ),
      })),
    );
  }),
];
