import i18n from 'i18next';
import { http } from '../journal';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { todayIso } from '@/features/plantings';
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
import { csvText, formulaSafe } from './exports';
import { importUnit } from './materialsCatalog';
import { csvRecords, farmScopedRecords, importBodyTooLarge, importCapRefusal } from './parties';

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
/** Completed work of the type that carries water hours (openapi `UpdateTaskTypeRequestDTO.workGroup`). */
const hasWaterFacts = (row: TaskTypeRecord) =>
  linesOf([row.id]).some(
    (entry) =>
      (entry.status === 'COMPLETED' || entry.status === 'PARTIAL') &&
      (entry.water?.hoursMilli ?? 0) > 0,
  );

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

/** A new user task row of the orchard (the POST's and the import's, BR-103). */
function addTask(
  farmId: string,
  name: string,
  unit: string | null,
  needsMaterial: boolean,
  group: WorkGroup,
) {
  const now = new Date().toISOString();
  const created: TaskTypeRecord = {
    id: `tt-${farmId}-${crypto.randomUUID()}`,
    createdAt: now,
    farmId,
    name,
    unit,
    needsMaterial,
    systemKey: null,
    group: RECORD_GROUP[group],
    active: true,
    updatedAt: now,
    norm: null,
  };
  TASK_TYPES.push(created);
  return created;
}

/** BR-29: the orchard's hand norm of one row, × 1000 (the PUT's and the import's). */
const writeNorm = (row: TaskTypeRecord, normMilli: number | null) =>
  Object.assign(row, {
    norm: normMilli === null ? null : normMilli / 1000,
    updatedAt: nextStamp(row.updatedAt),
  });

// BR-103 (BF1d, owner Q250 a): the catalogue import on the template CSV of the owner's file (Q164 a,
// `sources/import-sablonlar/6-emeliyyat-novleri.csv`), the materials import's shape (BR-96).
const IMPORT_HEADER = ['Ad', 'Vahid', 'Norma (adambaşı/gün)'] as const;
/** The form's name limit (owner Q542 b: `NAME_MAX` 120). */
const IMPORT_NAME_MAX = 120;
const importSchema = z.object({
  farmId: z.string().min(1),
  csv: z.string(),
  dryRun: z.boolean().optional(),
});
const importFormat = (line: number, message: string) =>
  apiError(422, 'VALIDATION', message, {
    rule: 'IM-format',
    details: { errors: [{ line, message }] },
  });
/** «Norma (adambaşı/gün)» (P:9488 «1,5» = 1.5): empty = no norm; else the BR-29 rule (owner Q236 a) or undefined. */
const importNorm = (text: string) => {
  if (text === '') return null;
  const milli = normSchema.shape.normMilli.safeParse(
    Math.round(Number(text.replace(',', '.')) * 1000),
  );
  return milli.success ? milli.data : undefined;
};
/**
 * «Vahid» (owner Q644 a): the export's «müşahidə (kəmiyyətsiz)» = an observation task (no unit); empty = «cərgə»
 * (P:9544); else an active unit by its name or short (the materials import's rule, Q637 a precedent). Its stored text,
 * or undefined.
 */
const importTaskUnit = (text: string) => {
  if (nameKey(text) === nameKey(i18n.getFixedT('az')('registry.catalog.tasks.observation'))) {
    return null;
  }
  const unit = importUnit(text || 'cərgə');
  return unit ? unitTexts(unit)[0] : undefined;
};
/** The task's shown name (owner Q449 a): a base task by its az label, a user one by its own. */
const shownTaskName = (row: TaskTypeRecord) =>
  row.systemKey
    ? i18n.getFixedT('az')(`registry.system.tasks.${row.systemKey}`, {
        defaultValue: taskTypeApiName(row),
      })
    : row.name;
/**
 * A task the orchard holds, on or off (the form's rule `duplicateOf`: the stored name), or a base task by its shown
 * label (owner Q498 a, Q640 a).
 */
const heldTask = (farmId: string, name: string) =>
  duplicateOf(farmId, name) ??
  TASK_TYPES.find(
    (item) =>
      item.farmId === farmId &&
      item.systemKey !== null &&
      isLive(item) &&
      [item.name, shownTaskName(item)].some((shown) => nameKey(shown) === nameKey(name)),
  );

/**
 * BR-103: every row checked first (name 2 .. 120, a name an earlier line holds, the unit, the norm, no norm on an
 * observation task as the BR-29 PUT), all broken rows under 422 `IM-rows`; then a task the orchard holds is skipped
 * EXISTS (owner Q160 b: never filled, its norm too). A new row is a GENERAL task with no material need (P:9544).
 */
function planTaskImport(
  { farmId, csv }: z.infer<typeof importSchema>,
  farms: readonly { id: string; name: string }[],
) {
  const capped = importCapRefusal(csv);
  if (capped) return { refusal: capped };
  const parsed = csvRecords(csv.startsWith('﻿') ? csv.slice(1) : csv);
  if (!parsed) return { refusal: importFormat(1, 'A quoted cell is never closed') };
  // Owner Q651 a: the «Bağ» column of a «Bütün bağlar» file; another orchard's rows skipped OTHER_FARM.
  const scope = farmScopedRecords(parsed, IMPORT_HEADER.length, farmId, farms);
  if ('refusal' in scope) return scope;
  const { records } = scope;
  if (records[0]?.cells.map((cell) => cell.trim()).join(';') !== IMPORT_HEADER.join(';')) {
    return {
      refusal: importFormat(
        1,
        `The first line must be the template’s header: ${IMPORT_HEADER.join(';')}`,
      ),
    };
  }
  const errors: { line: number; column: string; message: string }[] = [...scope.errors];
  const rows: { line: number; name: string; unit: string | null; normMilli: number | null }[] = [];
  const seen = new Set<string>();
  for (const record of records.slice(1)) {
    if (record.cells.every((cell) => cell.trim() === '')) continue;
    if (record.cells.length !== IMPORT_HEADER.length) {
      return {
        refusal: importFormat(
          record.line,
          `The line has ${record.cells.length} cells; the template has ${IMPORT_HEADER.length}`,
        ),
      };
    }
    const { line } = record;
    const [name = '', unitText = '', normText = ''] = record.cells.map((cell) => cell.trim());
    const refuse = (column: string, message: string) => errors.push({ line, column, message });
    if (name.length < 2) refuse('Ad', 'A task type has a name of at least 2 characters');
    else if (name.length > IMPORT_NAME_MAX) refuse('Ad', `At most ${IMPORT_NAME_MAX} characters`);
    else if (seen.has(nameKey(name))) refuse('Ad', 'An earlier line has the same name');
    seen.add(nameKey(name));
    const unit = importTaskUnit(unitText);
    if (unit === undefined) refuse('Vahid', 'No active unit has this name (3.10.5-fk)');
    const normMilli = importNorm(normText);
    if (normMilli === undefined) refuse('Norma (adambaşı/gün)', 'A number above 0 (BR-29)');
    else if (unit === null && normMilli !== null) {
      refuse('Norma (adambaşı/gün)', 'An observation task has no norm');
    }
    if (
      errors.some((error) => error.line === line) ||
      unit === undefined ||
      normMilli === undefined
    ) {
      continue;
    }
    rows.push({ line, name, unit, normMilli });
  }
  const skipped: { line: number; name: string; reason: 'EXISTS' | 'OTHER_FARM' }[] = [
    ...scope.other,
  ];
  const fresh = rows.filter((row) => {
    const exists = heldTask(farmId, row.name) !== undefined;
    if (exists) skipped.push({ line: row.line, name: row.name, reason: 'EXISTS' });
    return !exists;
  });
  // A refused file names its skipped lines too (BR-103), so the preview shows a held task DƏYİŞİKSİZ, not YENİ.
  if (errors.length) {
    return {
      refusal: apiError(
        422,
        'VALIDATION',
        `${errors.length} row(s) break a rule; nothing was written`,
        { rule: 'IM-rows', details: { errors, skipped } },
      ),
    };
  }
  return { fresh, skipped };
}

/** «Vahid» as the list shows it (`taskUnitText`): the unit's az short, «müşahidə (kəmiyyətsiz)» for no unit. */
function shownUnit(text: string | null) {
  const az = i18n.getFixedT('az');
  if (text === null) return az('registry.catalog.tasks.observation');
  const unit = db.units.find((item) => unitTexts(item)[0] === text);
  if (!unit) return text;
  return unit.systemKey
    ? az(`registry.system.units.${unit.systemKey}.short`, { defaultValue: unit.shortName })
    : unit.shortName;
}

export const taskTypesHandlers = [
  // BR-104 (`_regExGo` P:14312-14318): the import template's columns + «Mənbə» («baza» / «əlavə») + «Status», in the
  // list order (no legacy fertigation row, AN-143); a base task by its shown label (owner Q449 a), the unit as the list
  // shows it, the orchard's own hand norm (BR-29). `farmId=all` = «Bütün bağlar»: each orchard's own rows and norm with
  // «Bağ» last (owner Q645 a). A read: every reader of the catalogue (owner Q131 b).
  http.get(`${v1}/task-types/export`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farms = heldFarmsOf(request);
    if (!farms) return apiError(404, 'NOT_FOUND', 'Farm not found');
    const allFarms = askedFarmId(request) === null;
    const body = farms.flatMap((farm) =>
      ordered(
        TASK_TYPES.filter((row) => row.farmId === farm.id && isLive(row) && !isLegacy(row)),
      ).map((row) => [
        shownTaskName(row),
        shownUnit(row.unit),
        row.norm === null ? '' : String(row.norm),
        row.systemKey ? 'baza' : 'əlavə',
        row.active ? 'aktiv' : 'deaktiv',
        ...(allFarms ? [farm.name] : []),
      ]),
    );
    const head = [...IMPORT_HEADER, 'Mənbə', 'Status', ...(allFarms ? ['Bağ'] : [])];
    return ok({
      fileName: `agri-reyestr-tasks-${todayIso()}.csv`,
      content: csvText([head, ...body].map((line) => line.map(formulaSafe))),
      rowCount: body.length,
    });
  }),

  // BR-103: a dry run reports, a write is all or nothing (owner Q160 b); the catalogue writers of one orchard. A new
  // row and its norm are written together (BR-29).
  http.post(`${v1}/imports/task-types`, async ({ request }) => {
    const text = await request.text();
    const tooLarge = importBodyTooLarge(text);
    if (tooLarge) return tooLarge;
    const body = importSchema.safeParse(JSON.parse(text || 'null'));
    const denied = await guard(request, WRITERS, {
      module: 'registry',
      ...(body.data ? { farmId: body.data.farmId } : {}),
    });
    if (denied) return denied;
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    if (!holdsFarm(request, body.data.farmId)) return apiError(404, 'NOT_FOUND', 'Farm not found');
    const plan = planTaskImport(body.data, userFromRequest(request)?.farms ?? []);
    if ('refusal' in plan) return plan.refusal;
    const { fresh, skipped } = plan;
    const dryRun = body.data.dryRun === true;
    if (dryRun || !fresh.length) return ok({ dryRun, created: fresh.length, skipped });
    for (const row of fresh) {
      const created = addTask(body.data.farmId, row.name, row.unit, false, 'GENERAL');
      if (row.normMilli !== null) writeNorm(created, row.normMilli);
    }
    return ok({ dryRun: false, created: fresh.length, skipped });
  }),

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
    const created = addTask(farmId, name, unit.text, needsMaterial, group);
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
    // «WATER → another group is refused while completed work of the type carries water hours … moving into WATER is
    // free» (openapi UpdateTaskTypeRequestDTO.workGroup).
    if (storedGroup === 'WATER' && group !== 'WATER' && hasWaterFacts(current)) {
      return ruleError('3.10.5-water-facts', 'workGroup');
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
    writeNorm(current, body.data.normMilli);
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
