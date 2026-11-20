import { http } from 'msw';
import { roleSchema } from '@/features/auth';
import { env } from '@/shared/config/env';
import { MODULES } from '@/shared/config/routes';
import { apiError, ok } from '../respond';
import {
  allowedOn,
  nextToken,
  roleAudit,
  roleMatrixOf,
  roleToggleAudit,
  type MockRoleLevel,
} from '../roles';
import { askedFarmId, guard, holdsFarm } from '../session';

// Mock of the per-farm role matrix (group RE1 / RE2, owner Q458 b, Müzakirə 2026-11-19 1a .. 1c; AN-308, AN-309,
// pending BR-10). The real backend today has `GET /v1/roles` only: no `farmId`, no toggles, the six roles as subject ×
// action sets, not editable (role.controller.ts:19-31; AN-267, AN-268). The Sahib's only, like every users endpoint
// (`@Requires(USERS, READ)`). Note: the mock `guard()` answers 403 FORBIDDEN where the backend answers FORBIDDEN_SCOPE
// (cmp-core #7).
const LEVELS: readonly MockRoleLevel[] = ['NONE', 'VIEW', 'FULL'];

const noFarm = () =>
  apiError(422, 'VALIDATION', 'Validation failed', {
    details: [{ field: 'farmId', constraints: ['farmId should not be empty'] }],
  });

/** The shared gate of a cell write: the Sahib, a farm of the caller's, a known role other than OWNER, a module. */
async function cellWrite(request: Request, params: Record<string, unknown>) {
  const denied = guard(request, ['OWNER']);
  if (denied) return { refused: denied };
  const body = (await request.json()) as Record<string, unknown>;
  const farmId = typeof body.farmId === 'string' ? body.farmId : '';
  if (!farmId) return { refused: noFarm() };
  if (!holdsFarm(request, farmId))
    return { refused: apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope') };
  const role = roleSchema.safeParse(params.role);
  const module = MODULES.find((id) => id === params.module);
  if (!role.success || !module)
    return { refused: apiError(404, 'NOT_FOUND', 'Role or module not found') };
  if (role.data === 'OWNER')
    return { refused: apiError(403, 'FORBIDDEN', 'The Sahib role is not edited') };
  const row = roleMatrixOf(farmId).find((candidate) => candidate.role === role.data);
  if (!row) return { refused: apiError(404, 'NOT_FOUND', 'Role not found') };
  return { body, farmId, module, row };
}

const stale = () =>
  apiError(409, 'STALE_UPDATE', 'The role was changed meanwhile', { rule: '3.0.4' });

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

  // One level: `{farmId, level, updatedAt}` → the role's row on that farm. The same level changes nothing (P:10114, no
  // audit); the Sahib role is locked (P:10096, Müzakirə 1c); an old token is refused 409 (3.0.4). Below Tam the
  // module's write toggles go off, each audited (owner Q484 a).
  http.put(`${env.apiBaseUrl}/v1/roles/:role/modules/:module`, async ({ request, params }) => {
    const cell = await cellWrite(request, params);
    if ('refused' in cell) return cell.refused;
    const { body, farmId, module, row } = cell;
    const level = LEVELS.find((value) => value === body.level);
    if (!level)
      return apiError(422, 'VALIDATION', 'Validation failed', {
        details: [{ field: 'level', constraints: ['level must be one of NONE, VIEW, FULL'] }],
      });
    if (body.updatedAt !== row.updatedAt) return stale();
    const from = row.modules[module];
    if (from !== level) {
      row.modules = { ...row.modules, [module]: level };
      row.toggles = row.toggles.map((toggle) => {
        if (!toggle.on || allowedOn(toggle, row.modules)) return toggle;
        roleToggleAudit.push({
          farmId,
          role: row.role,
          module: toggle.module,
          key: toggle.key,
          on: false,
        });
        return { ...toggle, on: false };
      });
      row.updatedAt = nextToken(row.updatedAt);
      roleAudit.push({ farmId, role: row.role, module, from, to: level });
    }
    return ok(row);
  }),

  // One toggle: `{farmId, on, updatedAt}` → the role's row (RE2, Müzakirə 1a). A key the module does not carry is 404;
  // a write toggle cannot go on below Tam (422, owner Q484 a).
  http.put(
    `${env.apiBaseUrl}/v1/roles/:role/modules/:module/toggles/:key`,
    async ({ request, params }) => {
      const cell = await cellWrite(request, params);
      if ('refused' in cell) return cell.refused;
      const { body, farmId, module, row } = cell;
      const index = row.toggles.findIndex(
        (toggle) => toggle.module === module && toggle.key === params.key,
      );
      const toggle = row.toggles[index];
      if (!toggle) return apiError(404, 'NOT_FOUND', 'Toggle not found');
      if (typeof body.on !== 'boolean')
        return apiError(422, 'VALIDATION', 'Validation failed', {
          details: [{ field: 'on', constraints: ['on must be a boolean value'] }],
        });
      if (body.on && !allowedOn(toggle, row.modules))
        return apiError(422, 'VALIDATION', 'The module is below FULL', {
          details: [{ field: 'on', constraints: ['the module must be FULL'] }],
        });
      if (body.updatedAt !== row.updatedAt) return stale();
      if (toggle.on !== body.on) {
        row.toggles = row.toggles.map((item, at) =>
          at === index ? { ...item, on: body.on as boolean } : item,
        );
        row.updatedAt = nextToken(row.updatedAt);
        roleToggleAudit.push({ farmId, role: row.role, module, key: toggle.key, on: body.on });
      }
      return ok(row);
    },
  ),
];
