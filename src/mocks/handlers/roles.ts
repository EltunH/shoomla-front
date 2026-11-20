import { http } from 'msw';
import { roleSchema } from '@/features/auth';
import { env } from '@/shared/config/env';
import { MODULES } from '@/shared/config/routes';
import { apiError, ok } from '../respond';
import { nextToken, roleAudit, roleMatrixOf, type MockRoleLevel } from '../roles';
import { askedFarmId, guard, holdsFarm } from '../session';

// Mock of the per-farm role matrix (group RE1, owner Q458 b, Müzakirə 2026-11-19 1a .. 1c; AN-308, pending BR-10). The
// real backend today has `GET /v1/roles` only: no `farmId`, the six roles as subject × action sets, not editable
// (role.controller.ts:19-31; AN-267, AN-268). The Sahib's only, like every users endpoint (`@Requires(USERS, READ)`).
// Note: the mock `guard()` answers 403 FORBIDDEN where the backend answers FORBIDDEN_SCOPE (cmp-core #7).
const LEVELS: readonly MockRoleLevel[] = ['NONE', 'VIEW', 'FULL'];

const noFarm = () =>
  apiError(422, 'VALIDATION', 'Validation failed', {
    details: [{ field: 'farmId', constraints: ['farmId should not be empty'] }],
  });

export const rolesHandlers = [
  // A matrix is one farm's (Müzakirə 1b): «Bütün bağlar» has none (owner Q481 a).
  http.get(`${env.apiBaseUrl}/v1/roles`, ({ request }) => {
    const denied = guard(request, ['OWNER']);
    if (denied) return denied;
    const farmId = askedFarmId(request);
    if (!farmId) return noFarm();
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope');
    return ok(roleMatrixOf(farmId));
  }),

  // One cell: `{farmId, level, updatedAt}` → the role's row on that farm. The same level changes nothing (P:10114, no
  // audit); the Sahib role is locked (P:10096, Müzakirə 1c); an old token is refused 409 (3.0.4).
  http.put(`${env.apiBaseUrl}/v1/roles/:role/modules/:module`, async ({ request, params }) => {
    const denied = guard(request, ['OWNER']);
    if (denied) return denied;
    const body = (await request.json()) as Record<string, unknown>;
    const farmId = typeof body.farmId === 'string' ? body.farmId : '';
    if (!farmId) return noFarm();
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope');
    const role = roleSchema.safeParse(params.role);
    const module = MODULES.find((id) => id === params.module);
    if (!role.success || !module) return apiError(404, 'NOT_FOUND', 'Role or module not found');
    if (role.data === 'OWNER') return apiError(403, 'FORBIDDEN', 'The Sahib role is not edited');
    const level = LEVELS.find((value) => value === body.level);
    if (!level)
      return apiError(422, 'VALIDATION', 'Validation failed', {
        details: [{ field: 'level', constraints: ['level must be one of NONE, VIEW, FULL'] }],
      });
    const row = roleMatrixOf(farmId).find((candidate) => candidate.role === role.data);
    if (!row) return apiError(404, 'NOT_FOUND', 'Role not found');
    if (body.updatedAt !== row.updatedAt)
      return apiError(409, 'STALE_UPDATE', 'The role was changed meanwhile', { rule: '3.0.4' });
    const from = row.modules[module];
    if (from !== level) {
      row.modules = { ...row.modules, [module]: level };
      row.updatedAt = nextToken(row.updatedAt);
      roleAudit.push({ farmId, role: role.data, module, from, to: level });
    }
    return ok(row);
  }),
];
