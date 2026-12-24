import { HttpResponse } from 'msw';
import type { Role } from '@/features/auth';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { nameKey } from '@/shared/lib/nameKeys';
import {
  BASE_AGRO_TARGETS,
  evaluationDueDaysOf,
  factOf,
  lateDaysOf,
  linksOf,
  stateOf,
  UNIT_KEY,
  type AgroTaskRecord,
  type DoseUnit,
} from '../agroTasks';
import { logAudit } from '../audit';
import { db } from '../db';
import { USERS } from '../fixtures';
import { http } from '../journal';
import { materialOf } from '../materials';
import { varietyNameOf } from '../plantings';
import { apiError, ok } from '../respond';
import { guard, userFromRequest } from '../session';

// «Aqronomluq» of the mock backend (group AG), as backend `main` cdf4568 answers it (`src/modules/agronomy/`, live
// scripts/parity/ag/out/ag0-backend.txt): the list of one farm, the create and «Görülüb». Rights are the backend's
// (rbac-matrix.ts: AGRONOMY read Owner / Manager / Agronomist / Viewer, create Owner / Agronomist; EXECUTION update
// Owner / Manager), narrowed or widened by the farm's levels as every guarded route (session.ts `guard`); the
// evaluation Owner / Agronomist (EVALUATION update), as the create.

const v1 = `${env.apiBaseUrl}/v1`;
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'AGRONOMIST', 'VIEWER'];
const WRITERS: readonly Role[] = ['OWNER', 'AGRONOMIST'];
const EXECUTORS: readonly Role[] = ['OWNER', 'MANAGER'];
const module = { module: 'agronomy' } as const;
const STATUSES = ['OPEN', 'DONE'] as const;
const PRIORITIES = ['NORMAL', 'IMPORTANT', 'URGENT'] as const;
const METHODS = ['SPRAY', 'FERTIGATION', 'ROOT'] as const;
/** `AGRONOMY_LIMIT` (agronomy.constant.ts). */
const TEXT_MIN = 5;
const TEXT_MAX = 200;
const NOTE_MAX = 200;
const TARGET_MAX = 200;
const FARM_TARGETS = 200;
const MATERIALS_MAX = 20;
/** A dose unit is of the material's own family (dose-unit.helper.ts): ml / L for litres, g / kg for kilograms. */
const UNITS_OF: Record<string, readonly DoseUnit[]> = {
  LITRE: ['ML_PER_100L', 'L_PER_HA'],
  KILOGRAM: ['G_PER_100L', 'KG_PER_HA'],
};
const targetKeyOf = (name: string | null) =>
  BASE_AGRO_TARGETS.find((item) => item.name === name)?.systemKey ?? null;

const nameOf = (userId: string | null) => USERS.find((user) => user.id === userId)?.name ?? null;

/** The row as the backend answers it (`AgroTaskResponseDTO`). */
function answerOf(record: AgroTaskRecord) {
  const today = todayIso();
  const state = stateOf(record, db.workEntries);
  const lateDays = lateDaysOf(state, record.dueDate, today);
  const { evaluation } = record;
  return {
    id: record.id,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    farmId: record.farmId,
    parcelId: record.parcelId,
    text: record.text,
    priority: record.priority,
    status: record.status,
    taskDate: record.taskDate,
    authorName: nameOf(record.authorId),
    doneByName: nameOf(record.doneById),
    doneAt: record.doneAt,
    doneNote: record.doneNote,
    docNo: record.docNo,
    target: record.target,
    targetKey: targetKeyOf(record.target),
    materials: record.materials,
    method: record.method,
    varieties: record.varieties,
    dueDate: record.dueDate,
    state,
    isLate: lateDays !== null,
    lateDays,
    links: linksOf(record, db.workEntries).map((entry) => ({
      workEntryId: entry.id,
      docNo: entry.docNo,
      workDate: entry.businessDate,
      status: entry.status,
    })),
    fact: factOf(record, db.workEntries),
    evaluation: evaluation && {
      result: evaluation.result,
      byName: nameOf(evaluation.byId),
      at: evaluation.at,
      repeatDocNo: db.agroTasks.find((item) => item.id === evaluation.repeatId)?.docNo ?? null,
    },
    evaluationDueDays: evaluationDueDaysOf(record, db.workEntries, today),
  };
}

/** A 422 `VALIDATION` as the backend's pipe words it (`details[{field, constraints}]`). */
const invalid = (field: string, constraint: string) =>
  apiError(422, 'VALIDATION', 'Validation failed', {
    details: [{ field, constraints: { [constraint]: `${field} is not valid` } }],
  });

/** A 422 of the service on one field (agro-task.service.ts `refused`). */
const refused = (field: string, message: string) =>
  apiError(422, 'VALIDATION', message, { details: { field } });

/** The evaluation and its journal row «nəticə» (agro-task.service.ts `journalEvaluation`). */
function evaluate(
  record: AgroTaskRecord,
  result: 'EFFECTIVE' | 'REPEAT',
  user: ReturnType<typeof userFromRequest>,
  repeatId: string | null,
) {
  const now = new Date().toISOString();
  record.evaluation = { result, byId: user?.id ?? null, at: now, repeatId };
  record.updatedAt = now;
  if (!user) return;
  logAudit(user, {
    sourceModule: 'agronomy',
    operation: 'agro_task_evaluated',
    farmId: record.farmId,
    sourceEntityId: record.id,
    docNo: record.docNo,
    diff: [
      { field: 'evaluation', old: null, new: result },
      ...(repeatId === null
        ? []
        : [
            {
              field: 'repeatDocNo',
              old: null,
              new: db.agroTasks.find((item) => item.id === repeatId)?.docNo ?? null,
            },
          ]),
    ],
  });
}

const oneOf = <T extends string>(values: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && (values as readonly string[]).includes(value);

/** Late first, then those to carry out, then the rest; the newest day, the newest written, the highest id (BR-134). */
const rankOf = (row: ReturnType<typeof answerOf>) =>
  row.isLate ? 0 : row.state === 'OPEN' || row.state === 'IN_WORK' ? 1 : 2;
const byBackendOrder = (a: ReturnType<typeof answerOf>, b: ReturnType<typeof answerOf>) =>
  rankOf(a) - rankOf(b) ||
  b.taskDate.localeCompare(a.taskDate) ||
  b.createdAt.localeCompare(a.createdAt) ||
  b.id.localeCompare(a.id);

export const agroTasksHandlers = [
  // The farm's target list (agro-target.service.ts:30): the base targets with their `systemKey`, then its additions.
  http.get(`${v1}/agro-targets`, async ({ request }) => {
    const denied = await guard(request, READERS, module);
    if (denied) return denied;
    const farmId = new URL(request.url).searchParams.get('farmId');
    const own = db.agroTargets.filter((item) => item.farmId === farmId);
    return ok([...BASE_AGRO_TARGETS, ...own.map(({ name }) => ({ systemKey: null, name }))]);
  }),

  http.get(`${v1}/agro-tasks`, async ({ request }) => {
    const denied = await guard(request, READERS, module);
    if (denied) return denied;
    const params = new URL(request.url).searchParams;
    const farmId = params.get('farmId');
    const status = params.get('status');
    const priority = params.get('priority');
    if (status !== null && !oneOf(STATUSES, status)) return invalid('status', 'isEnum');
    if (priority !== null && !oneOf(PRIORITIES, priority)) return invalid('priority', 'isEnum');
    const rows = db.agroTasks
      .filter((record) => record.farmId === farmId)
      .map(answerOf)
      .sort(byBackendOrder);
    const shown = rows.filter(
      (row) => (!status || row.status === status) && (!priority || row.priority === priority),
    );
    const pageNumber = Math.max(1, Number(params.get('page') ?? 1));
    const limit = Math.min(100, Math.max(1, Number(params.get('limit') ?? 20)));
    const start = (pageNumber - 1) * limit;
    return HttpResponse.json({
      data: shown.slice(start, start + limit),
      meta: {
        page: pageNumber,
        limit,
        total: shown.length,
        totalCapped: false,
        // The farm's counts, whatever the filter (BR-126, BR-127).
        openCount: rows.filter((row) => row.state === 'OPEN' || row.state === 'IN_WORK').length,
        lateCount: rows.filter((row) => row.isLate).length,
      },
    });
  }),

  http.post(`${v1}/agro-tasks`, async ({ request }) => {
    const denied = await guard(request, WRITERS, module);
    if (denied) return denied;
    const body = (await request.json()) as Record<string, unknown>;
    const farmId = String(body.farmId);
    const earlier = db.agroTasks.find(
      (record) => record.clientUuid === body.clientUuid && record.farmId === farmId,
    );
    if (earlier) return ok(answerOf(earlier), 201);
    // With a target the text is a note and may be empty (create-agro-task-request.dto.ts).
    const materials = Array.isArray(body.materials)
      ? (body.materials as { materialId: string; doseMilli?: number | null; doseUnit: DoseUnit }[])
      : [];
    const target = typeof body.target === 'string' ? body.target.trim() : '';
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (text.length < (target !== '' ? 0 : TEXT_MIN)) return invalid('text', 'minLength');
    if (text.length > TEXT_MAX) return invalid('text', 'maxLength');
    if (body.priority !== undefined && !oneOf(PRIORITIES, body.priority))
      return invalid('priority', 'isEnum');
    if (Array.from(target).length > TARGET_MAX) return invalid('target', 'maxLength');
    if (materials.length > MATERIALS_MAX) return invalid('materials', 'arrayMaxSize');
    const badDose = materials.findIndex(
      ({ doseMilli }) =>
        doseMilli !== undefined &&
        doseMilli !== null &&
        !(Number.isInteger(doseMilli) && doseMilli >= 1),
    );
    if (badDose >= 0) return invalid(`materials.${String(badDose)}.doseMilli`, 'isInt');
    // One preparation once per recommendation (BR-137).
    if (new Set(materials.map((line) => line.materialId)).size < materials.length)
      return invalid('materials', 'unique');
    if (materials.length > 0 && target === '')
      return refused('target', 'A recommendation that names preparations names its target');
    const parcelId = typeof body.parcelId === 'string' ? body.parcelId : null;
    if (
      parcelId !== null &&
      !db.parcels.some(
        (parcel) =>
          parcel.id === parcelId && parcel.farmId === farmId && parcel.status === 'ACTIVE',
      )
    ) {
      return apiError(422, 'VALIDATION', 'parcelId must name a live, active parcel of this farm', {
        rule: '3.10.5-fk',
        details: { field: 'parcelId' },
      });
    }
    const varietyIds = Array.isArray(body.varietyIds) ? (body.varietyIds as string[]) : [];
    if (varietyIds.length > 0 && parcelId === null)
      return refused('varietyIds', 'Sorts are named on a parcel');
    if (
      varietyIds.some(
        (id) => !db.plantings.some((row) => row.parcelId === parcelId && row.varietyId === id),
      )
    )
      return refused('varietyIds', 'Each sort is planted on the parcel');
    for (const [index, line] of materials.entries()) {
      const material = materialOf(line.materialId);
      if (material?.farmId !== farmId || material.active === false)
        return refused(
          `materials.${String(index)}.materialId`,
          'materialId must name a live, active preparation of this farm',
        );
      const units = UNITS_OF[UNIT_KEY[material.unit] ?? ''];
      if (units && !units.includes(line.doseUnit))
        return refused(
          `materials.${String(index)}.doseUnit`,
          `${material.name} is not dosed in ${line.doseUnit}`,
        );
    }
    if (typeof body.dueDate === 'string' && body.dueDate < todayIso())
      return refused('dueDate', `The due day is not before the farm's today, ${todayIso()}`);
    const user = userFromRequest(request);
    // One series per organisation (BR-129): the caller's orchards are its organisation's.
    const farms = new Set(user?.farms.map((farm) => farm.id));
    // «Təkrar lazımdır» saves the new one and evaluates the old one in one write; the old one
    // is of the same farm (404), still executed and not evaluated (409), else nothing is written.
    const repeatOf =
      body.repeatOfId === undefined
        ? null
        : db.agroTasks.find((item) => item.id === body.repeatOfId && item.farmId === farmId);
    if (repeatOf === undefined) return apiError(404, 'NOT_FOUND', 'Recommendation not found');
    if (repeatOf && (repeatOf.evaluation || stateOf(repeatOf, db.workEntries) !== 'EXECUTED')) {
      return apiError(409, 'STALE_UPDATE', 'The recommendation is already evaluated');
    }
    const highest = Math.max(
      0,
      ...db.agroTasks
        .filter((record) => farms.has(record.farmId))
        .map((record) => Number(record.docNo.slice(3))),
    );
    // A target the farm's list has under the name fold takes the list's name; a new one is added with its
    // journal row (owner Q699 a, BR-135).
    const listed = [
      ...BASE_AGRO_TARGETS,
      ...db.agroTargets.filter((item) => item.farmId === farmId),
    ].find((item) => nameKey(item.name) === nameKey(target))?.name;
    if (
      target !== '' &&
      !listed &&
      db.agroTargets.filter((item) => item.farmId === farmId).length >= FARM_TARGETS
    )
      return refused('target', `The farm's list holds at most ${String(FARM_TARGETS)} targets`);
    if (target !== '' && !listed && user) {
      db.agroTargets.push({ name: target, farmId });
      logAudit(user, {
        sourceModule: 'agronomy',
        operation: 'agro_target_created',
        farmId,
        diff: [{ field: 'name', old: null, new: target }],
      });
    }
    const now = new Date().toISOString();
    const record: AgroTaskRecord = {
      id: crypto.randomUUID(),
      clientUuid: typeof body.clientUuid === 'string' ? body.clientUuid : null,
      createdAt: now,
      updatedAt: now,
      farmId,
      parcelId,
      text,
      priority: oneOf(PRIORITIES, body.priority) ? body.priority : 'NORMAL',
      status: 'OPEN',
      taskDate: todayIso(),
      authorId: user?.id ?? null,
      doneById: null,
      doneAt: null,
      doneNote: null,
      docNo: `AQ-${String(highest + 1).padStart(3, '0')}`,
      target: target === '' ? null : (listed ?? target),
      materials: materials.map((line) => ({
        materialId: line.materialId,
        name: materialOf(line.materialId)?.name ?? line.materialId,
        doseMilli: line.doseMilli ?? null,
        doseUnit: line.doseUnit,
      })),
      method: oneOf(METHODS, body.method) ? body.method : null,
      varieties: varietyIds.map((id) => ({ id, name: varietyNameOf(id) ?? id })),
      dueDate: typeof body.dueDate === 'string' ? body.dueDate : null,
      entryIds: [],
      evaluation: null,
    };
    db.agroTasks.push(record);
    if (repeatOf) evaluate(repeatOf, 'REPEAT', user, record.id);
    return ok(answerOf(record), 201);
  }),

  // «Təsirli oldu» of an executed recommendation by the Owner or the Agronomist; a
  // second evaluation, or one of a recommendation not executed, is a 409. «Təkrar lazımdır» goes with the create.
  http.post(`${v1}/agro-tasks/:id/evaluation`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS, module);
    if (denied) return denied;
    const body = (await request.json()) as { farmId?: unknown; result?: unknown };
    if (body.result !== 'EFFECTIVE') return invalid('result', 'isEnum');
    const record = db.agroTasks.find(
      (item) => item.id === params.id && item.farmId === body.farmId,
    );
    if (!record) return apiError(404, 'NOT_FOUND', 'Recommendation not found');
    if (record.evaluation || stateOf(record, db.workEntries) !== 'EXECUTED') {
      return apiError(409, 'STALE_UPDATE', 'The recommendation is already evaluated');
    }
    evaluate(record, 'EFFECTIVE', userFromRequest(request), null);
    return ok(answerOf(record));
  }),

  http.post(`${v1}/agro-tasks/:id/done`, async ({ request, params }) => {
    const denied = await guard(request, EXECUTORS, module);
    if (denied) return denied;
    const body = (await request.json()) as { farmId?: unknown; doneNote?: unknown };
    const note = typeof body.doneNote === 'string' ? body.doneNote.trim() : '';
    if (note.length > NOTE_MAX) return invalid('doneNote', 'maxLength');
    const record = db.agroTasks.find(
      (item) => item.id === params.id && item.farmId === body.farmId,
    );
    if (!record) return apiError(404, 'NOT_FOUND', 'Recommendation not found');
    // An executed or evaluated one is not closed either (agro-task.service.ts `done`).
    if (!['OPEN', 'IN_WORK'].includes(stateOf(record, db.workEntries))) {
      return apiError(409, 'STALE_UPDATE', 'The recommendation is no longer open', {
        rule: '3.0.4-2',
      });
    }
    const now = new Date().toISOString();
    Object.assign(record, {
      status: 'DONE',
      doneById: userFromRequest(request)?.id ?? null,
      doneAt: now,
      doneNote: note === '' ? null : note,
      updatedAt: now,
    });
    return ok(answerOf(record));
  }),
];
