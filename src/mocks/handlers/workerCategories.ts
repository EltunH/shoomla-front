import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { db, isLive, listed, softDelete } from '../db';
import {
  EMPLOYEES,
  staffName,
  WORKER_CATEGORIES,
  type PaySchedule,
  type WorkerCategoryRecord,
} from '../fieldWork';
import { apiError, noContent, ok, page } from '../respond';
import { guard, heldFarmsOf, holdsFarm, seesMoney, userFromRequest } from '../session';
import { categoryBalance } from './finance';
import { nameKey } from './parties';

// Mock of `/v1/worker-categories` (S3 RS2, AN-253 .. AN-256), planned on the «Tövsiyəm» line of owner Q312 .. Q320 and
// the backend vault 3.10-registry.md: rights :51-52 (read: Sahib, Mühasib, Menecer, Baxış, Operator's form read without
// money ²; write: Sahib Y D S, Menecer Y D, Mühasib —), `ptype` fixed on an edit :77 (no kind in a PATCH), rate > 0 and
// rateF > 0 or empty :91, the name unique per orchard among live rows :93 (422 `3.10.5-unique`; owner Q318 a adds the
// orchard's named staff, AN-255), delete rule B3 (OWNER-QERARLAR.md:482): a wage balance blocks (422
// `3.10.5-balance`), work lines warn and soft-delete, nothing linked deletes. One list feeds the registry tab and the
// crew pickers (the pickers read `active` and `kind`).
const v1 = `${env.apiBaseUrl}/v1`;
const READERS: readonly Role[] = [
  'OWNER',
  'MANAGER',
  'ACCOUNTANT',
  'OPERATOR',
  'VIEWER',
  'AGRONOMIST',
];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
const DELETERS: readonly Role[] = ['OWNER'];

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
/** A real calendar day (owner Q315 a): «2026-13-32» is refused. */
const isRealDay = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return (
    ISO_DAY.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
  );
};
const scheduleSchema = z
  .discriminatedUnion('mode', [
    z.object({
      mode: z.literal('EVERY_N'),
      everyDays: z.number(),
      startDate: z.string().nullable().optional(),
    }),
    z.object({ mode: z.literal('WEEKDAYS'), weekdays: z.array(z.number()) }),
  ])
  .nullable();
const fields = {
  name: z.string(),
  rate: z.number().int(),
  rateFemale: z.number().int().nullable().optional(),
  schedule: scheduleSchema.optional(),
};
const createSchema = z.object({ farmId: z.string(), ...fields });
const updateSchema = z
  .object({ updatedAt: z.string(), active: z.boolean().optional() })
  .extend(z.object(fields).partial().shape);

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();
const fieldError = (field: string, message: string) =>
  apiError(422, 'VALIDATION', message, { details: { field } });

/**
 * The schedule as stored (AN-254, owner Q315 .. Q317 a): every 1..60 whole days from a real day (empty = today), or at
 * least one weekday 0..6 (sorted, once each); null = the general schedule. An error answer otherwise.
 */
function scheduleOf(raw: z.infer<typeof scheduleSchema>): PaySchedule | null | Response {
  if (!raw) return null;
  if (raw.mode === 'EVERY_N') {
    const { everyDays } = raw;
    if (!Number.isInteger(everyDays) || everyDays < 1 || everyDays > 60) {
      return fieldError('everyDays', 'Every 1..60 days');
    }
    const startDate = raw.startDate || todayIso();
    if (!isRealDay(startDate)) return fieldError('startDate', 'Start day');
    return { mode: 'EVERY_N', everyDays, startDate };
  }
  const weekdays = [...new Set(raw.weekdays)].toSorted((a, b) => a - b);
  if (
    weekdays.length === 0 ||
    weekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)
  ) {
    return fieldError('weekdays', 'At least one weekday');
  }
  return { mode: 'WEEKDAYS', weekdays };
}

/**
 * A live category or a live person of the orchard with the same folded name (3.10-registry.md:93; owner Q318 a, AN-255:
 * one name space for the crew pickers, as the staff side, Q304 a). `kind` tells the plan drawer whether the existing
 * one can go into a crew line.
 */
function clashOf(farmId: string, name: string, exceptId?: string) {
  const key = nameKey(name);
  const category = WORKER_CATEGORIES.find(
    (item) =>
      item.farmId === farmId && item.id !== exceptId && isLive(item) && nameKey(item.name) === key,
  );
  if (category) {
    return { id: category.id, name: category.name, active: category.active, kind: 'CATEGORY' };
  }
  const person = EMPLOYEES.find(
    (item) => item.farmId === farmId && isLive(item) && nameKey(staffName(item)) === key,
  );
  return person
    ? { id: person.id, name: staffName(person), active: person.active, kind: 'PERSON' }
    : null;
}
const clashError = (existing: NonNullable<ReturnType<typeof clashOf>>) =>
  apiError(422, 'VALIDATION', 'Worker category name exists', {
    rule: '3.10.5-unique',
    details: { field: 'name', existing },
  });

/** Live work lines with the category in the crew (P:9896: «iş qeydi»). */
const workEntriesOf = (id: string) =>
  db.workEntries.filter(
    (entry) => entry.status !== 'CANCELLED' && entry.crew.some((line) => line.categoryId === id),
  ).length;

/** (mock) Any record that names the category: work lines, attendance, payments. Such a row is soft-deleted (B3). */
const isUsed = (id: string) =>
  JSON.stringify([db.workEntries, db.attendanceDays, db.payments]).includes(`"${id}"`);

const farmName = (request: Request, farmId: string) =>
  userFromRequest(request)?.farms.find((farm) => farm.id === farmId)?.name ?? farmId;

/** The API row (AN-253): the record, its orchard's name and the live relations; money only to finance readers. */
function view(row: WorkerCategoryRecord, request: Request) {
  const money = seesMoney(request);
  return {
    ...row,
    farmName: farmName(request, row.farmId),
    entryCount: workEntriesOf(row.id),
    balance: money ? categoryBalance(row) : null,
    ...(money ? {} : { rate: null, rateFemale: null }),
  };
}

function paged(rows: unknown[], request: Request) {
  const params = new URL(request.url).searchParams;
  const pageNumber = Math.max(1, Number(params.get('page') ?? 1));
  const limit = Math.min(100, Math.max(1, Number(params.get('limit') ?? 20)));
  const start = (pageNumber - 1) * limit;
  return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
}

const findCategory = (request: Request, id: unknown) =>
  WORKER_CATEGORIES.find(
    (item) => item.id === id && isLive(item) && holdsFarm(request, item.farmId),
  );

/** Rates: rate > 0, rateF > 0 or none (3.10-registry.md:91). */
function ratesOf(rate: number, rateFemale: number | null | undefined) {
  if (rate <= 0) return fieldError('rate', 'Rate must be > 0');
  if (rateFemale !== null && rateFemale !== undefined && rateFemale <= 0) {
    return fieldError('rateFemale', 'Rate must be > 0');
  }
  return { rate, rateFemale: rateFemale ?? null };
}

export const workerCategoriesHandlers = [
  // The orchard's categories in registry order; no `farmId` = every held orchard («Bütün bağlar», AN-5); the crew
  // pickers read the same rows (`active`, `kind`), name lookups add the soft-deleted ones (`includeDeleted=true`).
  http.get(`${v1}/worker-categories`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const asked = new URL(request.url).searchParams.get('farmId');
    const farms = asked ? [asked] : (heldFarmsOf(request) ?? []).map((farm) => farm.id);
    const rows = farms.flatMap((farmId) =>
      WORKER_CATEGORIES.filter((item) => item.farmId === farmId),
    );
    return paged(
      listed(request, rows).map((row) => view(row, request)),
      request,
    );
  }),

  // «Yeni işçi kateqoriyası» (P:16551-16558): stamped with the form's orchard; a day-wage category (`kind` DAILY).
  http.post(`${v1}/worker-categories`, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId } = body.data;
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN', 'Farm not held');
    const name = body.data.name.trim();
    if (name.length < 2) return fieldError('name', 'Name too short');
    const rates = ratesOf(body.data.rate, body.data.rateFemale);
    if (rates instanceof Response) return rates;
    const schedule = scheduleOf(body.data.schedule ?? null);
    if (schedule instanceof Response) return schedule;
    const existing = clashOf(farmId, name);
    if (existing) return clashError(existing);
    const created: WorkerCategoryRecord = {
      id: `wc-${farmId}-${crypto.randomUUID()}`,
      farmId,
      name,
      kind: 'DAILY',
      ...rates,
      active: true,
      systemKey: null,
      schedule,
      updatedAt: new Date().toISOString(),
    };
    WORKER_CATEGORIES.push(created);
    return ok(view(created, request), 201);
  }),

  // The edit form and the status switch: name, rates, schedule (null = general), `active`; the kind never (:77).
  http.patch(`${v1}/worker-categories/:id`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findCategory(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Worker category not found');
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Worker category was changed by someone else');
    }
    const name = body.data.name?.trim() ?? current.name;
    if (name.length < 2) return fieldError('name', 'Name too short');
    const rates = ratesOf(
      body.data.rate ?? current.rate ?? 0,
      body.data.rateFemale === undefined ? current.rateFemale : body.data.rateFemale,
    );
    if (rates instanceof Response) return rates;
    const schedule =
      body.data.schedule === undefined ? current.schedule : scheduleOf(body.data.schedule);
    if (schedule instanceof Response) return schedule;
    const existing = clashOf(current.farmId, name, current.id);
    if (existing) return clashError(existing);
    Object.assign(current, {
      name,
      ...rates,
      schedule,
      active: body.data.active ?? current.active,
      updatedAt: nextStamp(current.updatedAt),
    });
    return ok(view(current, request));
  }),

  // B3: an open wage balance blocks; a category any record names is soft-deleted, a free one removed.
  http.delete(`${v1}/worker-categories/:id`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findCategory(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Worker category not found');
    const balance = categoryBalance(current);
    if (balance !== 0) {
      return apiError(422, 'VALIDATION', 'Open balance', {
        rule: '3.10.5-balance',
        details: { balance },
      });
    }
    if (isUsed(current.id)) softDelete(current);
    else WORKER_CATEGORIES.splice(WORKER_CATEGORIES.indexOf(current), 1);
    return noContent();
  }),

  http.get(`${v1}/worker-categories/:id/delete-impact`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findCategory(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Worker category not found');
    const balance = categoryBalance(current);
    return ok({
      linkedCount: workEntriesOf(current.id),
      blocked: balance !== 0,
      balance: balance === 0 ? null : balance,
    });
  }),
];
