import { http } from '../journal';
import { z } from 'zod';
import { roleSchema, type Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { MODULES } from '@/shared/config/routes';
import { answersBackendMe } from '../backendMe';
import { backendRow, SUBJECTS, writeCells, type BackendLevel } from '../backendRoles';
import { db } from '../db';
import { nameKey, similarKey } from '../names';
import { apiError, ok } from '../respond';
import {
  addCustomRole,
  allowedOn,
  copyMatrix,
  customRoles,
  isMoneySwitch,
  nextToken,
  orgOverrides,
  removeCustomRole,
  roleAudit,
  roleMatrixOf,
  roleToggleAudit,
  rolesHeld,
  rowSeesMoney,
  type MockCustomRole,
  type MockRoleLevel,
} from '../roles';
import { askedFarmId, guard, holdsFarm, userFromRequest } from '../session';
import { metaOf, orgUsers } from '../users';

// Mock of the per-farm role matrix (group RE1 / RE2, owner Q458 b, Müzakirə 2026-11-19 1a .. 1c; AN-308, AN-309,
// pending BR-10). Today's backend (main cdf4568) keeps one matrix per organisation with cells, not per farm; FX3a mocks
// it too (`backendRoles.ts`), answered under FX1's switch `shoomla.mock.meShape` (BR-10a .. BR-10d). The Sahib's only,
// like every users endpoint (`@Requires(USERS, READ)`). The refusal is the backend's 403 FORBIDDEN_SCOPE (cmp-core #7).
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
// `CreateCustomRoleRequestDTO.name` maxLength 60; `CUSTOM_ROLE_LIMIT` (users.constant.ts:46).
const NAME_MAX = 60;
const ROLE_LIMIT = 20;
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
const createRoleSchema = z.object({
  clientUuid: z.string(),
  name: z.string(),
  baseRole: roleSchema.exclude(['OWNER']).optional(),
});

/**
 * The Sahib's organisation, or the 401 / 403 answer. `everyFarm`: a change for the whole organisation needs a Sahib
 * covering every farm, else 403 (role.service.ts:298-306, FX3a).
 */
async function orgOf(request: Request, everyFarm = false) {
  const denied = await guard(request, ['OWNER']);
  const caller = userFromRequest(request);
  if (denied || !caller)
    return { refused: denied ?? apiError(401, 'UNAUTHORIZED', 'Not signed in') };
  if (everyFarm && caller.farmIds.length > 0)
    return {
      refused: apiError(403, 'FORBIDDEN_SCOPE', 'Changing a role needs access to every farm', {
        rule: '4.4',
      }),
    };
  return { callerId: caller.id, orgId: metaOf(caller.id).orgId };
}

/** The number of the organisation's accounts that hold a created role (the backend counts, Müzakirə 1d). */
const usersOf = (role: MockCustomRole, callerId: string) =>
  orgUsers(callerId).filter((user) => rolesHeld(user).includes(role.id)).length;

/** A created role's backend row (`RoleResponseDTO`): its own levels over its base role. */
const customRow = (role: MockCustomRole) =>
  backendRow(role.baseRole, orgOverrides.get(role.id) ?? new Map(), {
    id: role.id,
    name: role.name,
    updatedAt: role.updatedAt,
  });

/** Today's `GET /v1/roles`: the six roles with the organisation's levels, then its created roles (role.service.ts:55-73). */
const orgRows = (orgId: string) => [
  ...roleSchema.options.map((role) =>
    backendRow(role, orgOverrides.get(`${orgId}:${role}`) ?? new Map()),
  ),
  ...customRoles.filter((role) => role.orgId === orgId).map(customRow),
];

const cellsSchema = z.object({
  cells: z
    .array(
      z.object({
        subject: z.enum(SUBJECTS as [string, ...string[]]),
        level: z.enum(['NONE', 'VIEW', 'FULL']).nullable(),
      }),
    )
    .min(1)
    .max(33),
});

/** `{cells}` checked and written over the stored levels (backendRoles `writeCells`), or the 422. */
async function cellsWrite(
  request: Request,
  role: Role,
  stored: ReadonlyMap<string, BackendLevel> | undefined,
) {
  const body = cellsSchema.safeParse(await request.json());
  if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
  const written = writeCells(role, stored ?? new Map(), body.data.cells);
  if (written instanceof Map) return written;
  return apiError(422, 'VALIDATION', 'This cell cannot be set', {
    ...(written.rule ? { rule: written.rule } : {}),
    details: written.details,
  });
}

const copySchema = z.object({ sourceFarmId: z.string(), farmId: z.string() });

const stale = () =>
  apiError(409, 'STALE_UPDATE', 'The role was changed meanwhile', { rule: '3.0.4' });

/**
 * Owner rule Q611 (BR-159, proposed rule id): Finance opens only for a role that sees money, and money goes off only
 * with Finance at «Görmür».
 */
const moneyOff = (field: 'level' | 'on') =>
  apiError(422, 'VALIDATION', 'Finance needs the money amounts', {
    rule: '4.3-money-finance',
    details: [{ field, constraints: ['finance above NONE needs SEE_MONEY on'] }],
  });

export const rolesHandlers = [
  // A matrix is one farm's (Müzakirə 1b): «Bütün bağlar» has none (owner Q481 a). FX3a: today's backend answers the
  // organisation's rows and ignores `farmId` (no query DTO, role.controller.ts:23-36): so does the mock without
  // `farmId` and under FX1's backend switch. A created role's per-farm row carries its user count (Müzakirə 1d, AN-310).
  http.get(`${env.apiBaseUrl}/v1/roles`, async ({ request }) => {
    const denied = await guard(request, ['OWNER']);
    if (denied) return denied;
    const org = await orgOf(request);
    if ('refused' in org) return org.refused;
    if (answersBackendMe() || !new URL(request.url).searchParams.has('farmId'))
      return ok(orgRows(org.orgId));
    const farmId = askedFarmId(request);
    if (!farmId) return noFarm();
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope');
    return ok(
      roleMatrixOf(farmId).map((row) => {
        const created = customRoles.find((role) => role.id === row.role);
        return created ? { ...row, userCount: usersOf(created, org.callerId) } : row;
      }),
    );
  }),

  // FX3a: today's backend cell write of a system role (role.service.ts:83-93): every farm, the checks, the new row.
  http.put(`${env.apiBaseUrl}/v1/roles/:role/permissions`, async ({ request, params }) => {
    const org = await orgOf(request, true);
    if ('refused' in org) return org.refused;
    const role = roleSchema.safeParse(params.role);
    if (!role.success) return apiError(422, 'VALIDATION', 'role must be a UserRole');
    const key = `${org.orgId}:${role.data}`;
    const written = await cellsWrite(request, role.data, orgOverrides.get(key));
    if (written instanceof Response) return written;
    orgOverrides.set(key, written);
    return ok(backendRow(role.data, written));
  }),

  // FX3a: the same over a created role's base role (role.service.ts:99-109); a deleted role is 404.
  http.put(`${customV1}/:id/permissions`, async ({ request, params }) => {
    const org = await orgOf(request, true);
    if ('refused' in org) return org.refused;
    const role = customRoles.find((item) => item.id === params.id && item.orgId === org.orgId);
    if (!role) return apiError(404, 'NOT_FOUND', 'Custom role not found');
    const written = await cellsWrite(request, role.baseRole, orgOverrides.get(role.id));
    if (written instanceof Response) return written;
    orgOverrides.set(role.id, written);
    return ok(customRow(role));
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
    const sawMoney = rowSeesMoney(row);
    if (module === 'finance' && level !== 'NONE' && !sawMoney) return moneyOff('level');
    if (from !== level) {
      row.modules = { ...row.modules, [module]: level };
      row.toggles = row.toggles.map((toggle) => {
        // Finance down to «Görmür» keeps the money the role saw by it (Q611): a stored «off» becomes on.
        if (module === 'finance' && isMoneySwitch(toggle) && sawMoney && !toggle.on) {
          roleToggleAudit.push({ farmId, role: row.role, module, key: toggle.key, on: true });
          return { ...toggle, on: true };
        }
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
      if (isMoneySwitch(toggle) && !body.on && row.modules.finance !== 'NONE')
        return moneyOff('on');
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

  // «Yeni rol» (P:16344, P:16430, P:16591-16592; FX3a: the backend's create, role.service.ts:117-159): every farm (403),
  // a retry with the same `clientUuid` answers the role, at most 20 live roles (422 3.2.5-role-limit), the trimmed name
  // of 1 .. 60 unique in the organisation after the i/ı fold (422 3.10.5-unique). `baseRole` is required by today's
  // backend (FX1's switch) and optional in the per-farm mode (BR-10b: absent = «Görmür»), where the name is also folded
  // against the system names as the prototype does (P:16591). Answers the role's row (`RoleResponseDTO`), 201.
  http.post(customV1, async ({ request }) => {
    const org = await orgOf(request, true);
    if ('refused' in org) return org.refused;
    const body = createRoleSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    if (answersBackendMe() && !body.data.baseRole)
      return apiError(422, 'VALIDATION', 'Validation failed', {
        details: [{ field: 'baseRole', constraints: ['baseRole should not be empty'] }],
      });
    const retry = customRoles.find(
      (role) => role.id === db.createdByClient.get(body.data.clientUuid),
    );
    if (retry) return ok(customRow(retry), 201);
    const live = customRoles.filter((role) => role.orgId === org.orgId);
    if (live.length >= ROLE_LIMIT)
      return apiError(422, 'VALIDATION', 'An organisation holds at most 20 custom roles', {
        rule: '3.2.5-role-limit',
        details: { limit: ROLE_LIMIT },
      });
    const name = body.data.name.trim();
    if (name.length < 1 || name.length > NAME_MAX)
      return apiError(422, 'VALIDATION', 'Validation failed', {
        details: [{ field: 'name', constraints: ['name must be 1 to 60 characters'] }],
      });
    const taken = answersBackendMe()
      ? live.some((role) => nameKey(role.name) === nameKey(name)) ||
        SYSTEM_NAMES.some((existing) => similarKey(existing) === similarKey(name))
      : [...SYSTEM_NAMES, ...live.map((role) => role.name)].some(
          (existing) => similarKey(existing) === similarKey(name),
        );
    if (taken)
      return apiError(
        422,
        'VALIDATION',
        'The organisation already has a custom role with this name',
        {
          rule: '3.10.5-unique',
        },
      );
    const role = addCustomRole(org.orgId, name, body.data.baseRole ?? 'VIEWER');
    db.createdByClient.set(body.data.clientUuid, role.id);
    return ok(customRow(role), 201);
  }),

  // «Rolu sil» (P:10119-10120; FX3a: role.service.ts:200-235): only a created role (owner Q485 c) that no user holds,
  // else 422 3.2.5-role-used; the per-farm mode adds the count (Müzakirə 1d, BR-10d), today's backend sends none.
  // 200 with the role's row as it was.
  http.delete(`${customV1}/:id`, async ({ request, params }) => {
    const org = await orgOf(request, true);
    if ('refused' in org) return org.refused;
    const role = customRoles.find((item) => item.id === params.id && item.orgId === org.orgId);
    if (!role) return apiError(404, 'NOT_FOUND', 'Custom role not found');
    const userCount = usersOf(role, org.callerId);
    if (userCount > 0)
      return apiError(422, 'VALIDATION', 'A custom role a user holds is not deleted', {
        rule: '3.2.5-role-used',
        ...(answersBackendMe() ? {} : { details: { userCount } }),
      });
    const row = customRow(role);
    removeCustomRole(role);
    return ok(row);
  }),
];
