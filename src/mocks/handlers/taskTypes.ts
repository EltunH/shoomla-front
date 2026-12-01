import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { db, isLive, listed, softDelete } from '../db';
import {
  LOCKED_TASK_KEYS,
  TASK_TYPES,
  taskTypeApiName,
  type TaskGroupRecord,
  type TaskTypeRecord,
} from '../fieldWork';
import { apiError, ok, paged } from '../respond';
import { askedFarmId, guard, heldFarmsOf, holdsFarm, seesMoney, userFromRequest } from '../session';
import { nameKey } from '../names';
import { unitTexts } from '../units';

// Mock of «Reyestr › Əməliyyatlar» as openapi `/v1/task-types` at 82533ed (BW8b4): DTOs `TaskTypeResponseDTO`,
// `CreateTaskTypeRequestDTO`, `UpdateTaskTypeRequestDTO`. `GET /v1/task-types` stays the one task-type list: field work
// reads it (pickers, journal, complete) and the registry tab the same rows. The records keep the az name, the unit text
// and the group the other mocks read (D-1); the API answers the English name of a base row, the unit by id and
// `workGroup`. The hand norm is BR-29 (owner Q494 re-decided): the row carries `normMilli` and `PUT …/norm` writes it
// (contractDrift `pending`); the median and the line counts are not in the backend (BR-30): not in the row; the delete
// impact keeps being served (contractDrift `pending`, BR-25, owner Q494 a).
const v1 = `${env.apiBaseUrl}/v1`;
const READERS: readonly Role[] = [
  'OWNER',
  'MANAGER',
  'ACCOUNTANT',
  'OPERATOR',
  'VIEWER',
  'AGRONOMIST',
];
// Only the Owner and the Manager create or edit a task type, from the registry or the plan drawer (3.10-registry.md:54:
// Operator «—»; owner Q277 b): the Operator reads the list only (footnote ² :68).
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
// Only the Owner deletes (backend vault 3.10-registry.md:54, footnote ¹: Menecer S = YOX, owner 2026-09-24 §10).
const DELETERS: readonly Role[] = ['OWNER'];

const workGroup = z.enum(['GENERAL', 'WATER', 'CHEMICAL']);
type WorkGroup = z.infer<typeof workGroup>;
const createSchema = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  name: z.string(),
  unitId: z.string().nullable().optional(),
  needsMaterial: z.boolean().optional(),
  workGroup: workGroup.optional(),
});
const updateSchema = z.object({
  farmId: z.string(),
  updatedAt: z.string(),
  name: z.string().optional(),
  unitId: z.string().nullable().optional(),
  needsMaterial: z.boolean().optional(),
  workGroup: workGroup.optional(),
  active: z.boolean().optional(),
});
// BR-29: the orchard's hand norm × 1000, a whole number > 0 (owner Q236 a), null clears.
const normSchema = z.object({
  farmId: z.string(),
  normMilli: z.number().int().positive().nullable(),
});

const WORK_GROUP: Record<TaskGroupRecord, WorkGroup> = {
  GENERAL: 'GENERAL',
  IRRIGATION: 'WATER',
  SPRAY_FERT: 'CHEMICAL',
};
const RECORD_GROUP: Record<WorkGroup, TaskGroupRecord> = {
  GENERAL: 'GENERAL',
  WATER: 'IRRIGATION',
  CHEMICAL: 'SPRAY_FERT',
};

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();
const isLegacy = (row: TaskTypeRecord) => row.systemKey === 'LEGACY_FERTIGATION';

/** The unit row a record's text names (mock `units.ts` `unitTexts`); null = observation. */
const unitIdOf = (text: string | null) =>
  text === null ? null : (db.units.find((unit) => unitTexts(unit)[0] === text)?.id ?? null);

/** Work lines of a task type: all but cancelled (the delete, P:9831), completed (the unit rule). */
const linesOf = (ids: readonly string[]) =>
  db.workEntries.filter((entry) => ids.includes(entry.taskTypeId) && entry.status !== 'CANCELLED');
const completedOf = (row: TaskTypeRecord) =>
  linesOf([row.id]).filter((entry) => entry.status === 'COMPLETED' || entry.status === 'PARTIAL')
    .length;

/**
 * The row as openapi `TaskTypeResponseDTO`: a base row by its English name, the unit by id, the effective material need
 * (a CHEMICAL task always, P:7631), the piece rate the latest piece-paid plan typed (ten-thousandths of a manat; left
 * out for a role without the finance read, W8-33).
 */
function view(row: TaskTypeRecord, request: Request) {
  const remembered = db.taskPieceRates.get(row.id);
  return {
    id: row.id,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    farmId: row.farmId,
    systemKey: row.systemKey,
    name: taskTypeApiName(row),
    unitId: unitIdOf(row.unit),
    needsMaterial: row.group === 'SPRAY_FERT' || row.needsMaterial,
    workGroup: WORK_GROUP[row.group],
    active: row.active,
    locked: LOCKED_TASK_KEYS.includes(row.systemKey ?? ''),
    ...(seesMoney(request) ? { pieceRateE4: remembered ? remembered.rate * 100 : null } : {}),
    pieceUnit: remembered ? (remembered.unit === 'WORK' ? 'TASK' : 'TREE') : null,
    // BR-29 extra: the record keeps the norm per head and day; the API answers it × 1000.
    normMilli: row.norm === null ? null : Math.round(row.norm * 1000),
  };
}

/**
 * BR-29 extras (AN-225, P:9950-9951): the hand norms of the task of the same name on the caller's orchards, in their
 * order, × 1000.
 */
const farmNorms = (row: TaskTypeRecord, request: Request) =>
  (userFromRequest(request)?.farms ?? []).flatMap((farm) => {
    const same = TASK_TYPES.find(
      (item) => item.farmId === farm.id && item.name === row.name && isLive(item),
    );
    return same?.norm
      ? [{ farmId: farm.id, farmName: farm.name, value: Math.round(same.norm * 1000) }]
      : [];
  });

/** An orchard's row: while it has no hand norm, the first other orchard's as `inheritedNorm` (BR-29). */
function farmRow(row: TaskTypeRecord, request: Request) {
  const other =
    row.norm === null
      ? farmNorms(row, request).find((item) => item.farmId !== row.farmId)
      : undefined;
  return {
    ...view(row, request),
    inheritedNorm: other ? { farmName: other.farmName, value: other.value } : null,
  };
}

/**
 * «Bütün bağlar» (AN-5): the held orchards' rows merged by name; on / material need while any orchard has it; no own
 * hand norm (it is per orchard, BR-29): each orchard's as `normByFarm`.
 */
function merged(rows: TaskTypeRecord[], request: Request) {
  const byName = new Map<string, ReturnType<typeof view>>();
  for (const row of rows) {
    const seen = byName.get(row.name);
    const own = {
      ...view(row, request),
      normMilli: null,
      normByFarm: farmNorms(row, request).map(({ farmName, value }) => ({ farmName, value })),
    };
    byName.set(
      row.name,
      seen
        ? {
            ...seen,
            active: seen.active || own.active,
            needsMaterial: seen.needsMaterial || own.needsMaterial,
          }
        : own,
    );
  }
  return [...byName.values()];
}

/** Base rows in their seed order (P:7602), then user rows by creation (P:9939). */
const ordered = (rows: TaskTypeRecord[]) =>
  rows.toSorted((a, b) => Number(a.systemKey === null) - Number(b.systemKey === null));

/**
 * A task name taken in the orchard, any row, by the backend's stored name (a base row's English one: its az label is
 * the app's check, owner Q498 a); case and İ / I / ı folded (owner Q451 b).
 */
const duplicateOf = (farmId: string, name: string, except?: TaskTypeRecord) =>
  TASK_TYPES.find(
    (item) =>
      item.farmId === farmId &&
      item.id !== except?.id &&
      isLive(item) &&
      nameKey(taskTypeApiName(item)) === nameKey(name),
  );
// 3.10.5-unique; the backend sends no `details` yet (BR-26): the mock keeps the existing row as a BR-26 extra.
const duplicateError = (existing: TaskTypeRecord) =>
  apiError(422, 'VALIDATION', 'Task type name exists', {
    rule: '3.10.5-unique',
    details: {
      field: 'name',
      existing: { id: existing.id, name: taskTypeApiName(existing), active: existing.active },
    },
  });
const ruleError = (rule: string, field: string) =>
  apiError(422, 'VALIDATION', rule, { rule, details: { field } });

/** «An active unit» (openapi, rule 3.10.5-fk): its stored text, or a 422. */
function unitTextOf(unitId: string | null) {
  if (unitId === null) return { text: null };
  const unit = db.units.find((item) => item.id === unitId);
  return unit?.active ? { text: unitTexts(unit)[0] } : null;
}

/**
 * Rule 3.10.5-work-group on the row as it will be (openapi): CHEMICAL needs the material gate on, WATER and CHEMICAL a
 * unit; the field is the sent key that breaks it, else `workGroup`.
 */
function workGroupError(
  next: { group: WorkGroup; needsMaterial: boolean; unit: string | null },
  sent: { needsMaterial?: boolean | undefined; unitId?: string | null | undefined },
) {
  if (next.group === 'CHEMICAL' && !next.needsMaterial) {
    return ruleError(
      '3.10.5-work-group',
      sent.needsMaterial === false ? 'needsMaterial' : 'workGroup',
    );
  }
  if (next.group !== 'GENERAL' && next.unit === null) {
    return ruleError('3.10.5-work-group', sent.unitId === null ? 'unitId' : 'workGroup');
  }
  return null;
}

const findTask = (request: Request, id: unknown) =>
  TASK_TYPES.find((item) => item.id === id && isLive(item) && holdsFarm(request, item.farmId));

export const taskTypesHandlers = [
  // The orchard's task types (field work, registry); `farmId=all` = the registry merge of the held orchards.
  http.get(`${v1}/task-types`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const asked = askedFarmId(request);
    if (asked) {
      return paged(
        listed(
          request,
          ordered(TASK_TYPES.filter((item) => item.farmId === asked)),
          taskTypeApiName,
        ).map((row) => farmRow(row, request)),
        request,
      );
    }
    const held = new Set((heldFarmsOf(request) ?? []).map((farm) => farm.id));
    return paged(
      merged(
        ordered(
          TASK_TYPES.filter((item) => held.has(item.farmId) && !isLegacy(item) && isLive(item)),
        ),
        request,
      ),
      request,
    );
  }),

  // «Yeni əməliyyat növü» (P:16559-16565): the unit by id (a «+ Yeni vahid» is the units' own POST first, owner Q495
  // a); observation = no unit, GENERAL; the folded name of any row of the orchard is 422 3.10.5-unique.
  http.post(`${v1}/task-types`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { clientUuid, farmId } = body.data;
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm not held');
    // «Sending the same clientUuid again returns the task type it created» (openapi).
    const retry = TASK_TYPES.find((item) => item.id === db.createdByClient.get(clientUuid));
    if (retry) return ok(view(retry, request), 201);
    const name = body.data.name.trim();
    if (name.length < 2) {
      return apiError(422, 'VALIDATION', 'Name too short', { details: { field: 'name' } });
    }
    const unit = unitTextOf(body.data.unitId ?? null);
    if (!unit) return ruleError('3.10.5-fk', 'unitId');
    const group = body.data.workGroup ?? 'GENERAL';
    const needsMaterial = body.data.needsMaterial ?? false;
    const refused = workGroupError({ group, needsMaterial, unit: unit.text }, body.data);
    if (refused) return refused;
    const existing = duplicateOf(farmId, name);
    if (existing) return duplicateError(existing);
    const now = new Date().toISOString();
    const created: TaskTypeRecord = {
      id: `tt-${farmId}-${crypto.randomUUID()}`,
      createdAt: now,
      farmId,
      name,
      unit: unit.text,
      needsMaterial,
      systemKey: null,
      group: RECORD_GROUP[group],
      active: true,
      updatedAt: now,
      norm: null,
    };
    TASK_TYPES.push(created);
    db.createdByClient.set(clientUuid, created.id);
    return ok(view(created, request), 201);
  }),

  // The row toggle (needsMaterial), the switch and the edit form, per orchard row (Q240 a: the last write wins). A base
  // row keeps its name, unit and group (3.10.5-system); HARVEST is never switched off (locked).
  http.patch(`${v1}/task-types/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    // A row of another farm answers 404 (openapi).
    const current = findTask(request, params.id);
    if (!current || current.farmId !== body.data.farmId) {
      return apiError(404, 'NOT_FOUND', 'Task type not found');
    }
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Task type was changed by someone else');
    }
    const { active, needsMaterial, name: typed, unitId } = body.data;
    const storedGroup = WORK_GROUP[current.group];
    const group = body.data.workGroup ?? storedGroup;
    const storedUnitId = unitIdOf(current.unit);
    const isBase = current.systemKey !== null;
    if (
      isBase &&
      ((typed !== undefined && typed.trim() !== taskTypeApiName(current)) ||
        (unitId !== undefined && unitId !== storedUnitId) ||
        group !== storedGroup)
    ) {
      return apiError(422, 'VALIDATION', 'Base task type', { rule: '3.10.5-system' });
    }
    // BE task-type.service.ts:118-130 (W12 T-12.4, owner decision 3a): a locked row stays active, FERTIGATION keeps
    // its material gate.
    if (active === false && LOCKED_TASK_KEYS.includes(current.systemKey ?? '')) {
      return apiError(422, 'VALIDATION', 'Locked task type', { rule: '3.10.5-system' });
    }
    if (current.systemKey === 'FERTIGATION' && needsMaterial === false) {
      return ruleError('3.10.5-system', 'needsMaterial');
    }
    const name = isBase ? current.name : (typed?.trim() ?? current.name);
    if (name.length < 2) {
      return apiError(422, 'VALIDATION', 'Name too short', { details: { field: 'name' } });
    }
    if (!isBase && typed !== undefined) {
      const existing = duplicateOf(current.farmId, name, current);
      if (existing) return duplicateError(existing);
    }
    let unitText = current.unit;
    if (unitId !== undefined && unitId !== storedUnitId) {
      const unit = unitTextOf(unitId);
      if (!unit) return ruleError('3.10.5-fk', 'unitId');
      // «Refused while completed work counts its facts in the unit» (openapi, W8 review M-b).
      if (completedOf(current) > 0) return ruleError('3.10.5-unit', 'unitId');
      unitText = unit.text;
    }
    const effective = current.group === 'SPRAY_FERT' || current.needsMaterial;
    const refused = workGroupError(
      { group, needsMaterial: needsMaterial ?? effective, unit: unitText },
      body.data,
    );
    if (refused) return refused;
    Object.assign(current, {
      name,
      unit: unitText,
      group: RECORD_GROUP[group],
      needsMaterial: needsMaterial ?? current.needsMaterial,
      active: active ?? current.active,
      updatedAt: nextStamp(current.updatedAt),
    });
    return ok(view(current, request));
  }),

  // BR-29 (owner Q494 re-decided): the orchard's hand norm of one task row; a row of another farm answers 404 (as the
  // PATCH), an observation task has no norm (422 on `normMilli`).
  http.put(`${v1}/task-types/:id/norm`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = normSchema.safeParse(await request.json());
    if (!body.success) {
      return apiError(422, 'VALIDATION', z.prettifyError(body.error), {
        details: { field: 'normMilli' },
      });
    }
    const current = findTask(request, params.id);
    if (!current || current.farmId !== body.data.farmId) {
      return apiError(404, 'NOT_FOUND', 'Task type not found');
    }
    if (current.unit === null) {
      return apiError(422, 'VALIDATION', 'An observation task has no norm', {
        details: { field: 'normMilli' },
      });
    }
    const { normMilli } = body.data;
    Object.assign(current, {
      norm: normMilli === null ? null : normMilli / 1000,
      updatedAt: nextStamp(current.updatedAt),
    });
    return ok(view(current, request));
  }),

  // B3 (owner Q276 b): a task type work lines name is soft-deleted (the lines keep its id and the name they were
  // written with, R-25, Q249 a), a free one removed. 200 with the row as it was deleted (openapi); a base row is
  // never deleted (422 R-33).
  http.delete(`${v1}/task-types/:id`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findTask(request, params.id);
    if (!current || current.farmId !== askedFarmId(request)) {
      return apiError(404, 'NOT_FOUND', 'Task type not found');
    }
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base task type', { rule: 'R-33' });
    const deleted = view(current, request);
    if (linesOf([current.id]).length > 0) softDelete(current);
    else TASK_TYPES.splice(TASK_TYPES.indexOf(current), 1);
    return ok(deleted);
  }),

  http.get(`${v1}/task-types/:id/delete-impact`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findTask(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Task type not found');
    return ok({ linkedCount: linesOf([current.id]).length, blocked: false });
  }),
];
