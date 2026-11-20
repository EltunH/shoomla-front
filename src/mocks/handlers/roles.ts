import { http } from 'msw';
import { z } from 'zod';
import { env } from '@/shared/config/env';
import { MODULES } from '@/shared/config/routes';
import { db } from '../db';
import { similarKey } from '../names';
import { apiError, ok } from '../respond';
import {
  addCustomRole,
  allowedOn,
  copyMatrix,
  customRoles,
  nextToken,
  removeCustomRole,
  roleAudit,
  roleMatrixOf,
  roleToggleAudit,
  rolesHeld,
  type MockCustomRole,
  type MockRoleLevel,
} from '../roles';
import { askedFarmId, guard, holdsFarm, userFromRequest } from '../session';
import { metaOf, orgUsers } from '../users';

// Mock of the per-farm role matrix (group RE1 / RE2, owner Q458 b, Müzakirə 2026-11-19 1a .. 1c; AN-308, AN-309,
// pending BR-10). The real backend today has `GET /v1/roles` only: no `farmId`, no toggles, the six roles as subject ×
// action sets, not editable (role.controller.ts:19-31; AN-267, AN-268). The Sahib's only, like every users endpoint
// (`@Requires(USERS, READ)`). The refusal is the backend's 403 FORBIDDEN_SCOPE (cmp-core #7, settled in RE5).
const LEVELS: readonly MockRoleLevel[] = ['NONE', 'VIEW', 'FULL'];

const noFarm = () =>
  apiError(422, 'VALIDATION', 'Validation failed', {
    details: [{ field: 'farmId', constraints: ['farmId should not be empty'] }],
  });

/** The shared gate of a cell write: the Sahib, a farm of the caller's, a role of the farm other than OWNER, a module. */
async function cellWrite(request: Request, params: Record<string, unknown>) {
  const denied = await guard(request, ['OWNER']);
  if (denied) return { refused: denied };
  const body = (await request.json()) as Record<string, unknown>;
  const farmId = typeof body.farmId === 'string' ? body.farmId : '';
  if (!farmId) return { refused: noFarm() };
  if (!holdsFarm(request, farmId))
    return { refused: apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope') };
  const module = MODULES.find((id) => id === params.module);
  const row = roleMatrixOf(farmId).find((candidate) => candidate.role === params.role);
  if (!row || !module) return { refused: apiError(404, 'NOT_FOUND', 'Role or module not found') };
  if (row.role === 'OWNER')
    return { refused: apiError(403, 'FORBIDDEN_SCOPE', 'The Sahib role is not edited') };
  return { body, farmId, module, row };
}

const customV1 = `${env.apiBaseUrl}/v1/custom-roles`;
const NAME_MIN = 2;
const NAME_MAX = 120;
/**
 * The system roles' names a created role may not repeat after folding (P:16591, `_nrmNm` P:7747): the az and en labels
 * and the prototype's «Operator (briqadir)» (P:7858).
 */
const SYSTEM_NAMES = [
  'Sahib',
  'Owner',
  'Mühasib',
  'Accountant',
  'Menecer',
  'Manager',
  'Aqronom',
  'Agronomist',
  'Operator',
  'Operator (briqadir)',
  'Baxış',
  'Viewer',
];
const createRoleSchema = z.object({ clientUuid: z.string(), name: z.string() });

/** The Sahib's organisation, or the 401 / 403 answer. */
async function orgOf(request: Request) {
  const denied = await guard(request, ['OWNER']);
  const caller = userFromRequest(request);
  if (denied || !caller)
    return { refused: denied ?? apiError(401, 'UNAUTHORIZED', 'Not signed in') };
  return { callerId: caller.id, orgId: metaOf(caller.id).orgId };
}

/** A created role with the number of the organisation's accounts that hold it (the backend counts, Müzakirə 1d). */
const viewRole = (role: MockCustomRole, callerId: string) => ({
  id: role.id,
  name: role.name,
  userCount: orgUsers(callerId).filter((user) => rolesHeld(user).includes(role.id)).length,
});

const copySchema = z.object({ sourceFarmId: z.string(), farmId: z.string() });

const stale = () =>
  apiError(409, 'STALE_UPDATE', 'The role was changed meanwhile', { rule: '3.0.4' });

export const rolesHandlers = [
  // A matrix is one farm's (Müzakirə 1b): «Bütün bağlar» has none (owner Q481 a).
  http.get(`${env.apiBaseUrl}/v1/roles`, async ({ request }) => {
    const denied = await guard(request, ['OWNER']);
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

  // «Başqa bağdan köçür» (group RE4, Müzakirə 1e; AN-311, pending BR-12): `{sourceFarmId, farmId}`, both the Sahib's
  // farms and not the same one → the target farm's matrix with the source's levels and toggles, the Sahib row kept.
  http.post(`${env.apiBaseUrl}/v1/roles/copy`, async ({ request }) => {
    const denied = await guard(request, ['OWNER']);
    if (denied) return denied;
    const body = copySchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { sourceFarmId, farmId } = body.data;
    if (!holdsFarm(request, sourceFarmId) || !holdsFarm(request, farmId))
      return apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope');
    if (sourceFarmId === farmId)
      return apiError(422, 'VALIDATION', 'Validation failed', {
        details: [{ field: 'sourceFarmId', constraints: ['sourceFarmId must differ from farmId'] }],
      });
    return ok(copyMatrix(sourceFarmId, farmId));
  }),

  // The organisation's created roles, in creation order, with their user count (group RE3, owner Q482 a; AN-310).
  http.get(customV1, async ({ request }) => {
    const org = await orgOf(request);
    if ('refused' in org) return org.refused;
    return ok(
      customRoles
        .filter((role) => role.orgId === org.orgId)
        .map((role) => viewRole(role, org.callerId)),
    );
  }),

  // «Yeni rol» (P:16344, P:16430, P:16591-16592): the trimmed name of 2 .. 120 characters, unique after folding against
  // the system names and the organisation's roles (409 DUPLICATE); a retry with the same `clientUuid` answers the role.
  http.post(customV1, async ({ request }) => {
    const org = await orgOf(request);
    if ('refused' in org) return org.refused;
    const body = createRoleSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const retry = customRoles.find(
      (role) => role.id === db.createdByClient.get(body.data.clientUuid),
    );
    if (retry) return ok(viewRole(retry, org.callerId), 201);
    const name = body.data.name.trim();
    if (name.length < NAME_MIN || name.length > NAME_MAX)
      return apiError(422, 'VALIDATION', 'Validation failed', {
        details: [{ field: 'name', constraints: ['name must be 2 to 120 characters'] }],
      });
    const taken = [
      ...SYSTEM_NAMES,
      ...customRoles.filter((role) => role.orgId === org.orgId).map((role) => role.name),
    ].find((existing) => similarKey(existing) === similarKey(name));
    if (taken)
      return apiError(409, 'DUPLICATE', 'Role name exists', {
        details: { field: 'name', existing: { name: taken } },
      });
    const role = addCustomRole(org.orgId, name);
    db.createdByClient.set(body.data.clientUuid, role.id);
    return ok(viewRole(role, org.callerId), 201);
  }),

  // «Rolu sil» (P:10119-10120): only a created role (owner Q485 c) without users (Müzakirə 1d: refused with the count);
  // 200 with the row.
  http.delete(`${customV1}/:id`, async ({ request, params }) => {
    const org = await orgOf(request);
    if ('refused' in org) return org.refused;
    const role = customRoles.find((item) => item.id === params.id && item.orgId === org.orgId);
    if (!role) return apiError(404, 'NOT_FOUND', 'Role not found');
    const view = viewRole(role, org.callerId);
    if (view.userCount > 0)
      return apiError(422, 'VALIDATION', 'The role has users', {
        rule: 'role-in-use',
        details: { field: 'role', userCount: view.userCount },
      });
    removeCustomRole(role);
    return ok(view);
  }),
];
