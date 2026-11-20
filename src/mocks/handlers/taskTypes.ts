import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import type { Unit } from '@/features/registry';
import { env } from '@/shared/config/env';
import { db, isLive, listed, softDelete } from '../db';
import { LOCKED_TASK_KEYS, TASK_TYPES, type TaskTypeRecord } from '../fieldWork';
import { apiError, noContent, ok, page } from '../respond';
import { askedFarmId, guard, heldFarmsOf, holdsFarm, seesMoney, userFromRequest } from '../session';
import { medianSamples } from './fieldWork';
import { nameKey } from '../names';
import { unitTexts } from '../units';

// Mock of «Reyestr › Əməliyyatlar» (AN-224 .. AN-228), planned on the «Tövsiyəm» line of owner Q236 .. Q251, Q276,
// Q277. `GET /v1/task-types` stays the one task-type list: field work reads it (pickers, journal, complete) and the
// registry tab reads the same rows with the registry fields (norm, median, entry counts).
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

const groupSchema = z.enum(['GENERAL', 'IRRIGATION', 'SPRAY_FERT']);
const newUnitSchema = z.object({ name: z.string(), short: z.string() }).nullable().optional();
const createSchema = z.object({
  farmId: z.string(),
  name: z.string(),
  unit: z.string().nullable(),
  newUnit: newUnitSchema,
  group: groupSchema,
  needsMaterial: z.boolean(),
  norm: z.string().nullable().optional(),
});
const updateSchema = z.object({
  updatedAt: z.string(),
  active: z.boolean().optional(),
  needsMaterial: z.boolean().optional(),
  norm: z.string().nullable().optional(),
  name: z.string().optional(),
  unit: z.string().nullable().optional(),
  newUnit: newUnitSchema,
  group: groupSchema.optional(),
});

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();
const farmName = (request: Request, farmId: string) =>
  userFromRequest(request)?.farms.find((farm) => farm.id === farmId)?.name ?? farmId;
const isLegacy = (row: TaskTypeRecord) => row.systemKey === 'LEGACY_FERTIGATION';

/** Work lines of a task type: all but cancelled (the detail and the delete, P:9696, P:9831), completed (the lock). */
const linesOf = (ids: readonly string[]) =>
  db.workEntries.filter((entry) => ids.includes(entry.taskTypeId) && entry.status !== 'CANCELLED');
const completedOf = (row: TaskTypeRecord) =>
  linesOf([row.id]).filter((entry) => entry.status === 'COMPLETED' || entry.status === 'PARTIAL')
    .length;

/** The median of the last 10 completed lines per head (R-27, P:8368-8378), ≥ 5 samples; none for observation. */
function medianOf(row: TaskTypeRecord) {
  if (row.unit === null) return null;
  const samples = medianSamples(row.farmId, row.id);
  if (samples.length < 5) return null;
  const middle = Math.floor(samples.length / 2);
  const milli =
    samples.length % 2
      ? (samples[middle] ?? 0)
      : ((samples[middle - 1] ?? 0) + (samples[middle] ?? 0)) / 2;
  return { value: Math.round(milli / 100) / 10, count: samples.length };
}

/** The orchard's row: the effective material need (dg = always, P:7631), its norm or another orchard's (P:9951). */
function view(row: TaskTypeRecord, request: Request) {
  const remembered = db.taskPieceRates.get(row.id);
  const other =
    row.norm === null
      ? TASK_TYPES.find(
          (item) =>
            item.name === row.name &&
            item.farmId !== row.farmId &&
            (item.norm ?? 0) > 0 &&
            holdsFarm(request, item.farmId),
        )
      : undefined;
  return {
    ...row,
    needsMaterial: row.group === 'SPRAY_FERT' || row.needsMaterial,
    pieceRate: seesMoney(request) ? (remembered?.rate ?? null) : null,
    pieceUnit: remembered?.unit ?? null,
    statusLocked: LOCKED_TASK_KEYS.includes(row.systemKey ?? ''),
    inheritedNorm: other
      ? { value: other.norm ?? 0, farmName: farmName(request, other.farmId) }
      : null,
    normByFarm: [] as { farmName: string; value: number }[],
    median: medianOf(row),
    entryCount: linesOf([row.id]).length,
    completedCount: completedOf(row),
  };
}

/** «Bütün bağlar» (AN-5): the held orchards' rows merged by name; on / material need while any orchard has it. */
function merged(rows: TaskTypeRecord[], request: Request) {
  const byName = new Map<string, ReturnType<typeof view>>();
  for (const row of rows) {
    const seen = byName.get(row.name);
    const own = view(row, request);
    const norms =
      (row.norm ?? 0) > 0
        ? [{ farmName: farmName(request, row.farmId), value: row.norm ?? 0 }]
        : [];
    byName.set(
      row.name,
      seen
        ? {
            ...seen,
            active: seen.active || own.active,
            needsMaterial: seen.needsMaterial || own.needsMaterial,
            normByFarm: [...seen.normByFarm, ...norms],
            entryCount: seen.entryCount + own.entryCount,
          }
        : { ...own, norm: null, inheritedNorm: null, median: null, normByFarm: norms },
    );
  }
  return [...byName.values()];
}

/** Base rows in their seed order (P:7602), then user rows by creation (P:9939). */
const ordered = (rows: TaskTypeRecord[]) =>
  rows.toSorted((a, b) => Number(a.systemKey === null) - Number(b.systemKey === null));

function paged(rows: unknown[], request: Request) {
  const params = new URL(request.url).searchParams;
  const pageNumber = Math.max(1, Number(params.get('page') ?? 1));
  const limit = Math.min(100, Math.max(1, Number(params.get('limit') ?? 20)));
  const start = (pageNumber - 1) * limit;
  return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
}

/**
 * The hand norm (owner Q236 a, planned): empty = none; else a number > 0 with «,» or «.» as the decimal mark and
 * spaces as group marks; anything else is a 422 on the field.
 */
function parseNorm(raw: string | null | undefined): { value: number | null } | null {
  const text = (raw ?? '').replace(/[\s  ]/g, '');
  if (!text) return { value: null };
  if (!/^\d+([.,]\d+)?$/.test(text)) return null;
  const value = Number(text.replace(',', '.'));
  return value > 0 ? { value } : null;
}
const badNorm = () =>
  apiError(422, 'VALIDATION', 'Norm must be > 0', { details: { field: 'norm' } });

/** A task name taken in the orchard by the `_nrmNm` fold (P:7747, P:7750), any row (owner Q246 a). */
const duplicateOf = (farmId: string, name: string, except?: TaskTypeRecord) =>
  TASK_TYPES.find(
    (item) =>
      item.farmId === farmId &&
      item.id !== except?.id &&
      isLive(item) &&
      nameKey(item.name) === nameKey(name),
  );
const duplicateError = (existing: TaskTypeRecord) =>
  apiError(422, 'VALIDATION', 'Task type name exists', {
    rule: '3.10.5-unique',
    details: {
      field: 'name',
      existing: { id: existing.id, name: existing.name, active: existing.active },
    },
  });

/**
 * The unit a form names: a «+ Yeni vahid» is checked here and written only with the task (owner Q247 a): a name the
 * catalogue already has (fold) is that unit, else a new user unit (P:16536-16537).
 */
function resolveUnit(
  unit: string | null,
  newUnit: { name: string; short: string } | null | undefined,
) {
  if (!newUnit) return { unit, created: null };
  const name = newUnit.name.trim();
  const short = newUnit.short.trim();
  if (!name || !short) return null;
  // A system unit by the text the records store (mock units.ts `unitTexts`) until BW8b4 / BW8b5 send `unitId`.
  const existing = db.units.find((item) => nameKey(unitTexts(item)[0]) === nameKey(name));
  if (existing) return { unit: unitTexts(existing)[0], created: null };
  const now = new Date().toISOString();
  const created: Unit = {
    id: `unit-${crypto.randomUUID()}`,
    createdAt: now,
    updatedAt: now,
    systemKey: null,
    name,
    shortName: short,
    active: true,
  };
  return { unit: name, created };
}

const findTask = (request: Request, id: unknown) =>
  TASK_TYPES.find((item) => item.id === id && isLive(item) && holdsFarm(request, item.farmId));

export const taskTypesHandlers = [
  // The orchard's task types (field work, registry); no `farmId` = the registry merge of the held orchards.
  http.get(`${v1}/task-types`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const asked = askedFarmId(request);
    if (asked) {
      return paged(
        listed(request, ordered(TASK_TYPES.filter((item) => item.farmId === asked))).map((row) =>
          view(row, request),
        ),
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

  // «Yeni əməliyyat növü» (P:16559-16565): the task and its «+ Yeni vahid» in one write; observation = unit null, no
  // norm; the folded name of any row of the orchard is a 409 with the existing row (Q246 a).
  http.post(`${v1}/task-types`, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId, group, needsMaterial } = body.data;
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN', 'Farm not held');
    const name = body.data.name.trim();
    if (name.length < 2) {
      return apiError(422, 'VALIDATION', 'Name too short', { details: { field: 'name' } });
    }
    const existing = duplicateOf(farmId, name);
    if (existing) return duplicateError(existing);
    const norm = parseNorm(body.data.norm);
    if (!norm) return badNorm();
    const resolved = resolveUnit(body.data.unit, body.data.newUnit);
    if (!resolved) return apiError(422, 'VALIDATION', 'Unit name or short empty');
    if (resolved.created) db.units = [...db.units, resolved.created];
    const created: TaskTypeRecord = {
      id: `tt-${farmId}-${crypto.randomUUID()}`,
      farmId,
      name,
      unit: resolved.unit,
      needsMaterial,
      systemKey: null,
      group,
      pieceRate: null,
      pieceUnit: null,
      active: true,
      updatedAt: new Date().toISOString(),
      norm: resolved.unit === null ? null : norm.value,
    };
    TASK_TYPES.push(created);
    const unit = resolved.created;
    return ok(
      {
        ...view(created, request),
        createdUnit: unit ? { name: unit.name, short: unit.shortName } : null,
      },
      201,
    );
  }),

  // The row toggle (needsMaterial), the norm cell, the switch and the edit form, per orchard row (Q240 a: the last
  // write wins). A base row: switch, material, norm only; HARVEST / FERTIGATION never switched off (Q239 a).
  http.patch(`${v1}/task-types/:id`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findTask(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Task type not found');
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Task type was changed by someone else');
    }
    const { active, needsMaterial, name: typed, group } = body.data;
    const isBase = current.systemKey !== null;
    const touchesFields =
      typed !== undefined ||
      body.data.unit !== undefined ||
      body.data.newUnit ||
      group !== undefined;
    if (isBase && touchesFields) return apiError(422, 'VALIDATION', 'Base task type');
    if (active === false && LOCKED_TASK_KEYS.includes(current.systemKey ?? '')) {
      return apiError(422, 'VALIDATION', 'System task type');
    }
    const name = typed?.trim() ?? current.name;
    if (name.length < 2) {
      return apiError(422, 'VALIDATION', 'Name too short', { details: { field: 'name' } });
    }
    const existing = duplicateOf(current.farmId, name, current);
    if (existing) return duplicateError(existing);
    const norm = body.data.norm === undefined ? { value: current.norm } : parseNorm(body.data.norm);
    if (!norm) return badNorm();
    const resolved =
      body.data.unit === undefined && !body.data.newUnit
        ? { unit: current.unit, created: null }
        : resolveUnit(body.data.unit ?? null, body.data.newUnit);
    if (!resolved) return apiError(422, 'VALIDATION', 'Unit name or short empty');
    // The unit of a type with completed lines never changes (P:16503: facts, norm and pay are in it).
    const done = completedOf(current);
    if (resolved.unit !== current.unit && done > 0) {
      return apiError(409, 'LOCKED', 'Task type has completed work', {
        rule: 'task-unit-lock',
        details: { field: 'unit', completed: done },
      });
    }
    if (resolved.created) db.units = [...db.units, resolved.created];
    Object.assign(current, {
      name,
      unit: resolved.unit,
      group: group ?? current.group,
      needsMaterial: needsMaterial ?? current.needsMaterial,
      active: active ?? current.active,
      norm: resolved.unit === null ? null : norm.value,
      updatedAt: nextStamp(current.updatedAt),
    });
    return ok(view(current, request));
  }),

  // B3 (owner Q276 b): a task type work lines name is soft-deleted (the lines keep its id and the name they were
  // written with, R-25, Q249 a), a free one removed.
  http.delete(`${v1}/task-types/:id`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findTask(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Task type not found');
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base task type');
    if (linesOf([current.id]).length > 0) softDelete(current);
    else TASK_TYPES.splice(TASK_TYPES.indexOf(current), 1);
    return noContent();
  }),

  http.get(`${v1}/task-types/:id/delete-impact`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findTask(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Task type not found');
    return ok({ linkedCount: linesOf([current.id]).length, blocked: false });
  }),
];
