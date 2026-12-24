import { http } from '../journal';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { formatOrdinalAz } from '@/shared/lib/format';
import { db } from '../db';
import { EMPLOYEES } from '../fieldWork';
import { LAKES, USERS } from '../fixtures';
import type { IrrigationLogRecord, IrrigationPlanRecord } from '../irrigation';
import { apiError, ok, paged } from '../respond';
import { askedFarmId, guard, userFromRequest } from '../session';

// «Suvarma & Göllər» reads and log writes of the mock backend (IR1), as backend `main` cdf4568 answers them
// (`src/modules/irrigation/`): the journal over one definition of a water fact (`irrigation_facts`: a live log, a
// completed work line with water hours; migration 1790395300000), its sums, the lakes' hours, the log create / cancel.
// `q` (text search, AN-315) takes 2 .. 100 characters.

const v1 = `${env.apiBaseUrl}/v1`;
// IRRIGATION R C U VOID for Owner / Manager / Operator, R for Agronomist / Viewer, none for the Accountant
// (rbac-matrix.ts:156-391); the farm's levels narrow it (the guard's `irrigation` module, session.ts MODULE_OF).
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'OPERATOR', 'AGRONOMIST', 'VIEWER'];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER', 'OPERATOR'];
/** `IRRIGATION_LIMIT` (irrigation.constant.ts). */
const HOURS_MAX_MILLI = 24_000;
const NOTE_MAX = 500;
const JOURNAL_PAGE = 30;
/** A schedule's interval, days (`IRRIGATION_LIMIT.everyDays`). */
const EVERY_MAX = 365;

/** The farm's today (the backend's farm time zone; the mock's local day). */
function today() {
  const date = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** One journal row (`IrrigationJournalRowDTO`) and what the mock's `q` matches. */
type Fact = {
  source: 'LOG' | 'WORK';
  id: string;
  farmId: string;
  day: string;
  parcelId: string;
  parcelNo: number | null;
  lakeId: string | null;
  hoursMilli: number;
  responsibleUserId: string | null;
  responsibleEmployeeId: string | null;
  /** AN-325 (mock extra): the names as written, so a deleted person or task type still reads. */
  responsibleName: string | null;
  docNo: string | null;
  taskTypeId: string | null;
  taskTypeName: string | null;
  note: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  /** Not served: the texts the mock's `q` searches (kvartal, docNo, task, responsible, lake, note, reason). */
  words: string;
};

const personName = (userId: string | null, employeeId: string | null) => {
  if (userId) return USERS.find((user) => user.id === userId)?.name ?? '';
  const person = EMPLOYEES.find((item) => item.id === employeeId);
  return person ? `${person.name} ${person.surname ?? ''}`.trim() : '';
};

const parcelWords = (parcelId: string) => {
  const parcel = db.parcels.find((item) => item.id === parcelId);
  if (!parcel) return '';
  const position = parcel.position === null ? '' : `${formatOrdinalAz(parcel.position)} kvartal`;
  return `${parcel.productName ?? ''} bağı · ${position}`;
};

const lakeName = (lakeId: string | null) => LAKES.find((lake) => lake.id === lakeId)?.name ?? '';

function logFact(log: IrrigationLogRecord): Fact {
  return {
    source: 'LOG',
    id: log.id,
    farmId: log.farmId,
    day: log.irrigatedOn,
    parcelId: log.parcelId,
    parcelNo: log.parcelNo,
    lakeId: log.lakeId,
    hoursMilli: log.hoursMilli,
    responsibleUserId: log.responsibleUserId,
    responsibleEmployeeId: log.responsibleEmployeeId,
    responsibleName: log.responsibleName,
    docNo: null,
    taskTypeId: null,
    taskTypeName: null,
    note: log.note,
    cancelledAt: log.cancelledAt,
    cancelReason: log.cancelReason,
    words: [
      parcelWords(log.parcelId),
      log.note,
      personName(log.responsibleUserId, log.responsibleEmployeeId),
      lakeName(log.lakeId),
      log.cancelReason,
    ].join(' '),
  };
}

/** Every fact of the farms: the logs (cancelled ones too, for the list) and the completed work lines with water. */
function factsOf(farmIds: readonly string[]): Fact[] {
  const logs = db.irrigationLogs.filter((log) => farmIds.includes(log.farmId)).map(logFact);
  const works = db.workEntries
    .filter(
      (entry) =>
        farmIds.includes(entry.farmId) &&
        entry.status === 'COMPLETED' &&
        entry.water !== null &&
        entry.parcelId !== null,
    )
    .map((entry): Fact => {
      const isUser = USERS.some((user) => user.id === entry.responsibleId);
      return {
        source: 'WORK',
        id: entry.id,
        farmId: entry.farmId,
        day: entry.businessDate,
        parcelId: entry.parcelId ?? '',
        parcelNo: entry.parcelNo,
        lakeId: entry.water?.lakeId ?? null,
        hoursMilli: entry.water?.hoursMilli ?? 0,
        responsibleUserId: isUser ? entry.responsibleId : null,
        responsibleEmployeeId: isUser ? null : entry.responsibleId,
        responsibleName: entry.responsibleName ?? null,
        docNo: entry.docNo,
        taskTypeId: entry.taskTypeId,
        taskTypeName: entry.taskName,
        note: entry.note,
        cancelledAt: null,
        cancelReason: null,
        words: [
          parcelWords(entry.parcelId ?? ''),
          entry.docNo,
          entry.taskName,
          entry.responsibleName,
          lakeName(entry.water?.lakeId ?? null),
          entry.note,
        ].join(' '),
      };
    });
  return [...logs, ...works];
}

/** `q` is 2 .. 100 characters (`IrrigationJournalFilterDTO`, the schedules' list too): anything else is a 422. */
function searchRefusal(request: Request) {
  const q = new URL(request.url).searchParams.get('q')?.trim();
  return q === undefined || (q.length >= 2 && q.length <= 100)
    ? null
    : apiError(422, 'VALIDATION', 'q must be 2 to 100 characters');
}

/** The farms a read covers: the asked one, or every farm of the caller («Bütün bağlar», `farmId=all`). */
const farmsOf = (request: Request) => {
  const farmId = askedFarmId(request);
  return farmId ? [farmId] : (userFromRequest(request)?.farms.map((farm) => farm.id) ?? []);
};

/** The journal filters (`IrrigationJournalFilterDTO`) and the mock's `q`; the days apply unless `days` is false. */
function matches(request: Request, days = true) {
  const params = new URL(request.url).searchParams;
  const from = params.get('from');
  const to = params.get('to');
  const productId = params.get('productId');
  const parcelId = params.get('parcelId');
  const lakeId = params.get('lakeId');
  const q = params.get('q')?.trim().toLocaleLowerCase('az') ?? '';
  return (fact: Fact) =>
    (!days || ((!from || fact.day >= from) && (!to || fact.day <= to))) &&
    (!parcelId || fact.parcelId === parcelId) &&
    (!lakeId || fact.lakeId === lakeId) &&
    (!productId || db.parcels.find((item) => item.id === fact.parcelId)?.productId === productId) &&
    (!q || fact.words.toLocaleLowerCase('az').includes(q));
}

const served = ({ words: _words, ...row }: Fact) => row;
const isFact = (fact: Fact) => fact.cancelledAt === null;
const sum = (facts: Fact[]) => ({
  count: facts.length,
  hoursMilli: facts.reduce((total, fact) => total + fact.hoursMilli, 0),
});

/** `IrrigationLogResponseDTO`: the log and the other facts of its parcel on its day (DL:454). */
function logAnswer(log: IrrigationLogRecord) {
  const sameDay = factsOf([log.farmId])
    .filter(
      (fact) =>
        isFact(fact) &&
        fact.id !== log.id &&
        fact.parcelId === log.parcelId &&
        fact.day === log.irrigatedOn,
    )
    .map((fact) => ({ source: fact.source, docNo: fact.docNo, hoursMilli: fact.hoursMilli }));
  const { responsibleName: _responsibleName, ...row } = log;
  return { ...row, sameDay };
}

const refused = (rule: string, message: string, details: Record<string, unknown>) =>
  apiError(422, 'VALIDATION', message, { rule, details });

/** «Məsul şəxs»: an active employee of the farm or a user who works on it (the work plan's rule). */
const isResponsible = (id: string, farmId: string) =>
  EMPLOYEES.some((item) => item.id === id && item.farmId === farmId && item.active) ||
  USERS.some((user) => user.id === id && user.farms.some((farm) => farm.id === farmId));

const createBody = z.object({
  clientUuid: z.string().min(1),
  farmId: z.string().min(1),
  parcelId: z.string().min(1),
  irrigatedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hoursMilli: z.number().int().min(1).max(HOURS_MAX_MILLI),
  lakeId: z.string().min(1).optional(),
  responsibleId: z.string().min(1).optional(),
  note: z.string().max(NOTE_MAX).optional(),
});
const cancelBody = z.object({
  farmId: z.string().min(1),
  reason: z.string().min(3).max(200),
});
const createdByClient = new Map<string, string>();

// ---------- Schedules (IR2; backend irrigation-plan.service.ts, irrigation-plan.repo.ts, migration
// 1790395800000-PlanStatesAllParcels `irrigation_plan_states`) ----------

/** Whole days from `a` to `b` (ISO days, no time zone). */
const daysFrom = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 864e5;
const plusDays = (iso: string, days: number) =>
  new Date(Date.parse(iso) + days * 864e5).toISOString().slice(0, 10);
const FINISHED = ['ENDED', 'EXPIRED'];

/** `irrigation_plan_states` on the farm's today: the state, the next watering day, the missed day without water. */
export function stateOf(plan: IrrigationPlanRecord, day: string) {
  const watered = (from: string, to: string) =>
    factsOf([plan.farmId]).some(
      (fact) =>
        isFact(fact) && fact.parcelId === plan.parcelId && fact.day >= from && fact.day <= to,
    );
  const k = daysFrom(plan.startOn, day);
  const every = plan.everyDays;
  const expired = plan.endOn !== null && day > plan.endOn;
  const due = k >= 0 && k % every === 0;
  const prevOn =
    k < 0
      ? null
      : due
        ? k >= every
          ? plusDays(day, -every)
          : null
        : plusDays(plan.startOn, Math.floor(k / every) * every);
  const state =
    plan.status === 'ENDED'
      ? 'ENDED'
      : k < 0
        ? 'FUTURE'
        : expired
          ? 'EXPIRED'
          : due
            ? watered(day, day)
              ? 'DONE'
              : 'DUE'
            : 'WAIT';
  const following = prevOn === null ? null : plusDays(prevOn, every);
  const nextOn =
    plan.status === 'ENDED' || expired
      ? null
      : k < 0
        ? plan.startOn
        : due
          ? day
          : following !== null && (plan.endOn === null || following <= plan.endOn)
            ? following
            : null;
  const overdueSince =
    plan.status === 'ACTIVE' && k >= 0 && !expired && prevOn !== null && !watered(prevOn, day)
      ? prevOn
      : null;
  return { state, nextOn, overdueSince } as const;
}

/** `IrrigationPlanResponseDTO`: the stored row and its state on the farm's today. */
function planAnswer(plan: IrrigationPlanRecord) {
  const { clientUuid: _clientUuid, archivedAt: _archivedAt, ...row } = plan;
  return { ...row, ...stateOf(plan, today()) };
}

export const isLiveParcel = (parcelId: string) =>
  db.parcels.some((parcel) => parcel.id === parcelId && parcel.status === 'ACTIVE');

/** The words the mock's `q` searches on a schedule (P:10342: kvartal, note, creator, end reason). */
const planWords = (plan: IrrigationPlanRecord) =>
  [parcelWords(plan.parcelId), plan.note, personName(plan.createdById, null), plan.endReason]
    .join(' ')
    .toLocaleLowerCase('az');

const createPlanBody = z.object({
  clientUuid: z.string().min(1),
  farmId: z.string().min(1),
  parcelId: z.string().min(1),
  everyDays: z.number().int().min(1).max(EVERY_MAX),
  hoursMilli: z.number().int().min(1).max(HOURS_MAX_MILLI),
  startOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  note: z.string().max(NOTE_MAX).optional(),
});

const planHandlers = [
  http.get(`${v1}/irrigation/plans/summary`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmIds = farmsOf(request);
    const plans = db.irrigationPlans
      .filter((plan) => farmIds.includes(plan.farmId) && plan.archivedAt === null)
      .map((plan) => ({ plan, ...stateOf(plan, today()) }));
    // The running counts ask a live, ACTIVE parcel; the finished ones are all kept (review R2-1).
    const running = plans.filter(
      (item) => !FINISHED.includes(item.state) && isLiveParcel(item.plan.parcelId),
    );
    return ok({
      active: running.length,
      finished: plans.filter((item) => FINISHED.includes(item.state)).length,
      dueToday: running.filter((item) => item.state === 'DUE').length,
      overdue: running.filter((item) => item.overdueSince !== null).length,
    });
  }),

  http.get(`${v1}/irrigation/plans`, async ({ request }) => {
    const denied = await guard(request, READERS);
    const wrong = denied ?? searchRefusal(request);
    if (wrong) return wrong;
    const farmIds = farmsOf(request);
    const params = new URL(request.url).searchParams;
    const status = params.get('status') ?? 'ACTIVE';
    const productId = params.get('productId');
    const from = params.get('from');
    const to = params.get('to');
    const q = params.get('q')?.trim().toLocaleLowerCase('az') ?? '';
    const rows = db.irrigationPlans
      .filter((plan) => farmIds.includes(plan.farmId) && plan.archivedAt === null)
      .map(planAnswer)
      .filter((plan) => {
        const finished = FINISHED.includes(plan.state);
        const record = db.irrigationPlans.find((item) => item.id === plan.id);
        return (
          (status === 'ALL' ||
            (status === 'FINISHED' ? finished : !finished && isLiveParcel(plan.parcelId))) &&
          (!productId ||
            db.parcels.find((parcel) => parcel.id === plan.parcelId)?.productId === productId) &&
          (!from || plan.endOn === null || plan.endOn >= from) &&
          (!to || plan.startOn <= to) &&
          (!q || (record !== undefined && planWords(record).includes(q)))
        );
      })
      // Start ↓, then id (irrigation-plan.repo.ts view).
      .sort((a, b) => b.startOn.localeCompare(a.startOn) || a.id.localeCompare(b.id));
    return paged(rows, request);
  }),

  http.post(`${v1}/irrigation/plans`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const parsed = createPlanBody.safeParse(await request.json());
    if (!parsed.success) return apiError(422, 'VALIDATION', 'Invalid irrigation schedule');
    const body = parsed.data;
    const replayed = db.irrigationPlans.find(
      (plan) => plan.clientUuid === body.clientUuid && plan.farmId === body.farmId,
    );
    if (replayed) return ok(planAnswer(replayed), 201);
    if (body.endOn !== undefined && body.endOn < body.startOn) {
      return refused('3.18-plan-days', 'A schedule’s last day is not before its first', {
        field: 'endOn',
      });
    }
    const parcel = db.parcels.find(
      (item) =>
        item.id === body.parcelId && item.farmId === body.farmId && item.status === 'ACTIVE',
    );
    if (!parcel) {
      return refused('3.10.5-fk', 'parcelId must name a live, active row of this farm', {
        field: 'parcelId',
      });
    }
    const now = new Date().toISOString();
    const created: IrrigationPlanRecord = {
      id: crypto.randomUUID(),
      clientUuid: body.clientUuid,
      createdAt: now,
      updatedAt: now,
      farmId: body.farmId,
      parcelId: parcel.id,
      parcelNo: parcel.position,
      everyDays: body.everyDays,
      hoursMilli: body.hoursMilli,
      startOn: body.startOn,
      endOn: body.endOn ?? null,
      note: body.note === undefined || body.note === '' ? null : body.note,
      status: 'ACTIVE',
      createdById: userFromRequest(request)?.id ?? null,
      endedOn: null,
      endedAt: null,
      endedById: null,
      endReason: null,
      archivedAt: null,
    };
    db.irrigationPlans.push(created);
    return ok(planAnswer(created), 201);
  }),

  http.post(`${v1}/irrigation/plans/:id/end`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const parsed = cancelBody.safeParse(await request.json());
    if (!parsed.success) return apiError(422, 'VALIDATION', 'Invalid end');
    const plan = db.irrigationPlans.find(
      (item) =>
        item.id === params.id && item.farmId === parsed.data.farmId && item.archivedAt === null,
    );
    if (!plan) return apiError(404, 'NOT_FOUND', 'Irrigation schedule not found');
    if (plan.status === 'ENDED') {
      return apiError(409, 'STALE_UPDATE', 'The irrigation schedule is already ended or deleted', {
        rule: 'STATUS_TRANSITION',
      });
    }
    const now = new Date().toISOString();
    Object.assign(plan, {
      status: 'ENDED',
      endedOn: today(),
      endedAt: now,
      endedById: userFromRequest(request)?.id ?? null,
      endReason: parsed.data.reason,
      updatedAt: now,
    });
    return ok(planAnswer(plan));
  }),

  http.delete(`${v1}/irrigation/plans/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const farmId = new URL(request.url).searchParams.get('farmId');
    const plan = db.irrigationPlans.find(
      (item) => item.id === params.id && item.farmId === farmId && item.archivedAt === null,
    );
    if (!plan) return apiError(404, 'NOT_FOUND', 'Irrigation schedule not found');
    const before = planAnswer(plan);
    if (!FINISHED.includes(before.state)) {
      return refused(
        '3.18-plan-finished',
        'Only an ended or expired irrigation schedule is deleted; end it first',
        { state: before.state },
      );
    }
    plan.archivedAt = new Date().toISOString();
    return ok(before);
  }),
];

export const irrigationHandlers = [
  ...planHandlers,
  // `GET /v1/irrigation/journal/summary` before the list's `:id`-free path (MSW matches in order; both are literal).
  http.get(`${v1}/irrigation/journal/summary`, async ({ request }) => {
    const denied = await guard(request, READERS);
    const wrong = denied ?? searchRefusal(request);
    if (wrong) return wrong;
    const facts = factsOf(farmsOf(request)).filter(isFact);
    const day = today();
    const yearStart = `${day.slice(0, 4)}-01-01`;
    // The year keeps the filter's parcel, lake and product, not its days (IrrigationJournalSummaryDTO).
    const yearFacts = facts.filter(
      (fact) => matches(request, false)(fact) && fact.day >= yearStart && fact.day <= day,
    );
    return ok({
      filtered: sum(facts.filter(matches(request))),
      year: { ...sum(yearFacts), year: Number(day.slice(0, 4)) },
    });
  }),

  http.get(`${v1}/irrigation/journal`, async ({ request }) => {
    const denied = await guard(request, READERS);
    const wrong = denied ?? searchRefusal(request);
    if (wrong) return wrong;
    const rows = factsOf(farmsOf(request))
      .filter(matches(request))
      // Day ↓, id ↑ (irrigation-fact.repo.ts page).
      .sort((a, b) => b.day.localeCompare(a.day) || a.id.localeCompare(b.id))
      .map(served);
    const params = new URL(request.url).searchParams;
    if (!params.has('limit')) params.set('limit', String(JOURNAL_PAGE));
    return paged(rows, new Request(`${v1}/irrigation/journal?${params.toString()}`));
  }),

  // Each live lake's hours this calendar year and the parcels it waters (bound, or a fact drew from it).
  http.get(`${v1}/irrigation/lakes`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmIds = farmsOf(request);
    const day = today();
    const yearStart = `${day.slice(0, 4)}-01-01`;
    const facts = factsOf(farmIds).filter(isFact);
    return ok(
      LAKES.filter((lake) => farmIds.includes(lake.farmId))
        .toSorted((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
        .map((lake) => ({
          lakeId: lake.id,
          yearHoursMilli: sum(
            facts.filter(
              (fact) => fact.lakeId === lake.id && fact.day >= yearStart && fact.day <= day,
            ),
          ).hoursMilli,
          // Bound to it, a fact drew from it, or named on the lake as served (AN-321); an archived kvartal is left out
          // (irrigation-fact.repo.ts:355-372).
          parcelIds: db.parcels
            .filter(
              (parcel) =>
                parcel.farmId === lake.farmId &&
                parcel.status === 'ACTIVE' &&
                (parcel.lakeId === lake.id ||
                  lake.parcelIds?.includes(parcel.id) === true ||
                  facts.some((fact) => fact.lakeId === lake.id && fact.parcelId === parcel.id)),
            )
            .map((parcel) => parcel.id),
        })),
    );
  }),

  http.post(`${v1}/irrigation/logs`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const parsed = createBody.safeParse(await request.json());
    if (!parsed.success) return apiError(422, 'VALIDATION', 'Invalid irrigation log');
    const body = parsed.data;
    const replay = createdByClient.get(body.clientUuid);
    const replayed = db.irrigationLogs.find((log) => log.id === replay);
    if (replayed) return ok(logAnswer(replayed), 201);
    const day = today();
    if (body.irrigatedOn > day) {
      return refused('3.0.9-3', `An irrigation is not logged after the farm’s today (${day})`, {
        field: 'irrigatedOn',
        today: day,
      });
    }
    const parcel = db.parcels.find(
      (item) =>
        item.id === body.parcelId && item.farmId === body.farmId && item.status === 'ACTIVE',
    );
    if (!parcel) {
      return refused('3.10.5-fk', 'parcelId must name a live, active row of this farm', {
        field: 'parcelId',
      });
    }
    const lake = LAKES.find((item) => item.id === body.lakeId);
    if (body.lakeId !== undefined && (!lake || lake.farmId !== body.farmId || lake.archived)) {
      return refused('3.10.5-fk', 'lakeId must name a live, active row of this farm', {
        field: 'lakeId',
      });
    }
    const writerId = userFromRequest(request)?.id ?? null;
    const responsibleId = body.responsibleId ?? writerId;
    if (body.responsibleId !== undefined && !isResponsible(body.responsibleId, body.farmId)) {
      return refused(
        '3.6.5-responsible',
        'The responsible person is a live, active employee of the farm or an active user who works on it',
        { field: 'responsibleId' },
      );
    }
    const isUser = USERS.some((user) => user.id === responsibleId);
    const now = new Date().toISOString();
    const created: IrrigationLogRecord = {
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
      farmId: body.farmId,
      parcelId: parcel.id,
      parcelNo: parcel.position,
      irrigatedOn: body.irrigatedOn,
      hoursMilli: body.hoursMilli,
      lakeId: body.lakeId ?? null,
      responsibleUserId: isUser ? responsibleId : null,
      responsibleEmployeeId: isUser ? null : responsibleId,
      responsibleName:
        personName(isUser ? responsibleId : null, isUser ? null : responsibleId) || null,
      note: body.note === undefined || body.note === '' ? null : body.note,
      createdById: writerId,
      cancelledAt: null,
      cancelledById: null,
      cancelReason: null,
    };
    db.irrigationLogs.push(created);
    createdByClient.set(body.clientUuid, created.id);
    return ok(logAnswer(created), 201);
  }),

  http.post(`${v1}/irrigation/logs/:id/cancel`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const parsed = cancelBody.safeParse(await request.json());
    if (!parsed.success) return apiError(422, 'VALIDATION', 'Invalid cancel');
    const log = db.irrigationLogs.find(
      (item) => item.id === params.id && item.farmId === parsed.data.farmId,
    );
    if (!log) return apiError(404, 'NOT_FOUND', 'Irrigation log not found');
    if (log.cancelledAt !== null) {
      return apiError(409, 'STALE_UPDATE', 'The irrigation log is already cancelled', {
        rule: 'STATUS_TRANSITION',
      });
    }
    const now = new Date().toISOString();
    Object.assign(log, {
      cancelledAt: now,
      cancelledById: userFromRequest(request)?.id ?? null,
      cancelReason: parsed.data.reason,
      updatedAt: now,
    });
    return ok(logAnswer(log));
  }),
];
