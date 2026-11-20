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
import { apiError, ok, paged } from '../respond';
import { askedFarmId, guard, heldFarmsOf, holdsFarm, seesMoney, userFromRequest } from '../session';
import { categoryBalance } from './finance';
import { nameKey } from '../names';

// Mock of `/v1/worker-categories` as openapi at 82533ed (BW8b4: DTOs `WorkerCategoryResponseDTO`,
// `CreateWorkerCategoryRequestDTO`, `UpdateWorkerCategoryRequestDTO`; the records keep `kind` / `schedule` the other
// mocks read, the API answers `payType` / `paySchedule`; the live relations `entryCount` / `balance` stay as BR-30 /
// BR-25 extras, the delete impact keeps being served, owner Q494 a). Built first in S3 RS2 (AN-253 .. AN-256), planned
// on the «Tövsiyəm» line of owner Q312 .. Q320 and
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
  .union([
    z.object({ everyDays: z.number(), startOn: z.string() }).strict(),
    z.object({ weekdays: z.array(z.number()) }).strict(),
  ])
  .nullable();
const createSchema = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  name: z.string(),
  payType: z.enum(['DAILY', 'MONTHLY']),
  rate: z.number().int().nullable().optional(),
  rateFemale: z.number().int().nullable().optional(),
  paySchedule: scheduleSchema.optional(),
});
const updateSchema = z.object({
  farmId: z.string(),
  updatedAt: z.string(),
  name: z.string().optional(),
  payType: z.enum(['DAILY', 'MONTHLY']).optional(),
  rate: z.number().int().nullable().optional(),
  rateFemale: z.number().int().nullable().optional(),
  active: z.boolean().optional(),
  paySchedule: scheduleSchema.optional(),
});

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();
const fieldError = (field: string, message: string) =>
  apiError(422, 'VALIDATION', message, { details: { field } });

const scheduleError = (field: string, extra: Record<string, unknown> = {}) =>
  apiError(422, 'VALIDATION', 'Pay schedule', {
    rule: '3.10.5-pay-schedule',
    details: { field, ...extra },
  });
const dayShift = (iso: string, days: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/**
 * The schedule as stored (AN-254; openapi T-8.3a, BE worker-category.service.ts:214-243): every 1..60 whole days from a
 * real first day between the farm's today − 366 and today + N (the device's day here), or at least one weekday 0..6
 * (sorted, once each); null = the general schedule. A 422 rule 3.10.5-pay-schedule otherwise.
 */
function scheduleOf(raw: z.infer<typeof scheduleSchema>): PaySchedule | null | Response {
  if (!raw) return null;
  if ('everyDays' in raw) {
    const { everyDays, startOn } = raw;
    if (!Number.isInteger(everyDays) || everyDays < 1 || everyDays > 60) {
      return scheduleError('paySchedule.everyDays');
    }
    const today = todayIso();
    const min = dayShift(today, -366);
    const max = dayShift(today, everyDays);
    if (!isRealDay(startOn) || startOn < min || startOn > max) {
      return scheduleError('paySchedule.startOn', { min, max });
    }
    return { mode: 'EVERY_N', everyDays, startDate: startOn };
  }
  const weekdays = [...new Set(raw.weekdays)].toSorted((a, b) => a - b);
  if (
    weekdays.length === 0 ||
    weekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)
  ) {
    return scheduleError('paySchedule.weekdays');
  }
  return { mode: 'WEEKDAYS', weekdays };
}

/** The API shape of a stored schedule (openapi `PayEveryDaysDTO` | `PayWeekdaysDTO`). */
const apiSchedule = (schedule: PaySchedule | null) =>
  !schedule
    ? null
    : schedule.mode === 'EVERY_N'
      ? { everyDays: schedule.everyDays, startOn: schedule.startDate }
      : { weekdays: schedule.weekdays };

/** The schedule is the Owner's, the role that writes the farm's settings (W8-49 c): 403 naming only the field. */
const scheduleForbidden = () =>
  apiError(403, 'FORBIDDEN_SCOPE', "Pay schedule is the owner's", {
    rule: '3.10.5-pay-schedule',
    details: { field: 'paySchedule' },
  });
const isOwner = (request: Request) => userFromRequest(request)?.role === 'OWNER';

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

/**
 * The row as openapi `WorkerCategoryResponseDTO`: the rates only to a finance reader (the keys are left out otherwise,
 * 04 §4.5.1), and the live relations as BR-30 / BR-25 extras (the balance only to a finance reader).
 */
function view(row: WorkerCategoryRecord, request: Request) {
  const money = seesMoney(request);
  return {
    id: row.id,
    createdAt: row.createdAt ?? row.updatedAt,
    updatedAt: row.updatedAt,
    farmId: row.farmId,
    name: row.name,
    payType: row.kind,
    ...(money ? { rate: row.rate, rateFemale: row.rateFemale } : {}),
    active: row.active,
    paySchedule: apiSchedule(row.schedule),
    entryCount: workEntriesOf(row.id),
    ...(money ? { balance: categoryBalance(row) } : {}),
  };
}

const findCategory = (request: Request, id: unknown) =>
  WORKER_CATEGORIES.find(
    (item) => item.id === id && isLive(item) && holdsFarm(request, item.farmId),
  );

/** Rates: rate > 0, rateF > 0 or none (3.10-registry.md:91; openapi rule 3.10.5-rate). */
function ratesOf(rate: number | null | undefined, rateFemale: number | null | undefined) {
  if (!rate || rate <= 0) return fieldError('rate', 'Rate must be > 0');
  if (rateFemale !== null && rateFemale !== undefined && rateFemale <= 0) {
    return fieldError('rateFemale', 'Rate must be > 0');
  }
  return { rate, rateFemale: rateFemale ?? null };
}

export const workerCategoriesHandlers = [
  // The orchard's categories in registry order; no `farmId` = every held orchard («Bütün bağlar», AN-5); the crew
  // pickers read the same rows (`active`, `kind`); a deleted one is not listed, records keep its name (Q450 a).
  http.get(`${v1}/worker-categories`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const asked = askedFarmId(request);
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
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { clientUuid, farmId } = body.data;
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm not held');
    // «Sending the same clientUuid again returns the category it created» (openapi).
    const retry = WORKER_CATEGORIES.find((item) => item.id === db.createdByClient.get(clientUuid));
    if (retry) return ok(view(retry, request), 201);
    const name = body.data.name.trim();
    if (name.length < 2) return fieldError('name', 'Name too short');
    const rates = ratesOf(body.data.rate, body.data.rateFemale);
    if (rates instanceof Response) return rates;
    if (body.data.paySchedule && !isOwner(request)) return scheduleForbidden();
    const schedule = scheduleOf(body.data.paySchedule ?? null);
    if (schedule instanceof Response) return schedule;
    const existing = clashOf(farmId, name);
    if (existing) return clashError(existing);
    const now = new Date().toISOString();
    const created: WorkerCategoryRecord = {
      id: `wc-${farmId}-${crypto.randomUUID()}`,
      createdAt: now,
      farmId,
      name,
      kind: body.data.payType,
      ...rates,
      active: true,
      systemKey: null,
      schedule,
      updatedAt: now,
    };
    WORKER_CATEGORIES.push(created);
    db.createdByClient.set(clientUuid, created.id);
    return ok(view(created, request), 201);
  }),

  // The edit form and the status switch: name, rates, schedule (null = general), `active`; the kind never (:77).
  http.patch(`${v1}/worker-categories/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    // A row of another farm answers 404 (openapi).
    const current = findCategory(request, params.id);
    if (!current || current.farmId !== body.data.farmId) {
      return apiError(404, 'NOT_FOUND', 'Worker category not found');
    }
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Worker category was changed by someone else');
    }
    // «The pay type never changes» (openapi, rule 3.10.4-5).
    if (body.data.payType !== undefined && body.data.payType !== current.kind) {
      return apiError(422, 'VALIDATION', 'Pay type is fixed', { rule: '3.10.4-5' });
    }
    const name = body.data.name?.trim() ?? current.name;
    if (name.length < 2) return fieldError('name', 'Name too short');
    const rates = ratesOf(
      body.data.rate === undefined ? current.rate : body.data.rate,
      body.data.rateFemale === undefined ? current.rateFemale : body.data.rateFemale,
    );
    if (rates instanceof Response) return rates;
    // «The stored one sent back is no change»; a different one is the Owner's (403, naming only the field).
    const sent = body.data.paySchedule;
    const unchanged =
      sent === undefined || JSON.stringify(sent) === JSON.stringify(apiSchedule(current.schedule));
    if (!unchanged && !isOwner(request)) return scheduleForbidden();
    const schedule = unchanged ? current.schedule : scheduleOf(sent);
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
  http.delete(`${v1}/worker-categories/:id`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findCategory(request, params.id);
    if (!current || current.farmId !== askedFarmId(request)) {
      return apiError(404, 'NOT_FOUND', 'Worker category not found');
    }
    // The open-balance block is the mock's while BR-25 asks the backend (BW8b B4-20).
    const balance = categoryBalance(current);
    if (balance !== 0) {
      return apiError(422, 'VALIDATION', 'Open balance', {
        rule: '3.10.5-balance',
        details: { balance },
      });
    }
    // 200 with the row as it was deleted (openapi).
    const deleted = view(current, request);
    if (isUsed(current.id)) softDelete(current);
    else WORKER_CATEGORIES.splice(WORKER_CATEGORIES.indexOf(current), 1);
    return ok(deleted);
  }),

  http.get(`${v1}/worker-categories/:id/delete-impact`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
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
